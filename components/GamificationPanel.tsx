"use client";

import { useMemo } from "react";
import {
  computeGamification,
  type GamificationReport,
} from "@/lib/gamification";
import type { FollowUpTask } from "@/lib/types";

const DAY_STATUS_LABELS = {
  diminum: "dosis diminum",
  belum: "dosis belum diminum",
  terlewat: "dosis terlewat",
  "tanpa-laporan": "belum ada laporan",
} as const;

/**
 * Panel capaian dan kartu kontrol mandiri untuk halaman pasien.
 * Capaian privat: tanpa peringkat, tanpa poin tukar. Kartu adalah catatan
 * laporan pasien, bukan verifikasi minum obat oleh pendamping.
 */
export default function GamificationPanel({
  tasks,
  discreetMode,
}: {
  tasks: FollowUpTask[];
  discreetMode: boolean;
}) {
  const result = useMemo(() => {
    // Hanya laporan pasien contoh yang sedang masuk (DEMO-01). Tugas
    // contoh peran lain tidak ikut menghitung capaian pasien ini.
    const reports: GamificationReport[] = tasks
      .filter((task) => task.patientCode === "DEMO-01" && task.createdAt > 0)
      .map((task) => ({
        createdAt: task.createdAt,
        doseStatus: task.checkIn.doseStatus,
        hasDanger: task.risk.dangerSymptoms.length > 0,
      }));
    return computeGamification(reports);
  }, [tasks]);

  const title = discreetMode
    ? "Kartu kontrol dan capaianku"
    : "Kartu kontrol mandiri dan capaianku";
  const companion = discreetMode ? "pendamping" : "PMO atau petugas";

  return (
    <section
      id="kartu-kontrol"
      className="rounded-panel border border-border-subtle bg-surface p-5 sm:p-6 space-y-5"
      aria-label={title}
    >
      <div className="flex gap-3">
        <span className="h-fit shrink-0 rounded-full bg-accent-subtle px-3 py-1 text-xs font-semibold text-accent-hover">
          Capaianku
        </span>
        <div>
          <h3 className="text-xl font-semibold text-ink">{title}</h3>
          <p className="mt-1 text-sm text-ink-secondary">
            Setiap laporan harian mengisi kartu ini. Tunjukkan kartu ini saat
            kontrol, dan ceritakan juga bila ada hari yang terlewat. Kartu ini
            catatan laporanmu sendiri, bukan bukti yang diperiksa {companion}.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3 text-center">
        <div className="rounded-card bg-accent-subtle p-4">
          <strong className="block font-mono text-3xl font-bold tabular-nums text-ink">
            {result.currentStreak}
          </strong>
          <span className="text-xs text-ink-secondary">
            hari berturut-turut
          </span>
        </div>
        <div className="rounded-card bg-surface-subtle p-4">
          <strong className="block font-mono text-3xl font-bold tabular-nums text-ink">
            {result.totalDoseDays}
          </strong>
          <span className="text-xs text-ink-secondary">
            hari tercatat diminum
          </span>
        </div>
        <div className="rounded-card bg-surface-subtle p-4">
          <strong className="block font-mono text-3xl font-bold tabular-nums text-ink">
            {result.longestStreak}
          </strong>
          <span className="text-xs text-ink-secondary">
            rangkaian terpanjang
          </span>
        </div>
      </div>

      {result.totalReportDays === 0 ? (
        <p className="rounded-card bg-surface-subtle p-4 text-sm text-ink-secondary">
          Kartumu masih kosong. Kirim laporan harian pertamamu untuk mendapat
          lencana “Langkah pertama”.
        </p>
      ) : result.nextMilestone ? (
        <p className="text-sm text-ink-secondary">
          {result.daysToNextMilestone} hari lagi menuju lencana{" "}
          <strong className="text-ink">“{result.nextMilestone.label}”</strong>.
          Satu hari pada satu waktu, kamu bisa.
        </p>
      ) : (
        <p className="text-sm text-ink-secondary">
          Semua lencana sudah kamu dapat. Tetap laporkan kondisimu dan datang
          kontrol sesuai jadwal, ya.
        </p>
      )}

      <div>
        <h4 className="font-semibold text-ink">Lencanaku</h4>
        <ul className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
          {result.milestones.map((milestone) => (
            <li
              key={milestone.id}
              className={`rounded-card border p-3 text-center ${
                milestone.achieved
                  ? "border-accent bg-accent-subtle"
                  : "border-border-subtle bg-surface opacity-70"
              }`}
              aria-label={`${milestone.label}, ${milestone.achieved ? "sudah didapat" : `belum didapat, perlu ${milestone.targetDays} hari`}`}
            >
              <span className="block text-2xl" aria-hidden="true">
                {milestone.achieved ? "★" : "☆"}
              </span>
              <strong className="block text-sm text-ink">{milestone.label}</strong>
              <span className="block text-xs text-ink-muted">
                {milestone.targetDays} hari
              </span>
            </li>
          ))}
        </ul>
      </div>

      <div>
        <h4 className="font-semibold text-ink">Kartu kontrol 28 hari terakhir</h4>
        <div
          className="mt-3 grid grid-cols-7 gap-1.5"
          role="list"
          aria-label="Kalender kartu kontrol 28 hari terakhir"
        >
          {result.controlCard.map((day) => (
            <div
              key={day.dateKey}
              role="listitem"
              title={`${day.dateKey}: ${DAY_STATUS_LABELS[day.status]}${day.hasDanger ? ", ada tanda bahaya" : ""}`}
              aria-label={`${day.dateKey}: ${DAY_STATUS_LABELS[day.status]}${day.hasDanger ? ", ada tanda bahaya" : ""}${day.isToday ? ", hari ini" : ""}`}
              className={`flex min-h-11 flex-col items-center justify-center rounded-control border text-xs font-semibold tabular-nums ${
                day.status === "diminum"
                  ? "border-accent bg-accent text-white"
                  : day.status === "terlewat"
                    ? "border-warning bg-warning-bg text-ink"
                    : day.status === "belum"
                      ? "border-border-strong bg-surface-subtle text-ink"
                      : "border-border-subtle bg-surface text-ink-muted"
              } ${day.isToday ? "ring-2 ring-accent ring-offset-1" : ""}`}
            >
              <span>{day.dayOfMonth}</span>
              <span aria-hidden="true">
                {day.hasDanger
                  ? "!"
                  : day.status === "diminum"
                    ? "✓"
                    : day.status === "terlewat"
                      ? "×"
                      : day.status === "belum"
                        ? "•"
                        : "–"}
              </span>
            </div>
          ))}
        </div>
        <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-secondary">
          <li>✓ dosis diminum</li>
          <li>• belum diminum</li>
          <li>× terlewat</li>
          <li>– belum ada laporan</li>
          <li>! ada tanda bahaya, segera hubungi {companion}</li>
        </ul>
      </div>

      <p className="text-xs text-ink-muted">
        Capaian ini hanya untukmu dan pendampingmu, tidak dibandingkan dengan
        pasien lain. Bila rangkaianmu putus, lencanamu tetap ada dan kamu bisa
        mulai lagi hari ini. Aplikasi ini tidak menggantikan {companion}.
      </p>
    </section>
  );
}
