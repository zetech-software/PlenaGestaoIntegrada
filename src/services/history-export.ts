import { formatDate } from "@/services/student-service";
import type { Anamnesis, RecordEntry } from "@/types/record";
import type { ConsentPurpose } from "@/types/consent";
import type { TemplateAnswer } from "@/types/template";
import type { Student } from "@/types/student";

export type HistoryAudience = "familia" | "escola";
/**
 * Resumo do histórico para enviar. A versão da escola leva só datas, especialidade,
 * objetivos e evolução — sem observações clínicas.
 */
export function historyMessage(
  student: Student,
  records: RecordEntry[],
  audience: HistoryAudience,
) {
  const sorted = [...records].sort((a, b) => a.date.localeCompare(b.date));
  const header =
    audience === "familia"
      ? `Olá ${student.guardian || "família"}! Segue o histórico de atendimentos de ${student.name}.`
      : `Histórico de acompanhamento de ${student.name} (${student.grade || "série não informada"}).`;
  const lines = sorted.map((r) => {
    const base = `• ${formatDate(r.date)} — ${r.specialty}: ${r.objectives} (evolução: ${r.evolution})`;
    return audience === "familia" && r.nextSteps
      ? `${base}. Próximos passos: ${r.nextSteps}`
      : base;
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

/** Consentimento que libera as respostas dos modelos em cada versão do relatório. */
export function answersConsentPurpose(audience: HistoryAudience): ConsentPurpose {
  return audience === "escola" ? "escola" : "tratamento";
}
/** O que o profissional escolheu incluir. Sem consentimento vigente, nenhuma resposta entra. */
export interface ReportAnswersInput {
  consented: boolean;
  includeAnamnesis: boolean;
  includeEvolution: boolean;
  anamnesis?: Anamnesis | undefined;
}
/** Padrão: família recebe as duas; para a escola, a anamnese só entra se o profissional marcar. */
export function defaultAnswerChoice(audience: HistoryAudience) {
  return { includeAnamnesis: audience === "familia", includeEvolution: true };
}
const filled = (answers: TemplateAnswer[] | undefined) =>
  (answers ?? []).filter((a) => a.values.some((v) => v.trim().length > 0));

export interface HistoryReportSession {
  /** Respostas do modelo de evolução, quando incluídas. */
  answers?: TemplateAnswer[];
  date: string;
  specialty: string;
  objectives: string;
  activities: string;
  evolution: RecordEntry["evolution"];
  /** Só na versão da família. */
  observations?: string;
  nextSteps: string;
}
export interface HistoryReport {
  audience: HistoryAudience;
  title: string;
  greeting: string;
  period: { from: string; to: string } | null;
  totals: { sessions: number; advanced: number; stable: number; attention: number };
  specialties: string[];
  /** Objetivos trabalhados, sem repetição, na ordem em que surgiram. */
  goals: string[];
  /** Próximos passos mais recentes (até 3) — orientações para casa ou para a sala de aula. */
  recommendations: string[];
  sessions: HistoryReportSession[];
  /** Respostas do modelo de anamnese, quando incluídas. */
  anamnesis: { specialty: string; updatedAt: string; answers: TemplateAnswer[] } | null;
}

/**
 * Monta o relatório de acompanhamento para a família ou para a escola, num período opcional.
 * A versão da escola nunca leva as observações clínicas.
 */
export function buildHistoryReport(
  student: Student,
  records: RecordEntry[],
  audience: HistoryAudience,
  range: { from?: string; to?: string } = {},
  answers?: ReportAnswersInput,
): HistoryReport {
  const allowed = answers?.consented === true;
  const withEvolution = allowed && answers.includeEvolution;
  const anamnesis =
    allowed && answers.includeAnamnesis && answers.anamnesis?.studentId === student.id
      ? answers.anamnesis
      : undefined;
  const anamnesisAnswers = filled(anamnesis?.templateAnswers);
  const inRange = records
    .filter((r) => r.studentId === student.id)
    .filter((r) => (!range.from || r.date >= range.from) && (!range.to || r.date <= range.to))
    .sort((a, b) => a.date.localeCompare(b.date));
  const count = (e: RecordEntry["evolution"]) => inRange.filter((r) => r.evolution === e).length;
  const unique = (xs: string[]) => [...new Set(xs.map((x) => x.trim()).filter(Boolean))];
  const first = inRange[0];
  const last = inRange[inRange.length - 1];
  return {
    audience,
    title:
      audience === "familia"
        ? "Relatório de acompanhamento para a família"
        : "Relatório de acompanhamento escolar",
    greeting:
      audience === "familia"
        ? `Olá, ${student.guardian || "família"}! Compartilhamos como tem sido o acompanhamento de ${student.name}.`
        : `À equipe pedagógica${student.school ? ` da ${student.school}` : ""}: segue o acompanhamento de ${student.name}${student.grade ? ` (${student.grade})` : ""}, com orientações para a rotina escolar.`,
    period: first && last ? { from: first.date, to: last.date } : null,
    totals: {
      sessions: inRange.length,
      advanced: count("Avançou"),
      stable: count("Estável"),
      attention: count("Precisa de atenção"),
    },
    specialties: unique(inRange.map((r) => r.specialty)),
    goals: unique(inRange.map((r) => r.objectives)),
    recommendations: unique([...inRange].reverse().map((r) => r.nextSteps)).slice(0, 3),
    sessions: inRange.map((r) => ({
      date: r.date,
      specialty: r.specialty,
      objectives: r.objectives,
      activities: r.activities,
      evolution: r.evolution,
      nextSteps: r.nextSteps,
      ...(audience === "familia" && r.observations ? { observations: r.observations } : {}),
      ...(withEvolution && filled(r.templateAnswers).length
        ? { answers: filled(r.templateAnswers) }
        : {}),
    })),
    anamnesis:
      anamnesis && anamnesisAnswers.length
        ? {
            specialty: anamnesis.specialty,
            updatedAt: anamnesis.updatedAt,
            answers: anamnesisAnswers,
          }
        : null,
  };
}
