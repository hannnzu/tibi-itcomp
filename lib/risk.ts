import type {
  BarrierId,
  CheckInInput,
  RiskFactor,
  RiskLevel,
  RiskResult,
  SymptomId,
  TriageLevel,
} from "./types";

export const SYMPTOM_LABELS: Record<SymptomId, string> = {
  mual: "Mual",
  "nyeri-sendi": "Nyeri sendi",
  "gatal-ringan": "Gatal ringan",
  lelah: "Lelah / lemas",
  "urine-kemerahan": "Urine (air kencing) kemerahan",
  "muntah-berulang": "Muntah berulang",
  "mata-kulit-kuning": "Mata atau kulit menguning",
  "sesak-berat": "Sesak napas berat",
  "batuk-darah": "Batuk darah",
  "penglihatan-berubah": "Penglihatan berubah",
  "ruam-berat": "Ruam berat / kulit melepuh",
  pingsan: "Pingsan atau hampir pingsan",
};

export const DANGER_SYMPTOMS: SymptomId[] = [
  "muntah-berulang",
  "mata-kulit-kuning",
  "sesak-berat",
  "batuk-darah",
  "penglihatan-berubah",
  "ruam-berat",
  "pingsan",
];

export const BARRIER_LABELS: Record<BarrierId, string> = {
  lupa: "Sering lupa",
  "efek-samping": "Efek samping mengganggu",
  stigma: "Khawatir diketahui orang lain",
  "transport-biaya": "Transportasi atau biaya",
  "merasa-sembuh": "Merasa sudah sembuh",
  "dukungan-lemah": "Dukungan keluarga/pendamping melemah",
};

const BARRIER_WEIGHTS: Record<BarrierId, { points: number; explanation: string }> = {
  lupa: {
    points: 5,
    explanation: "Kelupaan yang berulang dapat berubah menjadi dosis terlewat bila tidak ada pengingat dan pendampingan.",
  },
  "efek-samping": {
    points: 12,
    explanation: "Keluhan setelah minum obat yang tidak cepat mendapat arahan dapat membuat pasien berhenti diam-diam.",
  },
  stigma: {
    points: 10,
    explanation: "Rasa khawatir diketahui orang lain dapat membuat pasien menghindari kontrol atau pengambilan obat.",
  },
  "transport-biaya": {
    points: 10,
    explanation: "Hambatan perjalanan dan biaya dapat membuat kontrol dan persediaan obat terputus.",
  },
  "merasa-sembuh": {
    points: 14,
    explanation: "Gejala dapat membaik sebelum pengobatan selesai, sehingga pasien merasa tidak perlu melanjutkan pengobatan.",
  },
  "dukungan-lemah": {
    points: 8,
    explanation: "Bila dukungan pendamping melemah, pasien lebih sulit mendapat bantuan saat muncul hambatan.",
  },
};

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, Number.isFinite(value) ? value : min));
}

function levelFromScore(score: number): RiskLevel {
  if (score >= 55) return "tinggi";
  if (score >= 25) return "sedang";
  return "rendah";
}

/**
 * Mesin risiko rule-based yang sengaja transparan.
 * Skor ini hanya membantu memprioritaskan tindak lanjut manusia;
 * bukan AI, bukan diagnosis, dan bukan prediksi klinis.
 */
