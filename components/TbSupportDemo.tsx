"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  BARRIER_LABELS,
  DANGER_SYMPTOMS,
  SYMPTOM_LABELS,
  assessRisk,
  summarizeCheckIn,
} from "@/lib/risk";
import { createSeedTasks } from "@/lib/seed";
import {
  loadRemoteTasks,
  saveCheckInRemote,
  updateTaskRemote,
  type RemoteSaveResult,
} from "@/lib/data/tasks";
import { useRouter } from "next/navigation";
import { getCurrentProfile, isSupabaseConfigured } from "@/lib/data/session";
import { ROLE_STYLES, type DemoRole } from "@/lib/roles";
import GamificationPanel from "@/components/GamificationPanel";
import {
  achievementFeedback,
  computeGamification,
} from "@/lib/gamification";
import type {
  BarrierId,
  CheckInInput,
  DoseStatus,
  FollowUpTask,
  RiskLevel,
  RiskResult,
  SymptomId,
  TaskStatus,
} from "@/lib/types";

const STORAGE_KEY = "tb-support-demo-v1";

const DEFAULT_FORM: CheckInInput = {
  doseStatus: "sudah",
  missedDosesLast7Days: 0,
  medicineDaysLeft: 14,
  daysUntilControl: 12,
  symptoms: [],
  disturbanceLevel: 0,
  barriers: [],
};

const PRESETS: Array<{ label: string; description: string; value: CheckInInput }> = [
  {
    label: "Kebutuhan bantuan rendah",
    description: "Dosis teratur, tanpa keluhan",
    value: { ...DEFAULT_FORM },
  },
  {
    label: "Kebutuhan bantuan sedang",
    description: "Mulai lupa dan khawatir diketahui orang lain",
    value: {
      doseStatus: "belum",
      missedDosesLast7Days: 1,
      medicineDaysLeft: 6,
      daysUntilControl: 4,
      symptoms: ["gatal-ringan"],
      disturbanceLevel: 1,
      barriers: ["stigma", "dukungan-lemah"],
    },
  },
  {
    label: "Perlu segera dibantu",
    description: "Keluhan setelah minum obat dan merasa sembuh",
    value: {
      doseStatus: "terlewat",
      missedDosesLast7Days: 3,
      medicineDaysLeft: 2,
      daysUntilControl: 5,
      symptoms: ["mual", "nyeri-sendi"],
      disturbanceLevel: 2,
      barriers: ["efek-samping", "merasa-sembuh"],
    },
  },
  {
    label: "Tanda bahaya",
    description: "Keluhan perlu segera dinilai petugas",
    value: {
      doseStatus: "sudah",
      missedDosesLast7Days: 0,
      medicineDaysLeft: 10,
      daysUntilControl: 8,
      symptoms: ["mata-kulit-kuning", "muntah-berulang"],
      disturbanceLevel: 3,
      barriers: ["efek-samping"],
    },
  },
];

const COMMON_SYMPTOMS: SymptomId[] = [
  "mual",
  "nyeri-sendi",
  "gatal-ringan",
  "lelah",
  "urine-kemerahan",
];

const BARRIERS = Object.keys(BARRIER_LABELS) as BarrierId[];

const LEVEL_LABELS: Record<RiskLevel, string> = {
  rendah: "Kebutuhan bantuan rendah",
  sedang: "Kebutuhan bantuan sedang",
  tinggi: "Perlu segera dibantu",
};

const STATUS_LABELS: Record<TaskStatus, string> = {
  baru: "Baru",
  ditindaklanjuti: "Sedang ditindaklanjuti",
  selesai: "Selesai",
};

type QueueFilter = "semua" | "terbuka" | "selesai";
type OfficerFilter = "semua" | RiskLevel | "tanda-bahaya";

const DOSE_LABELS: Record<DoseStatus, string> = {
  sudah: "Sudah diminum",
  belum: "Belum diminum",
  terlewat: "Terlewat",
};

function hasDanger(task: FollowUpTask): boolean {
  return task.risk.dangerSymptoms.length > 0 || task.risk.triageLevel === "segera";
}

function sortTasks(tasks: FollowUpTask[]): FollowUpTask[] {
  const levelWeight: Record<RiskLevel, number> = { tinggi: 3, sedang: 2, rendah: 1 };

  return [...tasks].sort((a, b) => {
    const aOpen = a.status !== "selesai";
    const bOpen = b.status !== "selesai";
    if (aOpen !== bOpen) return aOpen ? -1 : 1;
    if (levelWeight[a.risk.level] !== levelWeight[b.risk.level]) {
      return levelWeight[b.risk.level] - levelWeight[a.risk.level];
    }
    if (a.risk.score !== b.risk.score) return b.risk.score - a.risk.score;
    // Kebutuhan sama: laporan terbaru didahulukan agar tugas yang baru
    // masuk tidak tertutup tugas lama dengan angka yang sama.
    return b.createdAt - a.createdAt;
  });
}

function toggleValue<T extends string>(values: T[], value: T): T[] {
  return values.includes(value)
    ? values.filter((item) => item !== value)
    : [...values, value];
}

interface InitialDemoState {
  tasks: FollowUpTask[];
  selectedTaskId: string;
  discreetMode: boolean;
  lastResult: RiskResult | null;
}

function readInitialDemoState(): InitialDemoState {
  const seedTasks = createSeedTasks();
  const fallback: InitialDemoState = {
    tasks: seedTasks,
    selectedTaskId: "seed-pasien-a",
    discreetMode: false,
    lastResult: null,
  };

  if (typeof window === "undefined") return fallback;

  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (!saved) return fallback;

    const parsed = JSON.parse(saved) as {
      tasks?: FollowUpTask[];
      discreetMode?: boolean;
      lastResult?: RiskResult | null;
    };
    const tasks =
      Array.isArray(parsed.tasks) && parsed.tasks.length > 0
        ? parsed.tasks
        : seedTasks;

    return {
      tasks,
      selectedTaskId: sortTasks(tasks)[0]?.id ?? "seed-pasien-a",
      discreetMode: Boolean(parsed.discreetMode),
      lastResult: parsed.lastResult ?? null,
    };
  } catch {
    // Data demo yang rusak cukup diabaikan; seed awal tetap dapat digunakan.
    return fallback;
  }
}

/** Angka skor menghitung naik dan bar mengisi halus; diam bila reduced motion. */
function AnimatedScore({ score, level }: { score: number; level: RiskLevel }) {
  const [shown, setShown] = useState(0);
  const frameRef = useRef(0);
  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const start = performance.now();
    const duration = reduced ? 0 : 800;
    const tick = (now: number) => {
      const t = duration === 0 ? 1 : Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setShown(Math.round(score * eased));
      if (t < 1) frameRef.current = requestAnimationFrame(tick);
    };
    frameRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameRef.current);
  }, [score]);
  return (
    <>
      <strong className="block font-mono text-5xl font-bold tabular-nums tracking-tight text-ink">
        {shown}
      </strong>
      <div
        className="mt-4 h-2.5 overflow-hidden rounded-full bg-surface-subtle"
        role="meter"
        aria-label={`Angka kebutuhan bantuan ${score} dari 100`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={score}
      >
        <span
          className={`block h-full rounded-full transition-[width] duration-700 ease-out motion-reduce:transition-none ${level === "tinggi" ? "bg-error" : level === "sedang" ? "bg-warning" : "bg-success"}`}
          style={{ width: `${shown}%` }}
        />
      </div>
    </>
  );
}

