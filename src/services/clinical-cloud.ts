import { supabase } from "@/integrations/supabase/client";
import type { StudentService, StudentDraft, StudentPatch } from "@/types/student";
import type {
  SessionService,
  SessionDraft,
  SessionStatus,
  ScheduleBlockDraft,
} from "@/types/session";
import type { RecordService, AnamnesisDraft, RecordDraft } from "@/types/record";
import {
  studentFromRow,
  studentDraftToRow,
  studentPatchToRow,
  sessionFromRow,
  sessionToRow,
  blockFromRow,
  anamnesisFromRow,
  anamnesisToRow,
  recordFromRow,
  recordToRow,
} from "./clinical-mappers";
import { signedFile, uploadPhoto } from "./clinical-files";
import { checkInSession } from "./attendance-service";
import { validateAnamnesis, validateRecord } from "./record-service";
import { validateBlock } from "./session-service";
import type { Tables } from "@/integrations/supabase/types";

async function resolveStudent(r: Tables<"students">) {
  return studentFromRow(
    r,
    r.photo_path ? await signedFile("student-photos", r.photo_path) : undefined,
  );
}
function calendarError(error: { code?: string; message: string }) {
  if (error.code === "23P01")
    return new Error(
      "Já existe um atendimento neste horário para o aluno ou um dos profissionais.",
    );
  return new Error(error.message);
}
export class CloudStudentService implements StudentService {
  async list() {
    const { data, error } = await supabase
      .from("students")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw error;
    return Promise.all((data ?? []).map(resolveStudent));
  }
  async get(id: string) {
    const { data, error } = await supabase.from("students").select("*").eq("id", id).maybeSingle();
    if (error) throw error;
    return data ? resolveStudent(data) : undefined;
  }
  async create(d: StudentDraft) {
    const { data, error } = await supabase
      .from("students")
      .insert(studentDraftToRow(d))
      .select("*")
      .single();
    if (error) throw error;
    return d.photo ? this.update(data.id, { photo: d.photo }) : resolveStudent(data);
  }
  async update(id: string, p: StudentPatch) {
    const row = studentPatchToRow(p);
    let uploaded: string | undefined;
    const previous =
      "photo" in p
        ? await supabase.from("students").select("photo_path").eq("id", id).single()
        : null;
    if (previous?.error) throw previous.error;
    if ("photo" in p) {
      uploaded = p.photo ? await uploadPhoto(id, p.photo) : undefined;
      row.photo_path = uploaded ?? null;
    }
    const { data, error } = await supabase
      .from("students")
      .update(row)
      .eq("id", id)
      .select("*")
      .single();
    if (error) {
      if (uploaded) await supabase.storage.from("student-photos").remove([uploaded]);
      throw error;
    }
    if (previous?.data.photo_path)
      await supabase.storage.from("student-photos").remove([previous.data.photo_path]);
    return resolveStudent(data);
  }
}
export class CloudSessionService implements SessionService {
  async list() {
    const { data, error } = await supabase.from("sessions").select("*").order("date");
    if (error) throw error;
    return (data ?? []).map(sessionFromRow);
  }
  async create(d: SessionDraft) {
    const { data, error } = await supabase
      .from("sessions")
      .insert(sessionToRow(d))
      .select("*")
      .single();
    if (error) throw calendarError(error);
    return sessionFromRow(data);
  }
  async createMany(ds: SessionDraft[]) {
    const { data, error } = await supabase.rpc("create_session_series", {
      _sessions: ds.map((d) => ({ ...sessionToRow(d) })),
    });
    if (error) throw calendarError(error);
    return (data ?? []).map(sessionFromRow);
  }
  async setStatus(id: string, status: SessionStatus) {
    await checkInSession(id, status);
  }
  async listBlocks() {
    const { data, error } = await supabase.from("schedule_blocks").select("*").order("start_date");
    if (error) throw error;
    return (data ?? []).map(blockFromRow);
  }
  async addBlock(d: ScheduleBlockDraft) {
    const problem = validateBlock(d);
    if (problem) throw new Error(problem);
    const { data, error } = await supabase
      .from("schedule_blocks")
      .insert({
        therapist_id: d.therapistId,
        start_date: d.startDate,
        end_date: d.endDate,
        reason: d.reason.trim(),
      })
      .select("*")
      .single();
    if (error) throw error;
    return blockFromRow(data);
  }
  async removeBlock(id: string) {
    const { error } = await supabase
      .from("schedule_blocks")
      .delete()
      .eq("id", id)
      .select("id")
      .single();
    if (error) throw error;
  }
}
export class CloudRecordService implements RecordService {
  async listAnamneses() {
    const { data, error } = await supabase.from("anamneses").select("*");
    if (error) throw error;
    return (data ?? []).map(anamnesisFromRow);
  }
  async listRecords() {
    const { data, error } = await supabase
      .from("record_entries")
      .select("*")
      .order("date", { ascending: false });
    if (error) throw error;
    return (data ?? []).map(recordFromRow);
  }
  async saveAnamnesis(d: AnamnesisDraft) {
    const problem = validateAnamnesis(d);
    if (problem) throw new Error(problem);
    const { data, error } = await supabase
      .from("anamneses")
      .upsert(anamnesisToRow(d), { onConflict: "student_id" })
      .select("*")
      .single();
    if (error) throw error;
    return anamnesisFromRow(data);
  }
  async addRecord(d: RecordDraft) {
    const problem = validateRecord(d);
    if (problem) throw new Error(problem);
    const { data, error } = await supabase
      .from("record_entries")
      .insert(recordToRow(d))
      .select("*")
      .single();
    if (error) throw error;
    return recordFromRow(data);
  }
  async setFamilyObservations(id: string, approved: boolean) {
    const { error } = await supabase
      .from("record_entries")
      .update({ family_observations: approved })
      .eq("id", id)
      .select("id")
      .single();
    if (error)
      throw new Error(
        error.code === "42501"
          ? "Somente a administração da clínica libera observações para a família."
          : "Não foi possível salvar a liberação. Tente novamente.",
      );
  }
}
