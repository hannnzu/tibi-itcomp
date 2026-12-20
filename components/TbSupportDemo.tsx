"use client";

import { useEffect, useMemo, useState } from "react";
import {
  BARRIER_LABELS,
  DANGER_SYMPTOMS,
  SYMPTOM_LABELS,
  assessRisk,
  summarizeCheckIn,
} from "@/lib/risk";
import { createSeedTasks } from "@/lib/seed";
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

export default function TbSupportDemo() {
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
        queueTitle: "Antrean tindak lanjut pendamping",
      }
    : {
        title: "Check-in pasien TB",
        intro:
          "Ceritakan dosis OAT, keluhan, dan hambatan hari ini. Laporan berisiko akan menjadi tugas tindak lanjut PMO/petugas.",
        medicine: "OAT",
        companion: "PMO/petugas",
        queueTitle: "Antrean tindak lanjut PMO/petugas",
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
    setFeedback(`Tugas ${selectedTask.patientCode} dibuka kembali untuk ditindaklanjuti.`);
  }

  return (
    <div className="demo-shell">
      <div className="demo-toolbar" aria-label="Kontrol demo">
        <div className="demo-role-links">
          <a href="#checkin-pasien">1. Check-in pasien</a>
          <a href="#hasil-checkin">2. Hasil risiko</a>
          <a href="#antrean-tindak-lanjut">3. Antrean tindak lanjut</a>
        </div>
        <div className="demo-actions">
          <button
            type="button"
            className={`toggle-button ${discreetMode ? "is-active" : ""}`}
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
            <span aria-hidden="true">{discreetMode ? "●" : "○"}</span>
            Mode diskret {discreetMode ? "aktif" : "nonaktif"}
          </button>
          <button type="button" className="ghost-button" onClick={resetDemo}>
            Reset data demo
          </button>
        </div>
      </div>

      <p className="sample-data-note">
        <strong>Data contoh:</strong> semua pasien dan laporan pada demo ini adalah data
        dummy untuk keperluan lomba. Jangan masukkan data medis pribadi yang sebenarnya.
      </p>

      {feedback ? (
        <p className="feedback" role="status" aria-live="polite">
          {feedback}
        </p>
      ) : null}

      <div className="demo-grid">
        <form
          id="checkin-pasien"
          className="panel checkin-panel"
          onSubmit={submitCheckIn}
        >
          <div className="panel-heading">
            <span className="step-badge">Langkah 1</span>
            <div>
              <h3>{terms.title}</h3>
              <p>{terms.intro}</p>
            </div>
          </div>

          <div className="preset-box">
            <p>Isi cepat untuk demo:</p>
            <div className="preset-grid">
              {PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => {
                    setForm(preset.value);
                    setFeedback(
                      `Contoh “${preset.label}” dimuat. Tekan tombol kirim check-in untuk melihat hasilnya.`,
                    );
                  }}
                >
                  <strong>{preset.label}</strong>
                  <span>{preset.description}</span>
                </button>
              ))}
            </div>
          </div>

          <fieldset>
            <legend>Dosis {terms.medicine} hari ini</legend>
            <div className="segmented-control">
              {(
                [
                  ["sudah", "Sudah diminum"],
                  ["belum", "Belum diminum"],
                  ["terlewat", "Terlewat"],
                ] as Array<[DoseStatus, string]>
              ).map(([value, label]) => (
                <label key={value} className={form.doseStatus === value ? "selected" : ""}>
                  <input
                    type="radio"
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

          <div className="number-grid">
            <label>
              Dosis terlewat 7 hari terakhir
              <input
                type="number"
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
            <label>
              Sisa {terms.medicine} (hari)
              <input
                type="number"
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
            <label>
              Kontrol berikutnya (hari lagi)
              <input
                type="number"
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
              <small>Isi angka negatif bila jadwal kontrol sudah terlewat.</small>
            </label>
          </div>

          <fieldset>
            <legend>Keluhan atau efek samping yang dirasakan</legend>
            <div className="check-grid">
              {COMMON_SYMPTOMS.map((symptom) => (
                <label key={symptom} className="check-card">
                  <input
                    type="checkbox"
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

          <fieldset className="danger-fieldset">
            <legend>Tanda bahaya — pilih bila ada</legend>
            <p>
              Bila salah satu keluhan ini muncul, segera hubungi {terms.companion} atau
              fasilitas kesehatan. Jangan mengubah atau menghentikan dosis tanpa arahan
              tenaga kesehatan.
            </p>
            <div className="check-grid">
              {DANGER_SYMPTOMS.map((symptom) => (
                <label key={symptom} className="check-card danger-check">
                  <input
                    type="checkbox"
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

          <fieldset>
            <legend>Seberapa mengganggu keluhan tersebut?</legend>
            <div className="disturbance-grid">
              {[
                "Tidak mengganggu",
                "Sedikit mengganggu",
                "Cukup mengganggu",
                "Sangat mengganggu",
              ].map((label, index) => (
                <label
                  key={label}
                  className={form.disturbanceLevel === index ? "selected" : ""}
                >
                  <input
                    type="radio"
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

          <fieldset>
            <legend>Hambatan yang sedang dirasakan</legend>
            <div className="check-grid">
              {BARRIERS.map((barrier) => (
                <label key={barrier} className="check-card">
                  <input
                    type="checkbox"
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

          <button type="submit" className="primary-button submit-button">
            Kirim check-in dan lihat hasil risiko
          </button>
          <p className="form-disclaimer">
            Skor risiko adalah alat bantu prioritas tindak lanjut, bukan diagnosis atau
            prediksi medis. Keputusan pengobatan tetap berada pada tenaga kesehatan.
          </p>
        </form>

        <section id="hasil-checkin" className="panel result-panel" aria-live="polite">
          <div className="panel-heading">
            <span className="step-badge">Langkah 2</span>
            <div>
              <h3>Hasil risiko yang transparan</h3>
              <p>
                Setiap poin berasal dari aturan yang dapat dijelaskan, bukan skor kotak
                hitam.
              </p>
            </div>
          </div>

          {lastResult ? (
            <>
              <div className={`risk-summary risk-${lastResult.level}`}>
                <div>
                  <span className="risk-label">{LEVEL_LABELS[lastResult.level]}</span>
                  <strong>{lastResult.score}</strong>
                  <span>dari 100 poin sinyal risiko</span>
                </div>
                <div
                  className="risk-meter"
                  role="meter"
                  aria-label={`Skor risiko ${lastResult.score} dari 100`}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={lastResult.score}
                >
                  <span style={{ width: `${lastResult.score}%` }} />
                </div>
                <p>{lastResult.patientMessage}</p>
              </div>

              {lastResult.triageLevel === "segera" ? (
                <div className="danger-alert" role="alert">
                  <strong>Perlu penilaian segera.</strong>
                  <p>{lastResult.recommendedAction}</p>
                </div>
              ) : (
                <div className="action-box">
                  <strong>Tindakan yang disarankan</strong>
                  <p>{lastResult.recommendedAction}</p>
                </div>
              )}

              <h4>Faktor yang membentuk skor</h4>
              {lastResult.factors.length > 0 ? (
                <ul className="factor-list">
                  {lastResult.factors.map((factor) => (
                    <li key={factor.id}>
                      <div>
                        <strong>{factor.label}</strong>
                        <p>{factor.explanation}</p>
                      </div>
                      <span>+{factor.points}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="empty-state">
                  Tidak ada faktor risiko yang terdeteksi dari check-in ini. Tetap lanjutkan
                  pengobatan dan laporkan perubahan kondisi berikutnya.
                </p>
              )}

              <a className="secondary-link" href="#antrean-tindak-lanjut">
                Lihat antrean tindak lanjut
              </a>
            </>
          ) : (
            <div className="result-placeholder">
              <div className="placeholder-ring" aria-hidden="true">
                ?
              </div>
              <h4>Belum ada check-in baru</h4>
              <p>
                Gunakan salah satu contoh cepat atau isi formulir, lalu kirim check-in.
                Hasilnya akan menunjukkan level risiko, faktor penyebab, dan apakah laporan
                perlu masuk antrean {terms.companion}.
              </p>
              <ul>
                <li>0–24 poin: risiko rendah</li>
                <li>25–54 poin: risiko sedang</li>
                <li>55–100 poin: risiko tinggi</li>
                <li>Tanda bahaya selalu diprioritaskan untuk penilaian segera</li>
              </ul>
            </div>
          )}
        </section>
      </div>

      <section id="antrean-tindak-lanjut" className="panel queue-panel">
        <div className="queue-heading">
          <div className="panel-heading">
            <span className="step-badge">Langkah 3</span>
            <div>
              <h3>{terms.queueTitle}</h3>
              <p>
                Tugas terbuka diurutkan dari risiko tertinggi dan laporan yang lebih dulu
                masuk. Semua pasien berikut adalah data contoh.
              </p>
            </div>
          </div>
          <div className="queue-stats" aria-label="Ringkasan antrean">
            <div>
              <strong>{openCount}</strong>
              <span>tugas terbuka</span>
            </div>
            <div>
              <strong>{highCount}</strong>
              <span>risiko tinggi</span>
            </div>
            <div>
              <strong>{completedCount}</strong>
              <span>selesai tercatat</span>
            </div>
          </div>
        </div>

        <div className="filter-row" aria-label="Filter antrean">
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
              className={queueFilter === value ? "is-active" : ""}
              onClick={() => setQueueFilter(value)}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="queue-grid">
          <div className="task-list" aria-label="Daftar tugas tindak lanjut">
            {visibleTasks.length > 0 ? (
              visibleTasks.map((task) => (
                <button
                  key={task.id}
                  type="button"
                  className={`task-card ${selectedTask?.id === task.id ? "is-selected" : ""}`}
                  onClick={() => selectTask(task)}
                  aria-pressed={selectedTask?.id === task.id}
                >
                  <span className="task-card-top">
                    <strong>{task.patientCode}</strong>
                    <span className={`risk-badge risk-${task.risk.level}`}>
                      {LEVEL_LABELS[task.risk.level]} · {task.risk.score}
                    </span>
                  </span>
                  <span className="task-patient">{task.patientLabel}</span>
                  <span className="task-meta">
                    {task.treatmentLabel} · {task.createdAtLabel}
                  </span>
                  <span className={`status-badge status-${task.status}`}>
                    {STATUS_LABELS[task.status]}
                  </span>
                </button>
              ))
            ) : (
              <p className="empty-state">Tidak ada tugas pada filter ini.</p>
            )}
          </div>

          {selectedTask ? (
            <article className="task-detail" aria-label="Detail tugas terpilih">
              <div className="task-detail-heading">
                <div>
                  <p className="eyebrow">{selectedTask.patientCode} · data contoh</p>
                  <h4>{selectedTask.patientLabel}</h4>
                  <p>
                    {selectedTask.treatmentLabel} · dilaporkan {selectedTask.createdAtLabel}
                  </p>
                </div>
                <span className={`risk-badge risk-${selectedTask.risk.level}`}>
                  {LEVEL_LABELS[selectedTask.risk.level]} · {selectedTask.risk.score}/100
                </span>
              </div>

              <div className="detail-block">
                <h5>Ringkasan laporan</h5>
                <p>{selectedTask.summary}</p>
              </div>

              <div className="detail-block">
                <h5>Alasan prioritas</h5>
                {selectedTask.risk.factors.length > 0 ? (
                  <ul className="compact-factor-list">
                    {selectedTask.risk.factors.map((factor) => (
                      <li key={factor.id}>
                        <span>{factor.label}</span>
                        <strong>+{factor.points}</strong>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p>Tidak ada faktor risiko khusus pada laporan ini.</p>
                )}
                <p className="recommended-action">{selectedTask.risk.recommendedAction}</p>
              </div>

              <label className="note-label" htmlFor="follow-up-note">
                Catatan tindak lanjut
                <textarea
                  id="follow-up-note"
                  rows={4}
                  value={noteDraft}
                  onChange={(event) => setNoteDraft(event.target.value)}
                  placeholder="Contoh: Sudah menghubungi pasien, menggali hambatan, dan menyepakati langkah berikutnya..."
                />
              </label>

              <div className="task-actions">
                <button type="button" className="secondary-button" onClick={saveFollowUpNote}>
                  Catat tindak lanjut
                </button>
                {selectedTask.status === "selesai" ? (
                  <button type="button" className="ghost-button" onClick={reopenSelectedTask}>
                    Buka kembali
                  </button>
                ) : (
                  <button type="button" className="primary-button" onClick={completeSelectedTask}>
                    Tandai selesai
                  </button>
                )}
              </div>

              <ol className="timeline" aria-label="Riwayat tindak lanjut">
                <li>
                  <strong>Laporan diterima</strong>
                  <span>{selectedTask.createdAtLabel}</span>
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
    </div>
  );
}