export default function TbSupportDemo({ role }: { role?: DemoRole }) {
  const showCheckIn = !role || role === "pasien";
  const showQueue = !role || role !== "pasien";
  const isPmo = role === "pmo";
  const isPetugas = role === "petugas";
  const [initialState] = useState<InitialDemoState>(readInitialDemoState);
  const [form, setForm] = useState<CheckInInput>(DEFAULT_FORM);
  const [tasks, setTasks] = useState<FollowUpTask[]>(initialState.tasks);
  const [selectedTaskId, setSelectedTaskId] = useState(initialState.selectedTaskId);
  const [queueFilter, setQueueFilter] = useState<QueueFilter>("semua");
  const [officerFilter, setOfficerFilter] = useState<OfficerFilter>("semua");
  const [noteDraft, setNoteDraft] = useState("");
  const [lastResult, setLastResult] = useState<RiskResult | null>(
    initialState.lastResult,
  );
  const [discreetMode, setDiscreetMode] = useState(initialState.discreetMode);
  const [feedback, setFeedback] = useState("");
  const [justSubmitted, setJustSubmitted] = useState(false);
  const [savingReport, setSavingReport] = useState(false);
  const [pendingReport, setPendingReport] = useState<{
    task: FollowUpTask;
    checkinId?: string;
    taskId?: string;
  } | null>(null);
  const [savingTask, setSavingTask] = useState(false);
  const [dataSource, setDataSource] = useState<"database" | "lokal">("lokal");
  const router = useRouter();

  const refreshRemoteTasks = useCallback(() => {
    void loadRemoteTasks().then((remoteTasks) => {
      if (remoteTasks) {
        setDataSource("database");
        setTasks(remoteTasks);
        setSelectedTaskId((current) =>
          remoteTasks.some((task) => task.id === current)
            ? current
            : (sortTasks(remoteTasks)[0]?.id ?? ""),
        );
        setNoteDraft((current) => current);
      } else {
        setDataSource("lokal");
      }
    });
  }, []);

  // Halaman peran wajib masuk dengan akun demo peran yang sama. Bila sesi
  // kosong atau peran lain, kembali ke login dengan pesan yang jelas.
  useEffect(() => {
    if (!role || !isSupabaseConfigured) {
      refreshRemoteTasks();
      return;
    }
    void getCurrentProfile().then((profile) => {
      if (!profile) {
        router.replace(
          `/login?pesan=${encodeURIComponent("Masuk dulu dengan akun contoh peran ini untuk membuka halamannya.")}`,
        );
        return;
      }
      if (profile.role !== role) {
        router.replace(
          `/login?pesan=${encodeURIComponent(`Anda sedang masuk dengan peran lain. Keluar dulu atau pilih akun contoh peran yang sesuai.`)}`,
        );
        return;
      }
      refreshRemoteTasks();
    });
  }, [role, router, refreshRemoteTasks]);

  useEffect(() => {
    // localStorage hanya cadangan demo luring; sumber utama adalah database.
    if (dataSource === "database") return;
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ tasks, discreetMode, lastResult }),
    );
  }, [tasks, discreetMode, lastResult, dataSource]);

  const sortedTasks = useMemo(() => sortTasks(tasks), [tasks]);
  // PMO hanya menangani pasien dampingannya. Pada data demo, pasien
  // dampingan adalah DEMO-01 bila sudah ada laporan check-in, selain itu
  // pasien contoh pertama. Petugas melihat seluruh antrean wilayah.
  const companionCode = isPmo
    ? (tasks.find((task) => task.patientCode === "DEMO-01")?.patientCode ??
      sortedTasks[0]?.patientCode)
    : undefined;
  const scopedTasks = isPmo
    ? sortedTasks.filter((task) => task.patientCode === companionCode)
    : sortedTasks;
  const companionLatest = scopedTasks.length
    ? [...scopedTasks].sort((a, b) => b.createdAt - a.createdAt)[0]
    : undefined;
  const visibleTasks = scopedTasks.filter((task) => {
    if (queueFilter === "terbuka" && task.status === "selesai") return false;
    if (queueFilter === "selesai" && task.status !== "selesai") return false;
    // Saringan kebutuhan bantuan dan tanda bahaya memakai definisi yang
    // sama dengan kartu ringkasan petugas: hanya tugas yang masih perlu
    // ditangani. Tugas selesai dilihat lewat saringan Selesai.
    if (isPetugas && officerFilter !== "semua" && task.status === "selesai") {
      return false;
    }
    if (isPetugas && officerFilter === "tanda-bahaya") return hasDanger(task);
    if (isPetugas && officerFilter !== "semua") {
      return task.risk.level === officerFilter;
    }
    return true;
  });
  const selectedTask =
    visibleTasks.find((task) => task.id === selectedTaskId) ??
    visibleTasks[0] ??
    scopedTasks[0];

  const openCount = scopedTasks.filter((task) => task.status !== "selesai").length;
  const highCount = scopedTasks.filter(
    (task) => task.status !== "selesai" && task.risk.level === "tinggi",
  ).length;
  const completedCount = scopedTasks.filter((task) => task.status === "selesai").length;
  const newCount = tasks.filter((task) => task.status === "baru").length;
  const dangerCount = tasks.filter(
    (task) => task.status !== "selesai" && hasDanger(task),
  ).length;

  const terms = discreetMode
    ? {
        title: "Laporan pengobatan harian",
        intro:
          "Ceritakan kondisi hari ini dengan jujur. Laporan ini membantu pendamping mengetahui bila Anda membutuhkan bantuan.",
        medicine: "obat harian",
        companion: "pendamping",
        queueTitle: role === "pmo" ? "Tugas untuk pasien dampingan Anda" : role === "petugas" ? "Pasien yang perlu dibantu lebih dulu" : "Daftar bantuan pendamping",
      }
    : {
        title: "Laporan harian pasien TB",
        intro:
          "Ceritakan dosis obat anti-TB (OAT), keluhan, dan hambatan hari ini. Bila Anda membutuhkan bantuan, laporan ini menjadi tugas PMO (Pengawas Minum Obat) atau petugas.",
        medicine: "obat anti-TB (OAT)",
        companion: "PMO atau petugas",
        queueTitle: role === "pmo" ? "Tugas untuk pasien dampingan Anda" : role === "petugas" ? "Pasien yang perlu dibantu lebih dulu" : "Daftar bantuan PMO dan petugas",
      };

  function selectTask(task: FollowUpTask) {
    setSelectedTaskId(task.id);
    setNoteDraft(task.followUpNote);
    setFeedback("");
  }

  // Umpan balik capaian hanya sesudah laporan berhasil tersimpan.
  // Tanda bahaya tidak dirayakan: arahan keselamatan yang tampil.
  function gamificationMessage(demoTask: FollowUpTask): string {
    const hasDanger = demoTask.risk.dangerSymptoms.length > 0;
    if (hasDanger) {
      return ` Segera hubungi ${terms.companion} atau fasilitas kesehatan terdekat. Jangan menunggu dan jangan mengubah dosis sendiri.`;
    }
    const reports = [
      demoTask,
      ...tasks.filter(
        (task) =>
          task.patientCode === "DEMO-01" && task.id !== demoTask.id,
      ),
    ].map((task) => ({
      createdAt: task.createdAt,
      doseStatus: task.checkIn.doseStatus,
      hasDanger: task.risk.dangerSymptoms.length > 0,
    }));
    const message = achievementFeedback(computeGamification(reports), {
      hasDanger,
      discreetMode,
    });
    return message ? ` ${message}` : "";
  }

  async function persistReport(
    demoTask: FollowUpTask,
    resume?: { checkinId?: string; taskId?: string },
  ) {
    setSavingReport(true);
    setFeedback("Menyimpan laporan harian…");
    const result: RemoteSaveResult = await saveCheckInRemote(demoTask, resume);
    setSavingReport(false);
    if (result.status === "saved") {
      setPendingReport(null);
      setDataSource("database");
      setFeedback(
        (demoTask.risk.needsFollowUp
          ? "Laporan harian tersimpan dan sudah masuk daftar bantuan pendamping atau petugas."
          : "Laporan harian tersimpan. Tidak ada bantuan khusus yang perlu dibuat saat ini.") +
          gamificationMessage(demoTask),
      );
      setJustSubmitted(true);
      window.setTimeout(() => setJustSubmitted(false), 2600);
      refreshRemoteTasks();
      return;
    }
    if (result.status === "local") {
      setPendingReport(null);
      setDataSource("lokal");
      setFeedback(
        "Laporan tersimpan di perangkat ini saja dan belum masuk daftar bantuan bersama. Masuk lewat halaman masuk agar laporan dapat dilihat pendamping atau petugas." +
          gamificationMessage(demoTask),
      );
      setJustSubmitted(true);
      window.setTimeout(() => setJustSubmitted(false), 2600);
      return;
    }
    setPendingReport({
      task: demoTask,
      checkinId: result.checkinId,
      taskId: result.taskId,
    });
    setFeedback(
      result.reason === "history-rejected"
        ? "Laporan sudah tertulis, tetapi riwayatnya belum tersimpan. Tekan Coba Simpan Lagi; laporan yang sama tidak akan dibuat ganda."
        : "Laporan belum tersimpan dan belum masuk daftar bantuan. Hasilnya tetap dapat Anda baca, isian tidak hilang. Periksa koneksi lalu tekan Coba Simpan Lagi.",
    );
  }

  function submitCheckIn(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (savingReport) return;
    const result = assessRisk(form);
    const demoTask: FollowUpTask = {
      id: "demo-patient",
      patientCode: "DEMO-01",
      patientLabel: "Anda sebagai pasien contoh (data contoh)",
      treatmentLabel: "Laporan harian dari contoh lomba",
      createdAt: Date.now(),
      createdAtLabel: "Baru saja",
      summary: summarizeCheckIn(form),
      checkIn: form,
      risk: result,
      status: result.needsFollowUp ? "baru" : "selesai",
      followUpNote: result.needsFollowUp
        ? ""
        : "Laporan harian rutin; tidak memerlukan bantuan khusus saat ini.",
      completedAtLabel: result.needsFollowUp ? undefined : "Baru saja",
      isDemoPatient: true,
    };

    setTasks((current) => [
      demoTask,
      ...current.filter((task) => task.id !== demoTask.id),
    ]);
    setLastResult(result);
    setSelectedTaskId(demoTask.id);
    setNoteDraft(demoTask.followUpNote);
    setQueueFilter(result.needsFollowUp ? "terbuka" : "semua");
    setJustSubmitted(false);
    void persistReport(demoTask);
    window.setTimeout(() => {
      document
        .getElementById("hasil-checkin")
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 50);
  }

  function retryPendingReport() {
    if (!pendingReport || savingReport) return;
    void persistReport(pendingReport.task, {
      checkinId: pendingReport.checkinId,
      taskId: pendingReport.taskId,
    });
  }

  function resetDemo() {
    const seed = createSeedTasks();
    setTasks(seed);
    setForm(DEFAULT_FORM);
    setLastResult(null);
    setDiscreetMode(false);
    setSelectedTaskId("seed-pasien-a");
    setNoteDraft("");
    setQueueFilter("semua");
    setOfficerFilter("semua");
    setFeedback("Contoh di perangkat ini sudah dikembalikan seperti semula. Laporan yang sudah tersimpan aman tidak diubah.");
    window.localStorage.removeItem(STORAGE_KEY);
  }

  async function persistTaskUpdate(
    updatedTask: FollowUpTask,
    eventType: "catatan" | "selesai" | "dibuka-kembali",
    successMessage: string,
    localMessage: string,
  ) {
    if (savingTask) return;
    setSavingTask(true);
    setFeedback("Menyimpan perubahan tugas…");
    const result = await updateTaskRemote(updatedTask, eventType);
    setSavingTask(false);
    if (result.status === "saved") {
      setTasks((current) =>
        current.map((task) => (task.id === updatedTask.id ? updatedTask : task)),
      );
      setDataSource("database");
      setFeedback(successMessage);
      refreshRemoteTasks();
      return;
    }
    if (result.status === "local") {
      setTasks((current) =>
        current.map((task) => (task.id === updatedTask.id ? updatedTask : task)),
      );
      setFeedback(localMessage);
      return;
    }
    setFeedback(
      result.reason === "history-rejected"
        ? "Perubahan tugas sudah tertulis, tetapi riwayatnya belum tersimpan. Coba simpan lagi agar riwayatnya tercatat."
        : "Perubahan belum tersimpan. Catatan Anda tidak hilang; periksa koneksi lalu coba lagi.",
    );
  }

  function saveFollowUpNote() {
    if (!selectedTask || savingTask) return;
    const note = noteDraft.trim();
    if (!note) {
      setFeedback("Isi catatan tindak lanjut terlebih dahulu.");
      return;
    }
    const updatedTask: FollowUpTask = {
      ...selectedTask,
      followUpNote: note,
      status:
        selectedTask.status === "selesai"
          ? selectedTask.status
          : "ditindaklanjuti",
    };
    void persistTaskUpdate(
      updatedTask,
      "catatan",
      `Catatan tindak lanjut untuk ${selectedTask.patientCode} tersimpan.`,
      `Catatan untuk ${selectedTask.patientCode} tersimpan di perangkat ini saja dan belum masuk riwayat bersama.`,
    );
  }

  function completeSelectedTask() {
    if (!selectedTask || savingTask) return;
    const note = noteDraft.trim() || selectedTask.followUpNote.trim();
    if (!note) {
      setFeedback("Catat tindakan yang sudah dilakukan sebelum menandai tugas selesai.");
      return;
    }
    const updatedTask: FollowUpTask = {
      ...selectedTask,
      followUpNote: note,
      status: "selesai",
      completedAtLabel: "Baru saja",
    };
    void persistTaskUpdate(
      updatedTask,
      "selesai",
      `Tugas ${selectedTask.patientCode} selesai dan tercatat dalam riwayat bantuan.`,
      `Tugas ${selectedTask.patientCode} ditandai selesai di perangkat ini saja dan belum tercatat dalam riwayat bersama.`,
    );
  }

  function reopenSelectedTask() {
    if (!selectedTask || savingTask) return;
    const updatedTask: FollowUpTask = {
      ...selectedTask,
      status: "ditindaklanjuti",
      completedAtLabel: undefined,
    };
    void persistTaskUpdate(
      updatedTask,
      "dibuka-kembali",
      `Tugas ${selectedTask.patientCode} dibuka kembali untuk ditindaklanjuti.`,
      `Tugas ${selectedTask.patientCode} dibuka kembali di perangkat ini saja dan belum tercatat dalam riwayat bersama.`,
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-border-subtle bg-surface p-3" aria-label="Pilihan tampilan contoh">
        <div className="flex flex-wrap gap-1 text-sm font-medium">
          {showCheckIn ? (
            <>
              <a className="flex min-h-12 items-center rounded-control px-3 text-ink-secondary hover:bg-surface-subtle hover:text-ink" href="#checkin-pasien">1. Laporan Harian Pasien</a>
              <a className="flex min-h-12 items-center rounded-control px-3 text-ink-secondary hover:bg-surface-subtle hover:text-ink" href="#hasil-checkin">2. Hasil Laporan</a>
              <a className="flex min-h-12 items-center rounded-control px-3 text-ink-secondary hover:bg-surface-subtle hover:text-ink" href="#kartu-kontrol">Kartu Kontrolku</a>
            </>
          ) : null}
          {showQueue ? (
            <a className="flex min-h-12 items-center rounded-control px-3 text-ink-secondary hover:bg-surface-subtle hover:text-ink" href="#antrean-tindak-lanjut">{showCheckIn ? "3. " : ""}{isPmo ? "Pasien Dampingan" : isPetugas ? "Perlu Dibantu Lebih Dulu" : "Daftar Bantuan"}</a>
          ) : null}
        </div>
        <div className="flex flex-wrap gap-2">
          {showCheckIn ? (
          <button
            type="button"
            className={`flex min-h-12 items-center justify-center rounded-control px-4 text-sm font-semibold transition-colors duration-150 motion-reduce:transition-none border border-border-strong bg-surface text-ink hover:bg-surface-subtle ${discreetMode ? "is-active" : ""}`}
            aria-pressed={discreetMode}
            onClick={() => {
              setDiscreetMode((value) => !value);
              setFeedback(
                discreetMode
                  ? "Mode privasi dimatikan. Istilah pengobatan ditampilkan kembali."
                  : "Mode privasi aktif. Istilah pengobatan disembunyikan pada tampilan pasien.",
              );
            }}
          >
            Mode privasi {discreetMode ? "aktif" : "nonaktif"}
          </button>
          ) : null}
          <button type="button" className="flex min-h-12 items-center justify-center rounded-control px-4 text-sm font-semibold transition-colors duration-150 motion-reduce:transition-none text-ink-secondary hover:bg-surface-subtle hover:text-ink" onClick={resetDemo}>
            Kembalikan Contoh Awal
          </button>
        </div>
      </div>

      <p className="rounded-card border border-warning bg-warning-bg px-4 py-3 text-sm text-ink-secondary">
        <strong>Data contoh untuk lomba:</strong> semua pasien dan laporan di sini
        bukan pasien nyata. Jangan masukkan data kesehatan pribadi yang sebenarnya.
      </p>

      {dataSource === "lokal" ? (
        <p className="rounded-card border border-warning bg-warning-bg px-4 py-3 text-sm text-ink-secondary" role="status">
          <strong className="text-ink">Contoh di perangkat ini.</strong> Laporan
          belum terhubung untuk disimpan bersama, jadi yang tampil adalah data
          contoh di perangkat ini. Masuk lewat halaman masuk agar laporan dapat
          tersimpan aman dan dilihat peran yang bertugas.
        </p>
      ) : (
        <p className="rounded-card border border-accent bg-accent-subtle px-4 py-3 text-sm text-ink-secondary" role="status">
          <strong className="text-ink">Laporan tersimpan aman.</strong>{" "}
          Laporan, tugas, dan riwayat bantuan tersimpan aman. Setiap peran hanya
          dapat melihat data yang menjadi tugasnya.
        </p>
      )}

      {feedback ? (
        <div className="rounded-card border border-accent bg-accent-subtle px-4 py-3 text-sm font-medium text-accent-hover" role="status" aria-live="polite">
          <p>{feedback}</p>
          {pendingReport ? (
            <button
              type="button"
              disabled={savingReport}
              onClick={retryPendingReport}
              className="mt-2 flex min-h-12 items-center justify-center rounded-control bg-accent px-4 text-sm font-semibold text-white transition-colors duration-150 hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-60"
            >
              {savingReport ? "Menyimpan…" : "Coba Simpan Lagi"}
            </button>
          ) : null}
        </div>
      ) : null}

      {showCheckIn ? (
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <form
          id="checkin-pasien"
          className="rounded-panel border border-border-subtle bg-surface p-5 sm:p-6 space-y-6"
          onSubmit={submitCheckIn}
        >
          <div className="flex gap-3">
            <span className="h-fit shrink-0 rounded-full bg-accent-subtle px-3 py-1 text-xs font-semibold text-accent-hover">Langkah 1</span>
            <div>
              <h3 key={terms.title} className="animate-fade text-xl font-semibold text-ink">{terms.title}</h3>
              <p className="mt-1 text-sm text-ink-secondary">{terms.intro}</p>
            </div>
          </div>

          <div className="rounded-card bg-surface-subtle p-4">
            <p className="text-sm font-semibold text-ink">Contoh cepat untuk dicoba</p>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  className="min-h-12 rounded-control border border-border-strong bg-surface px-3 py-2 text-left transition-colors duration-150 hover:border-accent hover:bg-accent-subtle"
                  onClick={() => {
                    setForm(preset.value);
                    setFeedback(
                      `Contoh “${preset.label}” sudah terisi. Tekan tombol kirim laporan harian untuk melihat hasilnya.`,
                    );
                  }}
                >
                  <strong className="block text-sm text-ink">{preset.label}</strong>
                  <span className="block text-xs text-ink-muted">{preset.description}</span>
                </button>
              ))}
            </div>
          </div>

          <fieldset className="space-y-3">
            <legend className="mb-3 text-sm font-semibold text-ink">Dosis {terms.medicine} hari ini</legend>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  ["sudah", "Sudah diminum"],
                  ["belum", "Belum diminum"],
                  ["terlewat", "Terlewat"],
                ] as Array<[DoseStatus, string]>
              ).map(([value, label]) => (
                <label key={value} className={`flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-control border px-2 text-center text-sm font-medium ${form.doseStatus === value ? "border-accent bg-accent-subtle text-accent-hover" : "border-border-strong bg-surface text-ink-secondary"}`}>
                  <input
                    type="radio" className="sr-only"
                    name="doseStatus"
                    value={value}
                    checked={form.doseStatus === value}
                    onChange={() => setForm((current) => ({ ...current, doseStatus: value }))}
                  />
                  {label}
                </label>
              ))}
            </div>
          </fieldset>

          <div className="grid gap-4 sm:grid-cols-3">
            <label className="block text-sm font-semibold text-ink">
              Dosis terlewat 7 hari terakhir
              <input
                type="number" className="mt-1.5 block h-12 w-full rounded-control border border-border-strong bg-surface px-3 font-normal tabular-nums text-ink focus:border-accent"
                min={0}
                max={7}
                value={form.missedDosesLast7Days}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    missedDosesLast7Days: Number(event.target.value),
                  }))
                }
              />
            </label>
            <label className="block text-sm font-semibold text-ink">
              Sisa {terms.medicine} (hari)
              <input
                type="number" className="mt-1.5 block h-12 w-full rounded-control border border-border-strong bg-surface px-3 font-normal tabular-nums text-ink focus:border-accent"
                min={0}
                max={60}
                value={form.medicineDaysLeft}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    medicineDaysLeft: Number(event.target.value),
                  }))
                }
              />
            </label>
            <label className="block text-sm font-semibold text-ink">
              Kontrol berikutnya (hari lagi)
              <input
                type="number" className="mt-1.5 block h-12 w-full rounded-control border border-border-strong bg-surface px-3 font-normal tabular-nums text-ink focus:border-accent"
                min={-30}
                max={60}
                value={form.daysUntilControl}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    daysUntilControl: Number(event.target.value),
                  }))
                }
              />
              <small className="mt-1 block text-xs font-normal text-ink-muted">Isi angka negatif bila jadwal kontrol sudah terlewat.</small>
            </label>
          </div>

          <fieldset className="space-y-3">
            <legend className="mb-3 text-sm font-semibold text-ink">Keluhan setelah minum obat yang dirasakan</legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {COMMON_SYMPTOMS.map((symptom) => (
                <label key={symptom} className="flex min-h-12 cursor-pointer items-center gap-2.5 rounded-control border border-border-strong bg-surface px-3 py-2 text-sm text-ink has-checked:border-accent has-checked:bg-accent-subtle">
                  <input
                    type="checkbox" className="h-5 w-5 shrink-0 accent-[#0f766e]"
                    checked={form.symptoms.includes(symptom)}
                    onChange={() =>
                      setForm((current) => ({
                        ...current,
                        symptoms: toggleValue(current.symptoms, symptom),
                      }))
                    }
                  />
                  <span>{SYMPTOM_LABELS[symptom]}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset className="rounded-card border border-error bg-error-bg/40 p-4">
            <legend className="mb-3 text-sm font-semibold text-ink">Tanda bahaya, pilih bila ada</legend>
            <p>
              Bila salah satu keluhan ini muncul, segera hubungi {terms.companion} atau
              fasilitas kesehatan. Jangan mengubah atau menghentikan dosis tanpa arahan
              tenaga kesehatan.
            </p>
            <div className="grid gap-2 sm:grid-cols-2">
              {DANGER_SYMPTOMS.map((symptom) => (
                <label key={symptom} className="flex min-h-12 cursor-pointer items-center gap-2.5 rounded-control border border-border-strong bg-surface px-3 py-2 text-sm text-ink has-checked:border-accent has-checked:bg-accent-subtle has-checked:border-error has-checked:bg-error-bg">
                  <input
                    type="checkbox" className="h-5 w-5 shrink-0 accent-[#0f766e]"
                    checked={form.symptoms.includes(symptom)}
                    onChange={() =>
                      setForm((current) => ({
                        ...current,
                        symptoms: toggleValue(current.symptoms, symptom),
                      }))
                    }
                  />
                  <span>{SYMPTOM_LABELS[symptom]}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset className="space-y-3">
            <legend className="mb-3 text-sm font-semibold text-ink">Seberapa mengganggu keluhan tersebut?</legend>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {[
                "Tidak mengganggu",
                "Sedikit mengganggu",
                "Cukup mengganggu",
                "Sangat mengganggu",
              ].map((label, index) => (
                <label
                  key={label}
                  className={`flex min-h-12 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-control border px-2 py-2 text-center text-xs ${form.disturbanceLevel === index ? "border-accent bg-accent-subtle text-accent-hover" : "border-border-strong bg-surface text-ink-secondary"}`}
                >
                  <input
                    type="radio" className="sr-only"
                    name="disturbanceLevel"
                    checked={form.disturbanceLevel === index}
                    onChange={() =>
                      setForm((current) => ({
                        ...current,
                        disturbanceLevel: index as CheckInInput["disturbanceLevel"],
                      }))
                    }
                  />
                  <strong>{index}</strong>
                  <span>{label}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset className="space-y-3">
            <legend className="mb-3 text-sm font-semibold text-ink">Hambatan yang sedang dirasakan</legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {BARRIERS.map((barrier) => (
                <label key={barrier} className="flex min-h-12 cursor-pointer items-center gap-2.5 rounded-control border border-border-strong bg-surface px-3 py-2 text-sm text-ink has-checked:border-accent has-checked:bg-accent-subtle">
                  <input
                    type="checkbox" className="h-5 w-5 shrink-0 accent-[#0f766e]"
                    checked={form.barriers.includes(barrier)}
                    onChange={() =>
                      setForm((current) => ({
                        ...current,
                        barriers: toggleValue(current.barriers, barrier),
                      }))
                    }
                  />
                  <span>
                    {discreetMode && barrier === "dukungan-lemah"
                      ? "Dukungan keluarga/pendamping melemah"
                      : BARRIER_LABELS[barrier]}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          <button type="submit" disabled={savingReport} className={`flex min-h-12 w-full disabled:cursor-not-allowed disabled:opacity-60 items-center justify-center gap-2 rounded-control px-4 text-base font-semibold text-white transition duration-200 active:scale-[0.98] motion-reduce:transition-none ${justSubmitted ? "bg-success" : "bg-accent hover:bg-accent-hover"}`}>
            {justSubmitted ? (
              <>
                <span className="animate-check-pop" aria-hidden="true">✓</span>
                Laporan Terkirim
              </>
            ) : (
              savingReport
                ? "Menyimpan Laporan…"
                : "Kirim Laporan Harian dan Lihat Hasil"
            )}
          </button>
          <p className="text-xs text-ink-muted">
            Angka ini hanya membantu menentukan siapa yang perlu dibantu lebih dulu.
            Ini bukan diagnosis dan bukan ramalan medis. Keputusan pengobatan tetap
            berada pada tenaga kesehatan.
          </p>
        </form>

        <section id="hasil-checkin" className="rounded-panel border border-border-subtle bg-surface p-5 sm:p-6 space-y-5" aria-live="polite">
          <div className="flex gap-3">
            <span className="h-fit shrink-0 rounded-full bg-accent-subtle px-3 py-1 text-xs font-semibold text-accent-hover">Langkah 2</span>
            <div>
              <h3 className="text-xl font-semibold text-ink">Hasil laporan: seberapa cepat perlu dibantu</h3>
              <p>
                Setiap poin dihitung dengan aturan yang jelas dan alasannya ditampilkan
                di bawah, agar Anda tahu mengapa hasil ini muncul.
              </p>
            </div>
          </div>

          {lastResult ? (
            <>
              <div key={lastResult.score + lastResult.level} className={`animate-rise rounded-card border p-5 risk-${lastResult.level}`}>
                <div>
                  <span className="text-sm font-semibold">{LEVEL_LABELS[lastResult.level]}</span>
                  <AnimatedScore score={lastResult.score} level={lastResult.level} />
                  <span>dari 100 poin kebutuhan bantuan</span>
                </div>
                <p className="mt-3">{lastResult.patientMessage}</p>
              </div>

              {lastResult.triageLevel === "segera" ? (
                <div className="rounded-card border border-error bg-error-bg p-4 text-sm text-ink" role="alert">
                  <strong>Perlu penilaian segera.</strong>
                  <p>{lastResult.recommendedAction}</p>
                </div>
              ) : (
                <div className="rounded-card bg-accent-subtle p-4 text-sm text-ink-secondary">
                  <strong>Tindakan yang disarankan</strong>
                  <p>{lastResult.recommendedAction}</p>
                </div>
              )}

              <h4 className="font-semibold text-ink">Alasan hasil ini</h4>
              {lastResult.factors.length > 0 ? (
                <ul className="divide-y divide-border-subtle rounded-card border border-border-subtle">
                  {lastResult.factors.map((factor, index) => (
                    <li key={factor.id} style={{ animationDelay: `${150 + index * 90}ms` }} className="animate-rise flex items-start justify-between gap-4 px-4 py-3">
                      <div>
                        <strong className="text-sm text-ink">{factor.label}</strong>
                        <p className="text-sm text-ink-secondary">{factor.explanation}</p>
                      </div>
                      <span className="shrink-0 font-mono font-semibold tabular-nums text-ink">+{factor.points}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="rounded-card bg-surface-subtle p-4 text-sm text-ink-secondary">
                  Tidak ada alasan khusus yang ditemukan dari laporan ini. Tetap lanjutkan
                  pengobatan dan laporkan perubahan kondisi berikutnya.
                </p>
              )}

              <a className="inline-flex min-h-12 items-center text-sm font-semibold text-accent hover:text-accent-hover" href={showQueue ? "#antrean-tindak-lanjut" : "/login"}>
                {showQueue ? "Lihat Daftar Bantuan" : "Ganti Peran untuk Melihat Daftar Bantuan"}
              </a>
            </>
          ) : (
            <div className="rounded-card bg-surface-subtle p-5 text-sm text-ink-secondary">
              <div className="hidden" aria-hidden="true">
                ?
              </div>
              <h4 className="font-semibold text-ink">Belum ada laporan harian baru</h4>
              <p>
                Gunakan salah satu contoh cepat atau isi laporan di samping, lalu kirim laporan harian.
                Hasilnya akan menunjukkan seberapa cepat Anda perlu dibantu, alasan-alasannya,
                dan apakah laporan perlu diteruskan kepada {terms.companion}.
              </p>
              <ul className="mt-3 list-disc space-y-1 pl-5">
                <li>0 sampai 24 poin: kebutuhan bantuan rendah</li>
                <li>25 sampai 54 poin: kebutuhan bantuan sedang</li>
                <li>55 sampai 100 poin: kebutuhan bantuan tinggi, perlu segera dibantu</li>
                <li>Tanda bahaya selalu didahulukan untuk dinilai segera</li>
              </ul>
            </div>
          )}
        </section>
      </div>
      ) : null}

      {showCheckIn ? (
        <GamificationPanel tasks={tasks} discreetMode={discreetMode} />
      ) : null}

      {showQueue ? (
      <section id="antrean-tindak-lanjut" className="rounded-panel border border-border-subtle bg-surface p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex gap-3">
            <span className="h-fit shrink-0 rounded-full bg-accent-subtle px-3 py-1 text-xs font-semibold text-accent-hover">Langkah 3</span>
            <div>
              <h3 className="text-xl font-semibold text-ink">{terms.queueTitle}</h3>
              <p>
                {isPmo
                  ? "Anda hanya melihat laporan pasien yang Anda dampingi. Catat bantuan yang sudah diberikan, lalu tandai tugas selesai. Semua data berikut adalah data contoh."
                  : isPetugas
                    ? "Seluruh tugas yang belum selesai diurutkan dari pasien yang paling membutuhkan bantuan, dan laporan terbaru didahulukan bila kebutuhannya sama, agar kunjungan dan pendampingan didahulukan untuk yang paling membutuhkan. Semua pasien berikut adalah data contoh."
                    : "Tugas yang belum selesai diurutkan dari pasien yang paling membutuhkan bantuan, dan laporan terbaru didahulukan bila kebutuhannya sama. Semua pasien berikut adalah data contoh."}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-6" aria-label={isPetugas ? "Ringkasan pasien yang perlu dibantu" : "Ringkasan daftar bantuan"}>
            {isPetugas ? (
              <>
                <div>
                  <strong className="block font-mono text-3xl font-bold tabular-nums text-ink">{newCount}</strong>
                  <span className="text-xs text-ink-muted">tugas baru</span>
                </div>
                <div>
                  <strong className="block font-mono text-3xl font-bold tabular-nums text-ink">{highCount}</strong>
                  <span className="text-xs text-ink-muted">perlu segera dibantu, belum selesai</span>
                </div>
                <div>
                  <strong className="block font-mono text-3xl font-bold tabular-nums text-error">{dangerCount}</strong>
                  <span className="text-xs text-ink-muted">tanda bahaya, belum selesai</span>
                </div>
                <div>
                  <strong className="block font-mono text-3xl font-bold tabular-nums text-ink">{completedCount}</strong>
                  <span className="text-xs text-ink-muted">selesai tercatat</span>
                </div>
              </>
            ) : (
              <>
                <div>
                  <strong className="block font-mono text-3xl font-bold tabular-nums text-ink">{openCount}</strong>
                  <span className="text-xs text-ink-muted">{isPmo ? "tugas pasien dampingan terbuka" : "tugas terbuka"}</span>
                </div>
                <div>
                  <strong className="block font-mono text-3xl font-bold tabular-nums text-ink">{highCount}</strong>
                  <span className="text-xs text-ink-muted">perlu segera dibantu</span>
                </div>
                <div>
                  <strong className="block font-mono text-3xl font-bold tabular-nums text-ink">{completedCount}</strong>
                  <span className="text-xs text-ink-muted">selesai tercatat</span>
                </div>
              </>
            )}
          </div>
        </div>

        {isPmo ? (
          <div className="grid items-start gap-4 lg:grid-cols-2">
            <div className="rounded-card border border-border-subtle bg-surface-subtle p-4" aria-label="Ringkasan pasien dampingan">
              <h4 className="font-semibold text-ink">Pasien dampingan Anda</h4>
              {companionLatest ? (
                <>
                  <p className="mt-1 text-sm text-ink-secondary">
                    <strong className="text-ink">{companionLatest.patientCode}</strong>
                    {" · "}
                    {companionLatest.patientLabel}
                    {" · "}
                    {companionLatest.treatmentLabel}
                  </p>
                  <p className="mt-1 text-sm text-ink-secondary">
                    Status tugas terakhir ({companionLatest.createdAtLabel}): {STATUS_LABELS[companionLatest.status]}.
                  </p>
                  <h5 className="mt-3 text-sm font-semibold text-ink">
                    Kepatuhan dari laporan terakhir
                  </h5>
                  <ul className="mt-1 space-y-1 text-sm text-ink-secondary">
                    <li>Dosis hari ini: {DOSE_LABELS[companionLatest.checkIn.doseStatus]}</li>
                    <li>
                      Dosis terlewat 7 hari terakhir:{" "}
                      <span className="tabular-nums">{companionLatest.checkIn.missedDosesLast7Days}</span>
                    </li>
                    <li>
                      Sisa obat:{" "}
                      <span className="tabular-nums">{companionLatest.checkIn.medicineDaysLeft}</span>{" "}
                      hari
                    </li>
                    <li>
                      Kontrol berikutnya:{" "}
                      {companionLatest.checkIn.daysUntilControl < 0
                        ? `sudah terlewat ${Math.abs(companionLatest.checkIn.daysUntilControl)} hari`
                        : `${companionLatest.checkIn.daysUntilControl} hari lagi`}
                    </li>
                  </ul>
                </>
              ) : (
                <p className="mt-1 text-sm text-ink-secondary">
                  Belum ada laporan dari pasien dampingan Anda.
                </p>
              )}
            </div>
            <div className="rounded-card border border-border-subtle p-4" aria-label="Pengingat peran PMO">
              <h4 className="font-semibold text-ink">Peran Anda sebagai PMO</h4>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-ink-secondary">
                <li>Ingatkan dan amati pasien minum obat setiap hari.</li>
                <li>Catat bantuan yang sudah Anda berikan pada tugas di bawah.</li>
                <li>
                  Hubungi petugas TB bila muncul keluhan, apalagi tanda bahaya
                  seperti sesak berat, batuk darah, atau mata dan kulit menguning.
                </li>
                <li>Jangan mengubah atau menghentikan dosis tanpa arahan tenaga kesehatan.</li>
              </ul>
            </div>
          </div>
        ) : null}

        <div className="flex flex-wrap gap-2" aria-label="Pilihan saringan daftar bantuan">
          {(
            [
              ["semua", "Semua"],
              ["terbuka", "Perlu tindak lanjut"],
              ["selesai", "Selesai"],
            ] as Array<[QueueFilter, string]>
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              aria-pressed={queueFilter === value}
              className={`flex min-h-12 items-center rounded-control border px-4 text-sm font-semibold transition-colors duration-150 ${queueFilter === value ? "border-accent bg-accent text-white" : "border-border-strong bg-surface text-ink-secondary hover:bg-surface-subtle"}`}
              onClick={() => {
                setQueueFilter(value);
                // Saringan kebutuhan bantuan hanya untuk tugas yang belum
                // selesai, jadi pilihan Selesai mengembalikannya ke semua.
                if (value === "selesai") setOfficerFilter("semua");
              }}
            >
              {label}
            </button>
          ))}
        </div>

        {isPetugas ? (
          <div className="flex flex-wrap items-center gap-2" aria-label="Saring kebutuhan bantuan dan tanda bahaya">
            <span className="text-sm font-semibold text-ink">Tampilkan:</span>
            {(
              [
                ["semua", "Semua kebutuhan bantuan"],
                ["tinggi", "Perlu segera dibantu"],
                ["sedang", "Kebutuhan bantuan sedang"],
                ["rendah", "Kebutuhan bantuan rendah"],
                ["tanda-bahaya", "Tanda bahaya"],
              ] as Array<[OfficerFilter, string]>
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                aria-pressed={officerFilter === value}
                className={`flex min-h-12 items-center rounded-control border px-4 text-sm font-semibold transition-colors duration-150 ${officerFilter === value ? "border-accent bg-accent text-white" : "border-border-strong bg-surface text-ink-secondary hover:bg-surface-subtle"}`}
                onClick={() => {
                  setOfficerFilter(value);
                  if (value !== "semua") setQueueFilter("terbuka");
                }}
              >
                {label}
              </button>
            ))}
            <span className="text-xs text-ink-muted">
              Saringan ini hanya menampilkan tugas yang belum selesai.
            </span>
          </div>
        ) : null}

        <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <div className="space-y-2" aria-label="Daftar tugas bantuan">
            {visibleTasks.length > 0 ? (
              visibleTasks.map((task) => (
                <button
                  key={task.id}
                  type="button"
                  className={`w-full rounded-card border bg-surface p-4 text-left transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_10px_24px_-16px_rgb(15_23_42/0.4)] motion-reduce:transition-none motion-reduce:hover:translate-y-0 ${selectedTask?.id === task.id ? `border-2 ${role ? ROLE_STYLES[role].border : "border-accent"}` : "border-border-subtle hover:border-border-strong"}`}
                  onClick={() => selectTask(task)}
                  aria-pressed={selectedTask?.id === task.id}
                >
                  <span className="flex items-center justify-between gap-2">
                    <strong>{task.patientCode}</strong>
                    <span className={`rounded-full px-2.5 py-1 text-xs font-semibold tabular-nums risk-${task.risk.level}`}>
                      {LEVEL_LABELS[task.risk.level]} · {task.risk.score}
                    </span>
                  </span>
                  <span className="mt-1 block font-medium text-ink">{task.patientLabel}</span>
                  <span className="mt-0.5 block text-xs text-ink-muted">
                    {task.treatmentLabel} · {task.createdAtLabel}
                  </span>
                  <span className="mt-2 flex flex-wrap gap-2">
                    <span className={`inline-block rounded-full px-2.5 py-1 text-xs font-semibold status-${task.status}`}>
                      {STATUS_LABELS[task.status]}
                    </span>
                    {hasDanger(task) ? (
                      <span className="animate-danger-once inline-block rounded-full border border-error bg-error-bg px-2.5 py-1 text-xs font-semibold text-error">
                        ▲ {isPetugas ? "Tanda bahaya, segera ditangani" : "Tanda bahaya, hubungi petugas"}
                      </span>
                    ) : null}
                  </span>
                </button>
              ))
            ) : (
              <div className="animate-fade rounded-card border border-dashed border-border-strong bg-surface-subtle p-6 text-center">
                <p className="font-semibold text-ink">Tidak ada tugas untuk pilihan ini</p>
                <p className="mt-1 text-sm text-ink-secondary">
                  {isPmo
                    ? "Belum ada tugas pasien dampingan yang cocok. Laporan baru akan muncul di sini begitu pasien mengirim laporan harian."
                    : "Belum ada tugas yang cocok. Laporan pasien yang membutuhkan bantuan akan muncul di sini untuk ditindaklanjuti."}
                </p>
              </div>
            )}
          </div>

          {selectedTask ? (
            <article key={selectedTask.id} className="animate-fade space-y-5 rounded-card border border-border-subtle p-5" aria-label="Isi tugas terpilih">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-ink-muted">{selectedTask.patientCode} · data contoh</p>
                  <h4 className="text-lg font-semibold text-ink">{selectedTask.patientLabel}</h4>
                  <p>
                    {selectedTask.treatmentLabel} · dilaporkan {selectedTask.createdAtLabel}
                  </p>
                </div>
                <span className={`rounded-full px-2.5 py-1 text-xs font-semibold tabular-nums risk-${selectedTask.risk.level}`}>
                  {LEVEL_LABELS[selectedTask.risk.level]} · {selectedTask.risk.score}/100
                </span>
              </div>

              {hasDanger(selectedTask) ? (
                <div className="rounded-card border border-error bg-error-bg p-4 text-sm text-ink" role="alert">
                  <strong>
                    {isPetugas
                      ? "Tanda bahaya perlu segera ditangani dan dinilai."
                      : "Tanda bahaya, segera hubungi petugas TB atau fasilitas kesehatan."}
                  </strong>
                  {selectedTask.risk.dangerSymptoms.length > 0 ? (
                    <p className="mt-1">
                      Keluhan yang dilaporkan:{" "}
                      {selectedTask.risk.dangerSymptoms
                        .map((symptom) => SYMPTOM_LABELS[symptom])
                        .join(", ")}
                      .
                    </p>
                  ) : null}
                  <p className="mt-1">{selectedTask.risk.recommendedAction}</p>
                </div>
              ) : null}

              <div className="space-y-2 text-sm text-ink-secondary">
                <h5 className="font-semibold text-ink">
                  {isPmo ? "Laporan pasien dampingan" : isPetugas ? "Isi laporan pasien" : "Ringkasan laporan"}
                </h5>
                <p>{selectedTask.summary}</p>
              </div>

              <div className="space-y-2 text-sm text-ink-secondary">
                <h5 className="font-semibold text-ink">Mengapa pasien ini perlu dibantu</h5>
                {selectedTask.risk.factors.length > 0 ? (
                  <ul className="divide-y divide-border-subtle">
                    {selectedTask.risk.factors.map((factor) => (
                      <li key={factor.id} className="flex items-center justify-between gap-4 py-2">
                        <span>{factor.label}</span>
                        <strong className="tabular-nums text-ink">+{factor.points}</strong>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p>Tidak ada alasan khusus pada laporan ini.</p>
                )}
                <p className="rounded-control bg-accent-subtle p-3 text-ink-secondary">{selectedTask.risk.recommendedAction}</p>
              </div>

              <label className="block text-sm font-semibold text-ink" htmlFor="follow-up-note">
                {isPmo ? "Catatan bantuan Anda" : "Catatan tindak lanjut"}
                <textarea
                  id="follow-up-note"
                  rows={4}
                  value={noteDraft}
                  onChange={(event) => setNoteDraft(event.target.value)}
                  className="mt-1.5 block w-full rounded-control border border-border-strong bg-surface px-3 py-2.5 font-normal text-ink placeholder:text-ink-muted focus:border-accent" placeholder={
                    isPmo
                      ? "Contoh: Sudah mengingatkan dosis pagi dan pasien memberi tahu sudah minum obat."
                      : "Contoh: Sudah menghubungi pasien dan menyepakati langkah berikutnya."
                  }
                />
              </label>

              <div className="flex flex-wrap gap-2">
                <button type="button" className="flex min-h-12 items-center justify-center rounded-control px-4 text-sm font-semibold transition-colors duration-150 motion-reduce:transition-none border border-border-strong bg-surface text-ink hover:bg-surface-subtle" disabled={savingTask} onClick={saveFollowUpNote}>
                  {isPmo ? "Simpan Catatan Bantuan" : "Simpan Catatan Tindak Lanjut"}
                </button>
                {selectedTask.status === "selesai" ? (
                  <button type="button" className="flex min-h-12 items-center justify-center rounded-control px-4 text-sm font-semibold transition-colors duration-150 motion-reduce:transition-none text-ink-secondary hover:bg-surface-subtle hover:text-ink" disabled={savingTask} onClick={reopenSelectedTask}>
                    Buka Kembali Tugas
                  </button>
                ) : (
                  <button type="button" className="flex min-h-12 items-center justify-center rounded-control px-4 text-sm font-semibold transition-colors duration-150 motion-reduce:transition-none bg-accent text-white hover:bg-accent-hover active:scale-[0.98]" disabled={savingTask} onClick={completeSelectedTask}>
                    {isPmo ? "Tandai Bantuan Selesai" : "Tandai Tugas Selesai"}
                  </button>
                )}
              </div>

              <ol className="space-y-3 border-t border-border-subtle pt-4 text-sm" aria-label="Riwayat tindak lanjut">
                {selectedTask.history && selectedTask.history.length > 0 ? (
                  selectedTask.history.map((event) => (
                    <li key={event.id}>
                      <strong className="block text-ink">
                        {event.eventType === "dibuat"
                          ? "Laporan diterima"
                          : event.eventType === "catatan"
                            ? "Tindak lanjut dicatat"
                            : event.eventType === "selesai"
                              ? "Bantuan selesai dan tercatat"
                              : "Tugas dibuka kembali"}
                      </strong>
                      <span className="block text-ink-secondary">{event.note}</span>
                      <span className="text-ink-muted">
                        {event.actorLabel} · {event.createdAtLabel}
                      </span>
                    </li>
                  ))
                ) : (
                  <>
                    <li>
                      <strong className="block text-ink">Laporan diterima</strong>
                      <span className="text-ink-muted">{selectedTask.createdAtLabel}</span>
                    </li>
                    <li>
                      <strong>
                        {selectedTask.followUpNote
                          ? "Tindak lanjut dicatat"
                          : "Menunggu tindak lanjut"}
                      </strong>
                      <span className="block text-ink-secondary">
                        {selectedTask.followUpNote ||
                          (isPmo
                            ? "Belum ada catatan bantuan dari Anda."
                            : "Belum ada catatan dari pendamping atau petugas.")}
                      </span>
                    </li>
                    <li>
                      <strong>
                        {selectedTask.status === "selesai"
                          ? "Bantuan selesai dan tercatat"
                          : "Belum selesai"}
                      </strong>
                      <span className="block text-ink-secondary">
                        {selectedTask.completedAtLabel
                          ? `Selesai ${selectedTask.completedAtLabel.toLowerCase()}`
                          : "Tugas tetap terbuka sampai tindakan dicatat dan ditandai selesai."}
                      </span>
                    </li>
                  </>
                )}
              </ol>
            </article>
          ) : null}
        </div>
      </section>
      ) : null}
    </div>
  );
}
