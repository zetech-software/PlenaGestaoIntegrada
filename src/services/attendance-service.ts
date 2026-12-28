import { supabase } from "@/integrations/supabase/client";
import type { SessionStatus } from "@/types/session";

export async function checkInSession(id: string, status: SessionStatus, note = "") {
  const { error } = await supabase.rpc("check_in_session", {
    _session_id: id,
    _status: status,
    _note: note.trim(),
  });
  if (error) throw new Error("Não foi possível registrar a presença. Nenhuma alteração foi salva.");
}
export async function attendanceForStudent(studentId: string) {
  const { data, error } = await supabase
    .from("session_attendance_events")
    .select("*")
    .eq("student_id", studentId)
    .order("recorded_at", { ascending: false });
  if (error) throw new Error("Não foi possível carregar as ocorrências de presença.");
  return data ?? [];
}
export function attendanceLabel(status: string) {
  return status === "Realizado"
    ? "Presença confirmada"
    : status === "Faltou"
      ? "Falta registrada"
      : `Correção para ${status.toLowerCase()}`;
}
