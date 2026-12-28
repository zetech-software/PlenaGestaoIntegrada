import { supabase } from "@/integrations/supabase/client";
import { validateWaitlist } from "@/services/waitlist-service";
import { clinicalToday } from "@/services/clinical-date";
import { sessionToRow } from "@/services/clinical-mappers";
import type { Tables } from "@/integrations/supabase/types";
import type { WaitlistDraft, WaitlistEntry, WaitlistService, WaitStatus } from "@/types/waitlist";
import type { SessionDraft } from "@/types/session";

export function waitlistFromRow(row: Tables<"waitlist_entries">): WaitlistEntry {
  return {
    id: row.id,
    studentId: row.student_id,
    specialty: row.specialty as WaitlistEntry["specialty"],
    period: row.period as WaitlistEntry["period"],
    notes: row.notes,
    status: row.status as WaitStatus,
    createdOn: row.created_on,
  };
}
export class CloudWaitlistService implements WaitlistService {
  async list() {
    const { data, error } = await supabase.from("waitlist_entries").select("*").order("created_on");
    if (error) throw new Error("Não foi possível carregar a lista de espera.");
    return (data ?? []).map(waitlistFromRow);
  }
  async add(draft: WaitlistDraft) {
    const problem = validateWaitlist(draft, await this.list());
    if (problem) throw new Error(problem);
    const { data, error } = await supabase
      .from("waitlist_entries")
      .insert({
        student_id: draft.studentId,
        specialty: draft.specialty,
        period: draft.period,
        notes: draft.notes.trim(),
        created_on: clinicalToday(),
        status: "Aguardando",
      })
      .select("*")
      .single();
    if (error?.code === "23505")
      throw new Error("Este aluno já está na lista de espera desta especialidade.");
    if (error || !data) throw new Error("Não foi possível incluir o aluno na lista de espera.");
    return waitlistFromRow(data);
  }
  async setStatus(id: string, status: WaitStatus) {
    const { data, error } = await supabase
      .from("waitlist_entries")
      .update({ status })
      .eq("id", id)
      .select("id")
      .single();
    if (error || !data) throw new Error("Não foi possível atualizar a espera.");
  }
  async remove(id: string) {
    const { data, error } = await supabase
      .from("waitlist_entries")
      .delete()
      .eq("id", id)
      .select("id")
      .single();
    if (error || !data) throw new Error("Não foi possível remover a espera.");
  }
  async schedule(id: string, drafts: SessionDraft[]) {
    const { error } = await supabase.rpc("schedule_waitlist_entry", {
      _entry_id: id,
      _sessions: drafts.map(sessionToRow),
    });
    if (error?.code === "23P01")
      throw new Error("Este horário já está ocupado. Escolha outro horário.");
    if (error)
      throw new Error("Não foi possível agendar. A solicitação continua na lista de espera.");
  }
}
