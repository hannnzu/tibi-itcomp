import { getSupabaseClient } from "@/lib/supabase/client";
import type {
  BarrierId,
  DoseStatus,
  FollowUpTask,
  RiskFactor,
  RiskLevel,
  SymptomId,
  TaskEvent,
  TaskStatus,
  TriageLevel,
} from "@/lib/types";

/**
 * Lapisan data untuk antrean tindak lanjut. Database Supabase adalah
 * sumber data utama: pasien, check-in, tugas, dan riwayat event dibaca
 * dan ditulis di sana saat masuk dengan akun demo.
 *
 * - Supabase belum terkonfigurasi, belum masuk, atau query gagal: fungsi
 *   mengembalikan null/false dan komponen memakai data lokal cadangan
 *   dengan penanda yang jujur di UI.
 * - Catatan dan perubahan status juga menulis baris followup_events agar
 *   riwayat closed-loop permanen.
 *
 * Skor risiko tetap dihitung lib/risk.ts. Berkas ini hanya menyimpan hasil.
 */

interface PatientRow {
  id: string;
  patient_code: string;
  patient_label: string;
  treatment_label: string;
  is_demo: boolean;
}

interface CheckinRow {
  id: string;
  patient_id: string;
  dose_status: DoseStatus;
  missed_doses_last_7_days: number;
  medicine_days_left: number;
  days_until_control: number;
  symptoms: SymptomId[];
  disturbance_level: 0 | 1 | 2 | 3;
  barriers: BarrierId[];
  risk_score: number;
  risk_level: RiskLevel;
  triage_level: TriageLevel;
  risk_factors: RiskFactor[];
  danger_symptoms: SymptomId[];
  needs_follow_up: boolean;
  recommended_action: string;
  patient_message: string;
  summary: string;
  created_at: string;
}

