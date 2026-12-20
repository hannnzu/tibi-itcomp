import assert from "node:assert/strict";
import { assessRisk } from "../lib/risk.ts";

const base = {
  doseStatus: "sudah",
  missedDosesLast7Days: 0,
  medicineDaysLeft: 14,
  daysUntilControl: 12,
  symptoms: [],
  disturbanceLevel: 0,
  barriers: [],
};

const low = assessRisk(base);
assert.equal(low.level, "rendah");
assert.equal(low.score, 0);
assert.equal(low.triageLevel, "rutin");
assert.equal(low.needsFollowUp, false);

const medium = assessRisk({
  ...base,
  doseStatus: "belum",
  missedDosesLast7Days: 1,
  medicineDaysLeft: 6,
  daysUntilControl: 4,
  symptoms: ["gatal-ringan"],
  disturbanceLevel: 1,
  barriers: ["stigma", "dukungan-lemah"],
});
assert.equal(medium.level, "sedang");
assert.ok(medium.score >= 25 && medium.score < 55);
assert.equal(medium.needsFollowUp, true);
assert.ok(medium.factors.length >= 4);

const high = assessRisk({
  ...base,
  doseStatus: "terlewat",
  missedDosesLast7Days: 3,
  medicineDaysLeft: 2,
  daysUntilControl: 5,
  symptoms: ["mual", "nyeri-sendi"],
  disturbanceLevel: 2,
  barriers: ["efek-samping", "merasa-sembuh"],
});
assert.equal(high.level, "tinggi");
assert.ok(high.score >= 55);
assert.equal(high.triageLevel, "perlu-tindak-lanjut");
assert.equal(high.needsFollowUp, true);

const danger = assessRisk({
  ...base,
  symptoms: ["mata-kulit-kuning", "muntah-berulang"],
  disturbanceLevel: 3,
  barriers: ["efek-samping"],
});
assert.equal(danger.level, "tinggi");
assert.equal(danger.triageLevel, "segera");
assert.deepEqual(danger.dangerSymptoms, [
  "mata-kulit-kuning",
  "muntah-berulang",
]);
assert.match(danger.recommendedAction, /Jangan mengubah atau menghentikan dosis/);

const capped = assessRisk({
  doseStatus: "terlewat",
  missedDosesLast7Days: 7,
  medicineDaysLeft: 0,
  daysUntilControl: -3,
  symptoms: ["mual", "sesak-berat", "batuk-darah"],
  disturbanceLevel: 3,
  barriers: [
    "lupa",
    "efek-samping",
    "stigma",
    "transport-biaya",
    "merasa-sembuh",
    "dukungan-lemah",
  ],
});
assert.equal(capped.score, 100);
assert.equal(capped.level, "tinggi");
assert.equal(capped.triageLevel, "segera");

console.log("Risk logic tests passed: rendah, sedang, tinggi, tanda bahaya, dan batas skor 100.");
