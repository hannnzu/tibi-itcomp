export type DoseStatus = "sudah" | "belum" | "terlewat";

export type BarrierId =
  | "lupa"
  | "efek-samping"
  | "stigma"
  | "transport-biaya"
  | "merasa-sembuh"
  | "dukungan-lemah";

export type SymptomId =
  | "mual"
  | "nyeri-sendi"
  | "gatal-ringan"
  | "lelah"
  | "urine-kemerahan"
  | "muntah-berulang"
  | "mata-kulit-kuning"
  | "sesak-berat"
  | "batuk-darah"
  | "penglihatan-berubah"
  | "ruam-berat"
  | "pingsan";

export interface CheckInInput {
  doseStatus: DoseStatus;
  missedDosesLast7Days: number;
  medicineDaysLeft: number;
  daysUntilControl: number;
  symptoms: SymptomId[];
  /** 0 = tidak mengganggu, 3 = sangat mengganggu aktivitas. */
  disturbanceLevel: 0 | 1 | 2 | 3;
  barriers: BarrierId[];
}

export type RiskLevel = "rendah" | "sedang" | "tinggi";
export type TriageLevel = "rutin" | "perlu-tindak-lanjut" | "segera";

export interface RiskFactor {
  id: string;
  label: string;
  points: number;
  explanation: string;
}

export interface RiskResult {
  score: number;
  level: RiskLevel;
  triageLevel: TriageLevel;
  factors: RiskFactor[];
  dangerSymptoms: SymptomId[];
  needsFollowUp: boolean;
  recommendedAction: string;
  patientMessage: string;
}

export type TaskStatus = "baru" | "ditindaklanjuti" | "selesai";

export interface TaskEvent {
  id: string;
  eventType: "dibuat" | "catatan" | "selesai" | "dibuka-kembali";
  note: string;
  actorLabel: string;
  createdAtLabel: string;
}

export interface FollowUpTask {
  id: string;
  patientCode: string;
  patientLabel: string;
  treatmentLabel: string;
  createdAt: number;
  createdAtLabel: string;
  summary: string;
  checkIn: CheckInInput;
  risk: RiskResult;
  status: TaskStatus;
  followUpNote: string;
  completedAtLabel?: string;
  isDemoPatient?: boolean;
  history?: TaskEvent[];
}
