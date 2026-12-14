import type { Json, Tables, TablesInsert, TablesUpdate } from "@/integrations/supabase/types";
import { parseAnswers } from "./template-service";
import { cpfDigits } from "./cpf";
import type { Student, StudentPatch, StudentDraft } from "@/types/student";
import type { Session, SessionDraft, ScheduleBlock } from "@/types/session";
import type { Anamnesis, AnamnesisDraft, RecordEntry, RecordDraft } from "@/types/record";

export function studentFromRow(r: Tables<"students">, photo?: string): Student {
  return {
    id: r.id,
    name: r.name,
    birthDate: r.birth_date,
    school: r.school,
    grade: r.grade,
    guardian: r.guardian,
    relationship: r.relationship,
    guardianCpf: r.guardian_cpf,
    phone: r.phone,
    email: r.email,
    status: r.status as Student["status"],
    startDate: r.start_date,
    notes: r.notes,
    tone: r.tone as Student["tone"],
    photo,
    emergencyName: r.emergency_name,
    emergencyPhone: r.emergency_phone,
    allergies: r.allergies,
    foodIntolerances: r.food_intolerances,
    seizureHistory: r.seizure_history,
    healthNotes: r.health_notes,
    packageHours: r.package_hours ?? undefined,
  };
}
export function studentPatchToRow(p: StudentPatch): TablesUpdate<"students"> {
  const row: TablesUpdate<"students"> = {};
  if ("name" in p) row.name = p.name;
  if ("birthDate" in p) row.birth_date = p.birthDate;
  if ("school" in p) row.school = p.school;
  if ("grade" in p) row.grade = p.grade;
  if ("guardian" in p) row.guardian = p.guardian;
  if ("relationship" in p) row.relationship = p.relationship;
  if ("guardianCpf" in p) row.guardian_cpf = cpfDigits(p.guardianCpf ?? "");
  if ("phone" in p) row.phone = p.phone;
  if ("email" in p) row.email = p.email;
  if ("status" in p) row.status = p.status;
  if ("notes" in p) row.notes = p.notes;
  if ("emergencyName" in p) row.emergency_name = p.emergencyName ?? "";
  if ("emergencyPhone" in p) row.emergency_phone = p.emergencyPhone ?? "";
  if ("allergies" in p) row.allergies = p.allergies ?? "";
  if ("foodIntolerances" in p) row.food_intolerances = p.foodIntolerances ?? "";
  if ("seizureHistory" in p) row.seizure_history = p.seizureHistory ?? "";
  if ("healthNotes" in p) row.health_notes = p.healthNotes ?? "";
  if ("packageHours" in p) row.package_hours = p.packageHours ?? null;
  return row;
}
export function studentDraftToRow(d: StudentDraft): TablesInsert<"students"> {
  return { ...studentPatchToRow(d), name: d.name, birth_date: d.birthDate };
}
export function sessionFromRow(r: Tables<"sessions">): Session {
  return {
    id: r.id,
    studentId: r.student_id,
    therapistId: r.therapist_id,
    ...(r.second_therapist_id ? { secondTherapistId: r.second_therapist_id } : {}),
    date: r.date,
    start: r.start.slice(0, 5),
    duration: r.duration,
    type: r.type,
    status: r.status as Session["status"],
  };
}
export function sessionToRow(d: SessionDraft): TablesInsert<"sessions"> {
  return {
    student_id: d.studentId,
    therapist_id: d.therapistId,
    second_therapist_id: d.secondTherapistId ?? null,
    date: d.date,
    start: d.start,
    duration: d.duration,
    type: d.type,
  };
}
export function blockFromRow(r: Tables<"schedule_blocks">): ScheduleBlock {
  return {
    id: r.id,
    therapistId: r.therapist_id,
    startDate: r.start_date,
    endDate: r.end_date,
    reason: r.reason,
  };
}
export function anamnesisFromRow(r: Tables<"anamneses">): Anamnesis {
  return {
    studentId: r.student_id,
    specialty: r.specialty as Anamnesis["specialty"],
    mainComplaint: r.main_complaint,
    referral: r.referral,
    gestation: r.gestation,
    development: r.development,
    health: r.health,
    family: r.family,
    school: r.school,
    expectations: r.expectations,
    updatedAt: r.updated_at.slice(0, 10),
    templateAnswers: parseAnswers(r.template_answers),
  };
}
export function anamnesisToRow(d: AnamnesisDraft): TablesInsert<"anamneses"> {
  return {
    student_id: d.studentId,
    specialty: d.specialty,
    main_complaint: d.mainComplaint,
    referral: d.referral,
    gestation: d.gestation,
    development: d.development,
    health: d.health,
    family: d.family,
    school: d.school,
    expectations: d.expectations,
    template_answers: (d.templateAnswers ?? []) as unknown as NonNullable<Json>,
  };
}
export function recordFromRow(r: Tables<"record_entries">): RecordEntry {
  return {
    id: r.id,
    studentId: r.student_id,
    date: r.date,
    specialty: r.specialty as RecordEntry["specialty"],
    objectives: r.objectives,
    activities: r.activities,
    observations: r.observations,
    evolution: r.evolution as RecordEntry["evolution"],
    nextSteps: r.next_steps,
    templateAnswers: parseAnswers(r.template_answers),
    familyObservations: r.family_observations,
  };
}
export function recordToRow(d: RecordDraft): TablesInsert<"record_entries"> {
  return {
    student_id: d.studentId,
    date: d.date,
    specialty: d.specialty,
    objectives: d.objectives,
    activities: d.activities,
    observations: d.observations,
    evolution: d.evolution,
    next_steps: d.nextSteps,
    template_answers: (d.templateAnswers ?? []) as unknown as NonNullable<Json>,
  };
}
