import { formatDate } from "@/services/student-service";
import type { RecordEntry } from "@/types/record";
import type { Student } from "@/types/student";

export type HistoryAudience = "familia" | "escola";
/**
 * Resumo do histórico para enviar. A versão da escola leva só datas, especialidade,
 * objetivos e evolução — sem observações clínicas.
 */
export function historyMessage(student: Student, records: RecordEntry[], audience: HistoryAudience) {
  const sorted = [...records].sort((a, b) => a.date.localeCompare(b.date));
  const header =
    audience === "familia"
      ? `Olá ${student.guardian || "família"}! Segue o histórico de atendimentos de ${student.name}.`
      : `Histórico de acompanhamento de ${student.name} (${student.grade || "série não informada"}).`;
  const lines = sorted.map((r) => {
    const base = `• ${formatDate(r.date)} — ${r.specialty}: ${r.objectives} (evolução: ${r.evolution})`;
    return audience === "familia" && r.nextSteps ? `${base}. Próximos passos: ${r.nextSteps}` : base;
  });
  return [
    header,
    "",
    lines.length ? lines.join("\n") : "Nenhuma sessão registrada até o momento.",
    "",
    "Plena Gestão Integrada",
  ].join("\n");
}
export function mailtoLink(to: string, subject: string, body: string) {
  return `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
