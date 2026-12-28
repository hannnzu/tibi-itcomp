import type { DoseStatus } from "./types";

/**
 * Mesin capaian murni untuk gamifikasi Tibi.
 *
 * Capaian adalah turunan dari laporan harian yang sudah tersimpan, bukan
 * tabel baru dan bukan verifikasi minum obat. Satu hari kalender
 * Asia/Jakarta hanya dihitung sekali walau laporan dikirim berkali-kali.
 * Laporan dosis belum/terlewat tetap tampil di kartu kontrol, tetapi tidak
 * menambah rangkaian hari dosis diminum.
 */

export interface GamificationReport {
  /** Waktu laporan: epoch ms, ISO string, atau Date. */
  createdAt: number | string | Date;
  doseStatus: DoseStatus;
  /** True bila laporan memuat tanda bahaya; tidak dirayakan. */
  hasDanger?: boolean;
}

export interface Milestone {
  id: string;
  label: string;
  /** Jumlah hari dosis diminum yang dibutuhkan. */
  targetDays: number;
  achieved: boolean;
}

export interface ControlCardDay {
  /** Kunci tanggal Asia/Jakarta, format YYYY-MM-DD. */
  dateKey: string;
  /** Nomor tanggal untuk ditampilkan. */
  dayOfMonth: number;
  status: "diminum" | "belum" | "terlewat" | "tanpa-laporan";
  hasDanger: boolean;
  isToday: boolean;
}

export interface GamificationResult {
  /** Rangkaian hari dosis diminum yang masih berjalan (hari ini/kemarin). */
  currentStreak: number;
  longestStreak: number;
  /** Jumlah hari berbeda dengan dosis diminum. */
  totalDoseDays: number;
  /** Jumlah hari berbeda dengan laporan apa pun. */
  totalReportDays: number;
  milestones: Milestone[];
  nextMilestone: Milestone | null;
  /** Hari dosis diminum yang masih kurang menuju tonggak berikut. */
  daysToNextMilestone: number | null;
  /** Kalender kartu kontrol 28 hari terakhir, urut lama ke baru. */
  controlCard: ControlCardDay[];
  reportedToday: boolean;
  doseTakenToday: boolean;
}

const MILESTONE_DEFS: Array<{ id: string; label: string; targetDays: number }> = [
  { id: "laporan-pertama", label: "Langkah pertama", targetDays: 1 },
  { id: "tujuh-hari", label: "Satu minggu kuat", targetDays: 7 },
  { id: "tiga-puluh-hari", label: "Satu bulan hebat", targetDays: 30 },
  { id: "fase-intensif", label: "Fase awal selesai", targetDays: 60 },
  { id: "seratus-hari", label: "Seratus hari berjuang", targetDays: 100 },
  { id: "pengobatan-tuntas", label: "Pengobatan tuntas", targetDays: 180 },
];

const DAY_MS = 24 * 60 * 60 * 1000;

/** Kunci tanggal YYYY-MM-DD menurut Asia/Jakarta. */
export function jakartaDateKey(value: number | string | Date): string | null {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const get = (type: string) => parts.find((part) => part.type === type)?.value;
  const year = get("year");
  const month = get("month");
  const day = get("day");
  if (!year || !month || !day) return null;
  return `${year}-${month}-${day}`;
}

function keyToUtcMs(dateKey: string): number {
  const [year, month, day] = dateKey.split("-").map(Number);
  return Date.UTC(year, month - 1, day);
}

function addDays(dateKey: string, days: number): string {
  const date = new Date(keyToUtcMs(dateKey) + days * DAY_MS);
  return date.toISOString().slice(0, 10);
}

interface DayRecord {
  doseTaken: boolean;
  doseStatus: DoseStatus;
  hasDanger: boolean;
}