interface FollowUpTaskRow {
  id: string;
  patient_id: string;
  checkin_id: string | null;
  status: TaskStatus;
  followup_note: string;
  completed_at: string | null;
  created_at: string;
  patients: PatientRow | null;
  checkins: CheckinRow | null;
}

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function formatLabel(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function rowToTask(row: FollowUpTaskRow): FollowUpTask | null {
  if (!row.patients || !row.checkins) return null;
  const checkin = row.checkins;
  return {
    id: row.id,
    patientCode: row.patients.patient_code,
    patientLabel: row.patients.patient_label,
    treatmentLabel: row.patients.treatment_label,
    createdAt: new Date(row.created_at).getTime(),
    createdAtLabel: formatLabel(row.created_at),
    summary: checkin.summary,
    checkIn: {
      doseStatus: checkin.dose_status,
      missedDosesLast7Days: checkin.missed_doses_last_7_days,
      medicineDaysLeft: checkin.medicine_days_left,
      daysUntilControl: checkin.days_until_control,
      symptoms: checkin.symptoms,
      disturbanceLevel: checkin.disturbance_level,
      barriers: checkin.barriers,
    },
    risk: {
      score: checkin.risk_score,
      level: checkin.risk_level,
      triageLevel: checkin.triage_level,
      factors: checkin.risk_factors,
      dangerSymptoms: checkin.danger_symptoms,
      needsFollowUp: checkin.needs_follow_up,
      recommendedAction: checkin.recommended_action,
      patientMessage: checkin.patient_message,
    },
    status: row.status,
    followUpNote: row.followup_note,
    completedAtLabel: row.completed_at
      ? formatLabel(row.completed_at)
      : undefined,
    isDemoPatient: row.patients.is_demo,
  };
}

/** True bila Supabase terkonfigurasi dan ada pengguna yang sudah masuk. */
export async function hasSupabaseSession(): Promise<boolean> {
  const supabase = getSupabaseClient();
  if (!supabase) return false;
  const { data } = await supabase.auth.getSession();
  return Boolean(data.session);
}

/**
 * Baca antrean dari Supabase. Mengembalikan null bila tidak terkonfigurasi,
 * belum masuk, atau query gagal; pemanggil memakai data lokal.
 */
export async function loadRemoteTasks(): Promise<FollowUpTask[] | null> {
  const supabase = getSupabaseClient();
  if (!supabase) return null;

  const { data: sessionData } = await supabase.auth.getSession();
  if (!sessionData.session) return null;

  const { data, error } = await supabase
    .from("followup_tasks")
    .select(
      "id, patient_id, checkin_id, status, followup_note, completed_at, created_at, patients (id, patient_code, patient_label, treatment_label, is_demo), checkins (*)",
    )
    .order("created_at", { ascending: false })
    .limit(100);

  if (error || !data) return null;

  const tasks = (data as unknown as FollowUpTaskRow[])
    .map(rowToTask)
    .filter((task): task is FollowUpTask => task !== null);

  // Riwayat closed-loop dari followup_events. Bila tabel belum dibuat
  // (schema.sql belum dijalankan ulang), antrean tetap tampil tanpa riwayat.
  const { data: eventData } = await supabase
    .from("followup_events")
    .select("id, task_id, event_type, note, created_at, profiles (display_name, role)")
    .order("created_at", { ascending: true })
    .limit(500);
  if (eventData) {
    const byTask = new Map<string, TaskEvent[]>();
    for (const row of eventData as unknown as Array<{
      id: string;
      task_id: string;
      event_type: TaskEvent["eventType"];
      note: string;
      created_at: string;
      profiles: { display_name: string; role: string } | null;
    }>) {
      const list = byTask.get(row.task_id) ?? [];
      list.push({
        id: row.id,
        eventType: row.event_type,
        note: row.note,
        actorLabel: row.profiles
          ? `${row.profiles.display_name} (${row.profiles.role})`
          : "Tibi (contoh lomba)",
        createdAtLabel: formatLabel(row.created_at),
      });
      byTask.set(row.task_id, list);
    }
    for (const task of tasks) task.history = byTask.get(task.id) ?? [];
  }
  return tasks;
}

/**
 * Tulis satu check-in demo beserta tugas tindak lanjutnya.
 * Pasien tujuan dicari dari patient_code (baris DEMO-01 dibuat schema.sql,
 * atau baris pasien milik pengguna yang sedang masuk).
 * Mengembalikan true hanya bila kedua insert berhasil.
 */
export async function saveCheckInRemote(
  task: FollowUpTask,
): Promise<boolean> {
  const supabase = getSupabaseClient();
  if (!supabase) return false;

  const { data: sessionData } = await supabase.auth.getSession();
  if (!sessionData.session) return false;

  const { data: patient, error: patientError } = await supabase
    .from("patients")
    .select("id")
    .eq("patient_code", task.patientCode)
    .maybeSingle<{ id: string }>();
  if (patientError || !patient) return false;

  const { data: checkin, error: checkinError } = await supabase
    .from("checkins")
    .insert({
      patient_id: patient.id,
      dose_status: task.checkIn.doseStatus,
      missed_doses_last_7_days: task.checkIn.missedDosesLast7Days,
      medicine_days_left: task.checkIn.medicineDaysLeft,
      days_until_control: task.checkIn.daysUntilControl,
      symptoms: task.checkIn.symptoms,
      disturbance_level: task.checkIn.disturbanceLevel,
      barriers: task.checkIn.barriers,
      risk_score: task.risk.score,
      risk_level: task.risk.level,
      triage_level: task.risk.triageLevel,
      risk_factors: task.risk.factors,
      danger_symptoms: task.risk.dangerSymptoms,
      needs_follow_up: task.risk.needsFollowUp,
      recommended_action: task.risk.recommendedAction,
      patient_message: task.risk.patientMessage,
      summary: task.summary,
    })
    .select("id")
    .single<{ id: string }>();
  if (checkinError || !checkin) return false;

  const { data: createdTask, error: taskError } = await supabase
    .from("followup_tasks")
    .insert({
      patient_id: patient.id,
      checkin_id: checkin.id,
      status: task.status,
      followup_note: task.followUpNote,
      completed_at:
        task.status === "selesai" ? new Date().toISOString() : null,
    })
    .select("id")
    .single<{ id: string }>();
  if (taskError || !createdTask) return false;
  await insertEventRemote(
    createdTask.id,
    "dibuat",
    "Tugas dibuat dari laporan harian pasien.",
  );
  return true;
}

/**
 * Perbarui status dan catatan tugas yang berasal dari database (id UUID).
 * Tugas seed lokal dilewati diam-diam.
 */
async function insertEventRemote(
  taskId: string,
  eventType: TaskEvent["eventType"],
  note: string,
): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) return;
  const { data: sessionData } = await supabase.auth.getSession();
  const userId = sessionData.session?.user.id;
  if (!userId) return;
  // Kegagalan menulis riwayat tidak menggagalkan tindakan utama.
  await supabase.from("followup_events").insert({
    task_id: taskId,
    actor_id: userId,
    event_type: eventType,
    note,
  });
}

export async function updateTaskRemote(
  task: FollowUpTask,
  eventType: TaskEvent["eventType"] = "catatan",
): Promise<boolean> {
  if (!UUID_PATTERN.test(task.id)) return false;
  const supabase = getSupabaseClient();
  if (!supabase) return false;

  const { data: sessionData } = await supabase.auth.getSession();
  if (!sessionData.session) return false;

  const { error } = await supabase
    .from("followup_tasks")
    .update({
      status: task.status,
      followup_note: task.followUpNote,
      completed_at:
        task.status === "selesai" ? new Date().toISOString() : null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", task.id);
  if (error) return false;
  await insertEventRemote(task.id, eventType, task.followUpNote);
  return true;
}
