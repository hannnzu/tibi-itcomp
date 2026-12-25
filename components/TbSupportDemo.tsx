"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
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
} from "@/lib/data/tasks";
import SupabaseAuth from "@/components/SupabaseAuth";
import type { DemoRole } from "@/lib/roles";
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
    label: "Risiko rendah",
    description: "Dosis teratur, tanpa keluhan",
    value: { ...DEFAULT_FORM },
  },
  {
    label: "Risiko sedang",
    description: "Mulai lupa dan khawatir stigma",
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
    label: "Risiko tinggi",
    description: "Efek samping dan merasa sembuh",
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
    description: "Keluhan perlu penilaian segera",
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
  rendah: "Risiko rendah",
  sedang: "Risiko sedang",
  tinggi: "Risiko tinggi",
};

const STATUS_LABELS: Record<TaskStatus, string> = {
  baru: "Baru",
  ditindaklanjuti: "Sedang ditindaklanjuti",
  selesai: "Selesai",
};

type QueueFilter = "semua" | "terbuka" | "selesai";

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
    return a.createdAt - b.createdAt;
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

export default function TbSupportDemo({ role }: { role?: DemoRole }) {
  const showCheckIn = !role || role === "pasien";
  const showQueue = !role || role !== "pasien";
  const [initialState] = useState<InitialDemoState>(readInitialDemoState);
  const [form, setForm] = useState<CheckInInput>(DEFAULT_FORM);
  const [tasks, setTasks] = useState<FollowUpTask[]>(initialState.tasks);
  const [selectedTaskId, setSelectedTaskId] = useState(initialState.selectedTaskId);
  const [queueFilter, setQueueFilter] = useState<QueueFilter>("semua");
  const [noteDraft, setNoteDraft] = useState("");
  const [lastResult, setLastResult] = useState<RiskResult | null>(
    initialState.lastResult,
  );
  const [discreetMode, setDiscreetMode] = useState(initialState.discreetMode);
  const [feedback, setFeedback] = useState("");

  const refreshRemoteTasks = useCallback(() => {
    void loadRemoteTasks().then((remoteTasks) => {
      if (remoteTasks && remoteTasks.length > 0) {
        setTasks(remoteTasks);
        setSelectedTaskId(sortTasks(remoteTasks)[0]?.id ?? "");
      }
    });
  }, []);

  useEffect(() => {
    refreshRemoteTasks();
  }, [refreshRemoteTasks]);

  useEffect(() => {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ tasks, discreetMode, lastResult }),
    );
  }, [tasks, discreetMode, lastResult]);

  const sortedTasks = useMemo(() => sortTasks(tasks), [tasks]);
  const visibleTasks = sortedTasks.filter((task) => {
    if (queueFilter === "terbuka") return task.status !== "selesai";
    if (queueFilter === "selesai") return task.status === "selesai";
    return true;
  });
  const selectedTask =
    sortedTasks.find((task) => task.id === selectedTaskId) ?? sortedTasks[0];

  const openCount = tasks.filter((task) => task.status !== "selesai").length;
  const highCount = tasks.filter(
    (task) => task.status !== "selesai" && task.risk.level === "tinggi",
  ).length;
  const completedCount = tasks.filter((task) => task.status === "selesai").length;

  const terms = discreetMode
    ? {
        title: "Check-in pengobatan harian",
        intro:
          "Ceritakan kondisi hari ini dengan jujur. Laporan ini membantu pendamping mengetahui bila Anda membutuhkan bantuan.",
        medicine: "obat harian",
        companion: "pendamping",
        queueTitle: role === "pmo" ? "Antrean tindak lanjut PMO" : role === "petugas" ? "Antrean prioritas petugas" : "Antrean tindak lanjut pendamping",
      }
    : {
        title: "Check-in pasien TB",
        intro:
          "Ceritakan dosis OAT, keluhan, dan hambatan hari ini. Laporan berisiko akan menjadi tugas tindak lanjut PMO/petugas.",
        medicine: "OAT",
        companion: "PMO/petugas",
        queueTitle: role === "pmo" ? "Antrean tindak lanjut PMO" : role === "petugas" ? "Antrean prioritas petugas" : "Antrean tindak lanjut PMO/petugas",
      };

  function selectTask(task: FollowUpTask) {
    setSelectedTaskId(task.id);
    setNoteDraft(task.followUpNote);
    setFeedback("");
  }

  function submitCheckIn(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = assessRisk(form);
    const demoTask: FollowUpTask = {
      id: "demo-patient",
      patientCode: "DEMO-01",
      patientLabel: "Pasien Demo / Anda (data contoh)",
      treatmentLabel: "Check-in dari formulir demo",
      createdAt: Date.now(),
      createdAtLabel: "Baru saja",
      summary: summarizeCheckIn(form),
      checkIn: form,
      risk: result,
      status: result.needsFollowUp ? "baru" : "selesai",
      followUpNote: result.needsFollowUp
        ? ""
        : "Check-in rutin; tidak memerlukan tindak lanjut khusus saat ini.",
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
    setFeedback(
      result.needsFollowUp
        ? "Check-in tersimpan dan sudah masuk antrean tindak lanjut pendamping/petugas."
        : "Check-in tersimpan. Tidak ada tindak lanjut khusus yang perlu dibuat saat ini.",
    );

    void saveCheckInRemote(demoTask).then((saved) => {
      if (saved) refreshRemoteTasks();
    });

    window.setTimeout(() => {
      document
        .getElementById("hasil-checkin")
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 50);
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
    setFeedback("Data demo sudah dikembalikan ke kondisi awal.");
    window.localStorage.removeItem(STORAGE_KEY);
  }

  function saveFollowUpNote() {
    if (!selectedTask) return;
    const note = noteDraft.trim();
    if (!note) {
      setFeedback("Isi catatan tindak lanjut terlebih dahulu.");
      return;
    }

    setTasks((current) =>
      current.map((task) =>
        task.id === selectedTask.id
          ? {
              ...task,
              followUpNote: note,
              status: task.status === "selesai" ? task.status : "ditindaklanjuti",
            }
          : task,
      ),
    );
    void updateTaskRemote({
      ...selectedTask,
      followUpNote: note,
      status:
        selectedTask.status === "selesai"
          ? selectedTask.status
          : "ditindaklanjuti",
    });
    setFeedback(`Catatan tindak lanjut untuk ${selectedTask.patientCode} tersimpan.`);
  }

  function completeSelectedTask() {
    if (!selectedTask) return;
    const note = noteDraft.trim() || selectedTask.followUpNote.trim();
    if (!note) {
      setFeedback("Catat tindakan yang sudah dilakukan sebelum menandai tugas selesai.");
      return;
    }

    setTasks((current) =>
      current.map((task) =>
        task.id === selectedTask.id
          ? {
              ...task,
              followUpNote: note,
              status: "selesai",
              completedAtLabel: "Baru saja",
            }
          : task,
      ),
    );
    void updateTaskRemote({
      ...selectedTask,
      followUpNote: note,
      status: "selesai",
    });
    setFeedback(
      `Tugas ${selectedTask.patientCode} selesai. Lingkar tindak lanjutnya sudah tertutup dan tercatat.`,
    );
  }

  function reopenSelectedTask() {
    if (!selectedTask) return;
    setTasks((current) =>
      current.map((task) =>
        task.id === selectedTask.id
          ? { ...task, status: "ditindaklanjuti", completedAtLabel: undefined }
          : task,
      ),
    );
    void updateTaskRemote({ ...selectedTask, status: "ditindaklanjuti" });
    setFeedback(`Tugas ${selectedTask.patientCode} dibuka kembali untuk ditindaklanjuti.`);
  }

  return (
    <div className="space-y-4">
      <SupabaseAuth onSessionChange={refreshRemoteTasks} />
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-border-subtle bg-surface p-3" aria-label="Kontrol demo">
        <div className="flex flex-wrap gap-1 text-sm font-medium">
          {showCheckIn ? (
            <>
              <a className="flex min-h-12 items-center rounded-control px-3 text-ink-secondary hover:bg-surface-subtle hover:text-ink" href="#checkin-pasien">1. Check-in Pasien</a>
              <a className="flex min-h-12 items-center rounded-control px-3 text-ink-secondary hover:bg-surface-subtle hover:text-ink" href="#hasil-checkin">2. Hasil Risiko</a>
            </>
          ) : null}
          {showQueue ? (
            <a className="flex min-h-12 items-center rounded-control px-3 text-ink-secondary hover:bg-surface-subtle hover:text-ink" href="#antrean-tindak-lanjut">{showCheckIn ? "3. " : ""}Antrean Tindak Lanjut</a>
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
                  ? "Mode diskret dimatikan. Istilah pengobatan ditampilkan kembali."
                  : "Mode diskret aktif. Istilah pengobatan disamarkan pada tampilan pasien.",
              );
            }}
          >
            Mode diskret {discreetMode ? "aktif" : "nonaktif"}
          </button>
          ) : null}
          <button type="button" className="flex min-h-12 items-center justify-center rounded-control px-4 text-sm font-semibold transition-colors duration-150 motion-reduce:transition-none text-ink-secondary hover:bg-surface-subtle hover:text-ink" onClick={resetDemo}>
            Atur Ulang Data Demo
          </button>
        </div>
      </div>

      <p className="rounded-card border border-warning bg-warning-bg px-4 py-3 text-sm text-ink-secondary">
        <strong>Data contoh:</strong> semua pasien dan laporan pada demo ini adalah data
        dummy untuk keperluan lomba. Jangan masukkan data medis pribadi yang sebenarnya.
      </p>

      {feedback ? (
        <p className="rounded-card border border-accent bg-accent-subtle px-4 py-3 text-sm font-medium text-accent-hover" role="status" aria-live="polite">
          {feedback}
        </p>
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
              <h3 className="text-xl font-semibold text-ink">{terms.title}</h3>
              <p className="mt-1 text-sm text-ink-secondary">{terms.intro}</p>
            </div>
          </div>

          <div className="rounded-card bg-surface-subtle p-4">
            <p className="text-sm font-semibold text-ink">Isi cepat untuk demo</p>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  className="min-h-12 rounded-control border border-border-strong bg-surface px-3 py-2 text-left transition-colors duration-150 hover:border-accent hover:bg-accent-subtle"
                  onClick={() => {
                    setForm(preset.value);
                    setFeedback(
                      `Contoh “${preset.label}” dimuat. Tekan tombol kirim check-in untuk melihat hasilnya.`,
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
            <legend className="mb-3 text-sm font-semibold text-ink">Keluhan atau efek samping yang dirasakan</legend>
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

          <button type="submit" className="flex min-h-12 items-center justify-center rounded-control px-4 text-sm font-semibold transition-colors duration-150 motion-reduce:transition-none bg-accent text-white hover:bg-accent-hover active:scale-[0.98] w-full text-base">
            Kirim Check-in dan Lihat Hasil
          </button>
          <p className="text-xs text-ink-muted">
            Skor risiko adalah alat bantu prioritas tindak lanjut, bukan diagnosis atau
            prediksi medis. Keputusan pengobatan tetap berada pada tenaga kesehatan.
          </p>
        </form>

        <section id="hasil-checkin" className="rounded-panel border border-border-subtle bg-surface p-5 sm:p-6 space-y-5" aria-live="polite">
          <div className="flex gap-3">
            <span className="h-fit shrink-0 rounded-full bg-accent-subtle px-3 py-1 text-xs font-semibold text-accent-hover">Langkah 2</span>
            <div>
              <h3 className="text-xl font-semibold text-ink">Hasil risiko yang transparan</h3>
              <p>
                Setiap poin berasal dari aturan yang dapat dijelaskan, bukan skor kotak
                hitam.
              </p>
            </div>
          </div>

          {lastResult ? (
            <>
              <div className={`rounded-card border p-5 risk-${lastResult.level}`}>
                <div>
                  <span className="text-sm font-semibold">{LEVEL_LABELS[lastResult.level]}</span>
                  <strong className="block text-4xl font-bold tabular-nums text-ink">{lastResult.score}</strong>
                  <span>dari 100 poin sinyal risiko</span>
                </div>
                <div
                  className="mt-4 h-2 overflow-hidden rounded-full bg-surface-subtle"
                  role="meter"
                  aria-label={`Skor risiko ${lastResult.score} dari 100`}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={lastResult.score}
                >
                  <span className={`block h-full rounded-full ${lastResult.level === "tinggi" ? "bg-error" : lastResult.level === "sedang" ? "bg-warning" : "bg-success"}`} style={{ width: `${lastResult.score}%` }} />
                </div>
                <p>{lastResult.patientMessage}</p>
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

              <h4 className="font-semibold text-ink">Faktor yang membentuk skor</h4>
              {lastResult.factors.length > 0 ? (
                <ul className="divide-y divide-border-subtle rounded-card border border-border-subtle">
                  {lastResult.factors.map((factor) => (
                    <li key={factor.id} className="flex items-start justify-between gap-4 px-4 py-3">
                      <div>
                        <strong className="text-sm text-ink">{factor.label}</strong>
                        <p className="text-sm text-ink-secondary">{factor.explanation}</p>
                      </div>
                      <span className="shrink-0 font-semibold tabular-nums text-ink">+{factor.points}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="rounded-card bg-surface-subtle p-4 text-sm text-ink-secondary">
                  Tidak ada faktor risiko yang terdeteksi dari check-in ini. Tetap lanjutkan
                  pengobatan dan laporkan perubahan kondisi berikutnya.
                </p>
              )}

              <a className="inline-flex min-h-12 items-center text-sm font-semibold text-accent hover:text-accent-hover" href={showQueue ? "#antrean-tindak-lanjut" : "/login"}>
                {showQueue ? "Lihat Antrean Tindak Lanjut" : "Ganti Peran untuk Melihat Antrean"}
              </a>
            </>
          ) : (
            <div className="rounded-card bg-surface-subtle p-5 text-sm text-ink-secondary">
              <div className="hidden" aria-hidden="true">
                ?
              </div>
              <h4 className="font-semibold text-ink">Belum ada check-in baru</h4>
              <p>
                Gunakan salah satu contoh cepat atau isi formulir, lalu kirim check-in.
                Hasilnya akan menunjukkan level risiko, faktor penyebab, dan apakah laporan
                perlu masuk antrean {terms.companion}.
              </p>
              <ul className="mt-3 list-disc space-y-1 pl-5">
                <li>0 sampai 24 poin: risiko rendah</li>
                <li>25 sampai 54 poin: risiko sedang</li>
                <li>55 sampai 100 poin: risiko tinggi</li>
                <li>Tanda bahaya selalu diprioritaskan untuk penilaian segera</li>
              </ul>
            </div>
          )}
        </section>
      </div>
      ) : null}

      {showQueue ? (
      <section id="antrean-tindak-lanjut" className="rounded-panel border border-border-subtle bg-surface p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex gap-3">
            <span className="h-fit shrink-0 rounded-full bg-accent-subtle px-3 py-1 text-xs font-semibold text-accent-hover">Langkah 3</span>
            <div>
              <h3 className="text-xl font-semibold text-ink">{terms.queueTitle}</h3>
              <p>
                Tugas terbuka diurutkan dari risiko tertinggi dan laporan yang lebih dulu
                masuk. Semua pasien berikut adalah data contoh.
              </p>
            </div>
          </div>
          <div className="flex gap-6" aria-label="Ringkasan antrean">
            <div>
              <strong className="block text-2xl font-bold tabular-nums text-ink">{openCount}</strong>
              <span className="text-xs text-ink-muted">tugas terbuka</span>
            </div>
            <div>
              <strong className="block text-2xl font-bold tabular-nums text-ink">{highCount}</strong>
              <span className="text-xs text-ink-muted">risiko tinggi</span>
            </div>
            <div>
              <strong className="block text-2xl font-bold tabular-nums text-ink">{completedCount}</strong>
              <span className="text-xs text-ink-muted">selesai tercatat</span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-2" aria-label="Filter antrean">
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
              onClick={() => setQueueFilter(value)}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <div className="space-y-2" aria-label="Daftar tugas tindak lanjut">
            {visibleTasks.length > 0 ? (
              visibleTasks.map((task) => (
                <button
                  key={task.id}
                  type="button"
                  className={`w-full rounded-card border border-border-subtle bg-surface p-4 text-left transition-colors duration-150 hover:border-border-strong motion-reduce:transition-none ${selectedTask?.id === task.id ? "is-selected" : ""}`}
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
                  <span className={`mt-2 inline-block rounded-full px-2.5 py-1 text-xs font-semibold status-${task.status}`}>
                    {STATUS_LABELS[task.status]}
                  </span>
                </button>
              ))
            ) : (
              <p className="rounded-card bg-surface-subtle p-4 text-sm text-ink-secondary">Tidak ada tugas pada filter ini.</p>
            )}
          </div>

          {selectedTask ? (
            <article className="space-y-5 rounded-card border border-border-subtle p-5" aria-label="Detail tugas terpilih">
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

              <div className="space-y-2 text-sm text-ink-secondary">
                <h5 className="font-semibold text-ink">Ringkasan laporan</h5>
                <p>{selectedTask.summary}</p>
              </div>

              <div className="space-y-2 text-sm text-ink-secondary">
                <h5 className="font-semibold text-ink">Alasan prioritas</h5>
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
                  <p>Tidak ada faktor risiko khusus pada laporan ini.</p>
                )}
                <p className="rounded-control bg-accent-subtle p-3 text-ink-secondary">{selectedTask.risk.recommendedAction}</p>
              </div>

              <label className="block text-sm font-semibold text-ink" htmlFor="follow-up-note">
                Catatan tindak lanjut
                <textarea
                  id="follow-up-note"
                  rows={4}
                  value={noteDraft}
                  onChange={(event) => setNoteDraft(event.target.value)}
                  className="mt-1.5 block w-full rounded-control border border-border-strong bg-surface px-3 py-2.5 font-normal text-ink placeholder:text-ink-muted focus:border-accent" placeholder="Contoh: Sudah menghubungi pasien dan menyepakati langkah berikutnya."
                />
              </label>

              <div className="flex flex-wrap gap-2">
                <button type="button" className="flex min-h-12 items-center justify-center rounded-control px-4 text-sm font-semibold transition-colors duration-150 motion-reduce:transition-none border border-border-strong bg-surface text-ink hover:bg-surface-subtle" onClick={saveFollowUpNote}>
                  Simpan Catatan Tindak Lanjut
                </button>
                {selectedTask.status === "selesai" ? (
                  <button type="button" className="flex min-h-12 items-center justify-center rounded-control px-4 text-sm font-semibold transition-colors duration-150 motion-reduce:transition-none text-ink-secondary hover:bg-surface-subtle hover:text-ink" onClick={reopenSelectedTask}>
                    Buka Kembali Tugas
                  </button>
                ) : (
                  <button type="button" className="flex min-h-12 items-center justify-center rounded-control px-4 text-sm font-semibold transition-colors duration-150 motion-reduce:transition-none bg-accent text-white hover:bg-accent-hover active:scale-[0.98]" onClick={completeSelectedTask}>
                    Tandai Tugas Selesai
                  </button>
                )}
              </div>

              <ol className="space-y-3 border-t border-border-subtle pt-4 text-sm" aria-label="Riwayat tindak lanjut">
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
                  <span>
                    {selectedTask.followUpNote || "Belum ada catatan dari pendamping/petugas."}
                  </span>
                </li>
                <li>
                  <strong>
                    {selectedTask.status === "selesai"
                      ? "Lingkar tindak lanjut tertutup"
                      : "Belum selesai"}
                  </strong>
                  <span>
                    {selectedTask.completedAtLabel
                      ? `Selesai ${selectedTask.completedAtLabel.toLowerCase()}`
                      : "Tugas tetap terbuka sampai tindakan dicatat dan ditandai selesai."}
                  </span>
                </li>
              </ol>
            </article>
          ) : null}
        </div>
      </section>
      ) : null}
    </div>
  );
}
