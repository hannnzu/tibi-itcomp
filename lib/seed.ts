import { assessRisk, summarizeCheckIn } from "./risk";
import type { CheckInInput, FollowUpTask, TaskStatus } from "./types";

interface SeedDefinition {
  id: string;
  patientCode: string;
  patientLabel: string;
  treatmentLabel: string;
  createdAt: number;
  createdAtLabel: string;
  status: TaskStatus;
  followUpNote: string;
  completedAtLabel?: string;
  checkIn: CheckInInput;
}

const seedDefinitions: SeedDefinition[] = [
  {
    id: "seed-pasien-a",
    patientCode: "A-014",
    patientLabel: "Pasien A (data contoh)",
    treatmentLabel: "Bulan ke-3 pengobatan",
    createdAt: 1,
    createdAtLabel: "Hari ini, 06.50",
    status: "baru",
    followUpNote: "",
    checkIn: {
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
    id: "seed-pasien-b",
    patientCode: "B-027",
    patientLabel: "Pasien B (data contoh)",
    treatmentLabel: "Bulan ke-2 pengobatan",
    createdAt: 2,
    createdAtLabel: "Hari ini, 07.15",
    status: "baru",
    followUpNote: "",
    checkIn: {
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
    id: "seed-pasien-c",
    patientCode: "C-009",
    patientLabel: "Pasien C (data contoh)",
    treatmentLabel: "Bulan ke-5 pengobatan",
    createdAt: 3,
    createdAtLabel: "Hari ini, 07.40",
    status: "ditindaklanjuti",
    followUpNote:
      "Sudah dihubungi. Pasien terkendala ongkos; pendamping sedang mengoordinasikan jadwal pengambilan obat dan kunjungan kontrol.",
    checkIn: {
      doseStatus: "sudah",
      missedDosesLast7Days: 2,
      medicineDaysLeft: 1,
      daysUntilControl: 3,
      symptoms: [],
      disturbanceLevel: 0,
      barriers: ["transport-biaya"],
    },
  },
  {
    id: "seed-pasien-d",
    patientCode: "D-031",
    patientLabel: "Pasien D (data contoh)",
    treatmentLabel: "Bulan ke-1 pengobatan",
    createdAt: 4,
    createdAtLabel: "Kemarin, 19.20",
    status: "baru",
    followUpNote: "",
    checkIn: {
      doseStatus: "sudah",
      missedDosesLast7Days: 0,
      medicineDaysLeft: 12,
      daysUntilControl: 10,
      symptoms: ["mata-kulit-kuning"],
      disturbanceLevel: 2,
      barriers: ["efek-samping"],
    },
  },
  {
    id: "seed-pasien-e",
    patientCode: "E-018",
    patientLabel: "Pasien E (data contoh)",
    treatmentLabel: "Bulan ke-4 pengobatan",
    createdAt: 5,
    createdAtLabel: "Kemarin, 16.05",
    status: "selesai",
    followUpNote:
      "Pendamping sudah mengingatkan jadwal, keluarga sepakat bergantian mengawasi dosis pagi, dan pasien mengonfirmasi dosis berikutnya.",
    completedAtLabel: "Kemarin, 17.10",
    checkIn: {
      doseStatus: "belum",
      missedDosesLast7Days: 1,
      medicineDaysLeft: 9,
      daysUntilControl: 7,
      symptoms: [],
      disturbanceLevel: 0,
      barriers: ["lupa"],
    },
  },
];

export function createSeedTasks(): FollowUpTask[] {
  return seedDefinitions.map((seed) => ({
    id: seed.id,
    patientCode: seed.patientCode,
    patientLabel: seed.patientLabel,
    treatmentLabel: seed.treatmentLabel,
    createdAt: seed.createdAt,
    createdAtLabel: seed.createdAtLabel,
    summary: summarizeCheckIn(seed.checkIn),
    checkIn: seed.checkIn,
    risk: assessRisk(seed.checkIn),
    status: seed.status,
    followUpNote: seed.followUpNote,
    completedAtLabel: seed.completedAtLabel,
  }));
}