export function assessRisk(input: CheckInInput): RiskResult {
  const factors: RiskFactor[] = [];
  const addFactor = (factor: RiskFactor) => {
    if (factor.points > 0) factors.push(factor);
  };

  if (input.doseStatus === "belum") {
    addFactor({
      id: "dose-not-taken-yet",
      label: "Dosis hari ini belum diminum",
      points: 8,
      explanation: "Dosis yang belum diminum perlu diingatkan dan dipastikan pada hari yang sama.",
    });
  }

  if (input.doseStatus === "terlewat") {
    addFactor({
      id: "dose-missed-today",
      label: "Dosis hari ini terlewat",
      points: 18,
      explanation: "Dosis terlewat adalah sinyal langsung bahwa pendampingan perlu diperkuat.",
    });
  }

  const missed = clamp(Math.round(input.missedDosesLast7Days), 0, 7);
  if (missed > 0) {
    addFactor({
      id: "missed-last-7-days",
      label: `${missed} dosis terlewat dalam 7 hari terakhir`,
      points: missed === 1 ? 6 : missed === 2 ? 12 : 20,
      explanation: "Dosis yang berulang kali terlewat dalam sepekan dapat menjadi awal pasien berhenti berobat.",
    });
  }

  const medicineDaysLeft = clamp(Math.round(input.medicineDaysLeft), 0, 60);
  const daysUntilControl = clamp(Math.round(input.daysUntilControl), -30, 60);

  if (daysUntilControl < 0) {
    addFactor({
      id: "control-overdue",
      label: `Jadwal kontrol terlewat ${Math.abs(daysUntilControl)} hari`,
      points: 16,
      explanation: "Kontrol yang terlewat dapat memutus persediaan obat dan pemantauan petugas.",
    });
  } else if (medicineDaysLeft <= 2 && daysUntilControl > medicineDaysLeft) {
    addFactor({
      id: "medicine-gap",
      label: "Sisa obat dapat habis sebelum jadwal kontrol",
      points: 14,
      explanation: `Sisa obat sekitar ${medicineDaysLeft} hari, sedangkan kontrol masih ${daysUntilControl} hari lagi.`,
    });
  } else if (medicineDaysLeft <= 3) {
    addFactor({
      id: "medicine-low",
      label: "Sisa obat tinggal sedikit",
      points: 8,
      explanation: "Persediaan obat yang menipis perlu dipastikan sebelum benar-benar habis.",
    });
  } else if (daysUntilControl <= 2) {
    addFactor({
      id: "control-soon",
      label: "Jadwal kontrol sudah dekat",
      points: 4,
      explanation: "Kontrol terdekat perlu diingatkan agar persediaan dan pemantauan tidak terputus.",
    });
  }

  const uniqueSymptoms = [...new Set(input.symptoms)];
  const dangerSymptoms = uniqueSymptoms.filter((symptom) =>
    DANGER_SYMPTOMS.includes(symptom),
  );
  const nonDangerSymptoms = uniqueSymptoms.filter(
    (symptom) => !DANGER_SYMPTOMS.includes(symptom),
  );

  if (nonDangerSymptoms.length > 0) {
    addFactor({
      id: "side-effects",
      label: `Keluhan dilaporkan: ${nonDangerSymptoms
        .map((symptom) => SYMPTOM_LABELS[symptom])
        .join(", ")}`,
      points: Math.min(9, nonDangerSymptoms.length * 3),
      explanation: "Keluhan perlu dicatat dan diteruskan agar pasien mendapat arahan yang tepat dan tidak berhenti sendiri.",
    });
  }

  if (dangerSymptoms.length > 0) {
    addFactor({
      id: "danger-symptoms",
      label: `Tanda bahaya: ${dangerSymptoms
        .map((symptom) => SYMPTOM_LABELS[symptom])
        .join(", ")}`,
      points: 35,
      explanation: "Keluhan ini memerlukan penilaian segera oleh petugas atau fasilitas kesehatan.",
    });
  }

  const disturbancePoints = [0, 4, 10, 18][input.disturbanceLevel] ?? 0;
  if (disturbancePoints > 0) {
    addFactor({
      id: "disturbance",
      label:
        input.disturbanceLevel === 1
          ? "Keluhan sedikit mengganggu"
          : input.disturbanceLevel === 2
            ? "Keluhan cukup mengganggu aktivitas"
            : "Keluhan sangat mengganggu aktivitas",
      points: disturbancePoints,
      explanation: "Semakin mengganggu keluhannya, semakin besar kemungkinan pasien berhenti berobat tanpa bertanya lebih dulu.",
    });
  }

  for (const barrier of [...new Set(input.barriers)]) {
    const weight = BARRIER_WEIGHTS[barrier];
    addFactor({
      id: `barrier-${barrier}`,
      label: BARRIER_LABELS[barrier],
      points: weight.points,
      explanation: weight.explanation,
    });
  }

  const rawScore = factors.reduce((total, factor) => total + factor.points, 0);
  const score = clamp(rawScore, 0, 100);
  const level = dangerSymptoms.length > 0 ? "tinggi" : levelFromScore(score);

  let triageLevel: TriageLevel = "rutin";
  if (dangerSymptoms.length > 0 || input.disturbanceLevel === 3) {
    triageLevel = "segera";
  } else if (uniqueSymptoms.length > 0 || input.disturbanceLevel >= 2) {
    triageLevel = "perlu-tindak-lanjut";
  }

  const needsFollowUp =
    level !== "rendah" || triageLevel !== "rutin" || input.doseStatus !== "sudah";

  const recommendedAction =
    triageLevel === "segera"
      ? "Hubungi petugas pendamping atau fasilitas kesehatan sekarang juga. Jangan mengubah atau menghentikan dosis tanpa arahan tenaga kesehatan."
      : level === "tinggi"
        ? "Pendamping/petugas perlu menghubungi pasien hari ini, menggali hambatan utama, dan mencatat hasil tindak lanjutnya."
        : level === "sedang" || triageLevel === "perlu-tindak-lanjut"
          ? "Pendamping/petugas perlu menindaklanjuti laporan ini dan memastikan pasien mendapat arahan yang tepat."
          : "Lanjutkan pengobatan dan isi laporan harian berikutnya. Tetap hubungi pendamping atau petugas bila muncul keluhan atau hambatan baru.";

  const patientMessage =
    triageLevel === "segera"
      ? "Keluhan yang Anda laporkan perlu dinilai segera. Silakan hubungi pendamping, petugas, atau fasilitas kesehatan terdekat sekarang."
      : level === "tinggi"
        ? "Terima kasih sudah jujur bercerita. Ada beberapa hambatan yang perlu dibantu segera agar pengobatan Anda tidak terputus."
        : level === "sedang"
          ? "Terima kasih sudah mengisi laporan harian. Ada hal yang perlu diperhatikan bersama pendamping agar pengobatan tetap berjalan."
          : "Terima kasih sudah mengisi laporan harian. Kondisi yang Anda laporkan tampak terkendali; tetap lanjutkan pengobatan sampai tuntas.";

  return {
    score,
    level,
    triageLevel,
    factors: factors.sort((a, b) => b.points - a.points),
    dangerSymptoms,
    needsFollowUp,
    recommendedAction,
    patientMessage,
  };
}

export function summarizeCheckIn(input: CheckInInput): string {
  const dose =
    input.doseStatus === "sudah"
      ? "Dosis hari ini sudah diminum"
      : input.doseStatus === "belum"
        ? "Dosis hari ini belum diminum"
        : "Dosis hari ini terlewat";

  const symptoms =
    input.symptoms.length > 0
      ? `keluhan: ${input.symptoms.map((symptom) => SYMPTOM_LABELS[symptom]).join(", ")}`
      : "tidak ada keluhan yang dilaporkan";

  const barriers =
    input.barriers.length > 0
      ? `hambatan: ${input.barriers.map((barrier) => BARRIER_LABELS[barrier]).join(", ")}`
      : "tidak ada hambatan yang dipilih";

  return `${dose}; ${input.missedDosesLast7Days} dosis terlewat dalam 7 hari; sisa obat ${input.medicineDaysLeft} hari; kontrol ${input.daysUntilControl} hari lagi; ${symptoms}; ${barriers}.`;
}
