import assert from "node:assert/strict";
import {
  achievementFeedback,
  computeGamification,
  jakartaDateKey,
} from "../lib/gamification.ts";

// 28 Des 2026, 12.00 WIB.
const now = new Date("2026-12-28T05:00:00Z");
const day = (offset, doseStatus = "sudah", hasDanger = false) => ({
  createdAt: new Date(now.getTime() - offset * 24 * 60 * 60 * 1000),
  doseStatus,
  hasDanger,
});

assert.equal(jakartaDateKey(now), "2026-12-28");
// 23.30 UTC = 06.30 WIB hari berikutnya.
assert.equal(jakartaDateKey(new Date("2026-12-28T23:30:00Z")), "2026-12-29");

const empty = computeGamification([], now);
assert.equal(empty.currentStreak, 0);
assert.equal(empty.totalDoseDays, 0);
assert.equal(empty.nextMilestone.id, "laporan-pertama");
assert.equal(empty.controlCard.length, 28);
assert.equal(empty.controlCard[27].isToday, true);

const week = computeGamification(
  [0, 1, 2, 3, 4, 5, 6].map((offset) => day(offset)),
  now,
);
assert.equal(week.currentStreak, 7);
assert.equal(week.longestStreak, 7);
assert.equal(week.totalDoseDays, 7);
assert.equal(
  week.milestones.find((m) => m.id === "tujuh-hari").achieved,
  true,
);
assert.equal(week.nextMilestone.id, "tiga-puluh-hari");
assert.equal(week.daysToNextMilestone, 23);
assert.equal(week.doseTakenToday, true);

// Laporan ganda sehari tidak menggandakan capaian.
const duplicate = computeGamification([day(0), day(0), day(0, "belum")], now);
assert.equal(duplicate.totalDoseDays, 1);
assert.equal(duplicate.totalReportDays, 1);
assert.equal(duplicate.currentStreak, 1);

// Bolong memutus rangkaian berjalan, lencana dan rekor tetap.
const broken = computeGamification(
  [day(0), day(2), day(3), day(4), day(5), day(6), day(7), day(8)],
  now,
);
assert.equal(broken.currentStreak, 1);
assert.equal(broken.longestStreak, 7);
assert.equal(broken.totalDoseDays, 8);

// Rangkaian kemarin masih berjalan walau hari ini belum melapor.
const yesterday = computeGamification([day(1), day(2), day(3)], now);
assert.equal(yesterday.currentStreak, 3);
assert.equal(yesterday.reportedToday, false);

// Dosis terlewat tercatat di kartu, tidak menambah rangkaian.
const missed = computeGamification([day(0, "terlewat"), day(1)], now);
assert.equal(missed.totalDoseDays, 1);
assert.equal(missed.controlCard[27].status, "terlewat");
assert.equal(missed.currentStreak, 1);

// Tanda bahaya ditandai di kartu dan tidak dirayakan.
const danger = computeGamification([day(0, "sudah", true)], now);
assert.equal(danger.controlCard[27].hasDanger, true);
assert.equal(
  achievementFeedback(danger, { hasDanger: true, discreetMode: false }),
  null,
);

// Tonggak 30 dan 60 hari.
const month = computeGamification(
  Array.from({ length: 30 }, (_, offset) => day(offset)),
  now,
);
assert.equal(month.milestones.find((m) => m.id === "tiga-puluh-hari").achieved, true);
assert.match(
  achievementFeedback(month, { hasDanger: false, discreetMode: true }),
  /Satu bulan hebat/,
);
const intensive = computeGamification(
  Array.from({ length: 60 }, (_, offset) => day(offset)),
  now,
);
assert.equal(
  intensive.milestones.find((m) => m.id === "fase-intensif").achieved,
  true,
);

console.log(
  "Gamification tests passed: rangkaian, bolong, laporan ganda, tonggak 7/30/60 hari, kartu kontrol, dan tanda bahaya tanpa perayaan.",
);