export function computeGamification(
  reports: GamificationReport[],
  now: number | string | Date = new Date(),
): GamificationResult {
  const todayKey = jakartaDateKey(now) ?? new Date().toISOString().slice(0, 10);
  const byDay = new Map<string, DayRecord>();

  for (const report of reports) {
    const dateKey = jakartaDateKey(report.createdAt);
    if (!dateKey || dateKey > todayKey) continue;
    const existing = byDay.get(dateKey);
    // Laporan terbaik hari itu yang menentukan: dosis diminum mengalahkan
    // belum/terlewat, tanda bahaya tetap ditandai bila pernah dilaporkan.
    const doseTaken = report.doseStatus === "sudah" || Boolean(existing?.doseTaken);
    byDay.set(dateKey, {
      doseTaken,
      doseStatus: doseTaken ? "sudah" : report.doseStatus,
      hasDanger: Boolean(report.hasDanger) || Boolean(existing?.hasDanger),
    });
  }

  const doseDays = [...byDay.entries()]
    .filter(([, record]) => record.doseTaken)
    .map(([dateKey]) => dateKey)
    .sort();

  let longestStreak = 0;
  let run = 0;
  let previousKey: string | null = null;
  for (const dateKey of doseDays) {
    run = previousKey && addDays(previousKey, 1) === dateKey ? run + 1 : 1;
    longestStreak = Math.max(longestStreak, run);
    previousKey = dateKey;
  }

  // Rangkaian masih berjalan bila dosis terakhir diminum hari ini atau
  // kemarin; sesudah itu rangkaian mulai lagi tanpa menghapus lencana.
  let currentStreak = 0;
  const lastDoseDay = doseDays[doseDays.length - 1];
  if (lastDoseDay === todayKey || lastDoseDay === addDays(todayKey, -1)) {
    currentStreak = 1;
    for (let i = doseDays.length - 1; i > 0; i -= 1) {
      if (addDays(doseDays[i - 1], 1) === doseDays[i]) currentStreak += 1;
      else break;
    }
  }

  const totalDoseDays = doseDays.length;
  const milestones = MILESTONE_DEFS.map((def) => ({
    ...def,
    achieved: totalDoseDays >= def.targetDays,
  }));
  const nextMilestone = milestones.find((milestone) => !milestone.achieved) ?? null;

  const controlCard: ControlCardDay[] = [];
  for (let offset = 27; offset >= 0; offset -= 1) {
    const dateKey = addDays(todayKey, -offset);
    const record = byDay.get(dateKey);
    controlCard.push({
      dateKey,
      dayOfMonth: Number(dateKey.slice(8, 10)),
      status: !record
        ? "tanpa-laporan"
        : record.doseTaken
          ? "diminum"
          : record.doseStatus === "terlewat"
            ? "terlewat"
            : "belum",
      hasDanger: Boolean(record?.hasDanger),
      isToday: offset === 0,
    });
  }

  return {
    currentStreak,
    longestStreak,
    totalDoseDays,
    totalReportDays: byDay.size,
    milestones,
    nextMilestone,
    daysToNextMilestone: nextMilestone
      ? nextMilestone.targetDays - totalDoseDays
      : null,
    controlCard,
    reportedToday: byDay.has(todayKey),
    doseTakenToday: Boolean(byDay.get(todayKey)?.doseTaken),
  };
}

/**
 * Umpan balik capaian sesudah laporan berhasil tersimpan. Mengembalikan
 * null untuk tanda bahaya: arahan keselamatan menggantikan perayaan.
 */
export function achievementFeedback(
  result: GamificationResult,
  options: { hasDanger: boolean; discreetMode: boolean },
): string | null {
  if (options.hasDanger) return null;
  const medicine = options.discreetMode ? "obat harian" : "obat";
  if (!result.doseTakenToday) {
    return `Kartu kontrolmu sudah terisi hari ini. Besok kita coba lagi minum ${medicine} tepat waktu, ya.`;
  }
  const newlyAchieved = [...result.milestones]
    .reverse()
    .find((milestone) => milestone.achieved && milestone.targetDays === result.totalDoseDays);
  if (newlyAchieved) {
    return `Hebat, kamu mendapat lencana “${newlyAchieved.label}”. Kartu kontrolmu terisi ${result.totalDoseDays} hari.`;
  }
  if (result.currentStreak >= 2) {
    return `Bagus, ${result.currentStreak} hari berturut-turut. Kartu kontrolmu terisi ${result.totalDoseDays} hari.`;
  }
  return `Bagus, kartu kontrolmu terisi hari ini. Total ${result.totalDoseDays} hari tercatat.`;
}
