import { supabase } from "@/integrations/supabase/client";
import { parseAnswers } from "./template-service";
import { emptyClinic, type ClinicInfo } from "./clinic-cloud";
import type { Charge } from "@/types/finance";
import type { RecordEntry } from "@/types/record";
import type { Student } from "@/types/student";

export interface PortalSession {
  id: string;
  date: string;
  start: string;
  duration: number;
  type: string;
  status: string;
  therapist: string;
}
export interface PortalGoal {
  id: string;
  description: string;
  deadline: string;
  progress: number;
}
export interface PortalPlan {
  id: string;
  kind: string;
  title: string;
  specialty: string;
  startDate: string;
  reviewDate: string;
  status: string;
  summary: string;
  goals: PortalGoal[];
}
export interface PortalStudent {
  student: Student;
  clinic: ClinicInfo;
  sessions: PortalSession[];
  charges: Charge[];
  plans: PortalPlan[];
  /** Falso quando falta o consentimento de tratamento: o relatório não é entregue. */
  reportAllowed: boolean;
  records: RecordEntry[];
}
export interface Guardian {
  userId: string;
  fullName: string;
  email: string;
  createdAt: string;
}

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);
const str = (v: unknown) => (typeof v === "string" ? v : "");
const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : 0);
const list = (v: unknown) => (Array.isArray(v) ? v.filter(isRecord) : []);

/** Lê a resposta do portal sem confiar no formato; itens malformados são descartados. */
export function portalFromJson(json: unknown): PortalStudent[] {
  return list(json).flatMap((s): PortalStudent[] => {
    const id = str(s["id"]);
    if (!id) return [];
    const clinic = isRecord(s["clinic"]) ? s["clinic"] : {};
    return [
      {
        student: {
          id,
          name: str(s["name"]),
          birthDate: str(s["birth_date"]),
          school: str(s["school"]),
          grade: str(s["grade"]),
          guardian: str(s["guardian"]),
          guardianCpf: str(s["guardian_cpf"]),
          relationship: "",
          phone: "",
          email: "",
          status: "Ativo",
          startDate: "",
          notes: "",
          tone: "green",
        },
        clinic: {
          ...emptyClinic,
          name: str(clinic["name"]),
          document: str(clinic["document"]),
          responsible: str(clinic["responsible"]),
          phone: str(clinic["phone"]),
          email: str(clinic["email"]),
          address: str(clinic["address"]),
          city: str(clinic["city"]),
        },
        sessions: list(s["sessions"]).map((x) => ({
          id: str(x["id"]),
          date: str(x["date"]),
          start: str(x["start"]),
          duration: num(x["duration"]),
          type: str(x["type"]),
          status: str(x["status"]),
          therapist: str(x["therapist"]),
        })),
        charges: list(s["charges"]).map((x) => ({
          id: str(x["id"]),
          studentId: id,
          description: str(x["description"]),
          amountCents: num(x["amount_cents"]),
          dueDate: str(x["due_date"]),
          status: str(x["status"]) === "Pago" ? "Pago" : "Em aberto",
          paidOn: str(x["paid_on"]) || null,
          method: (str(x["method"]) || null) as Charge["method"],
        })),
        plans: list(s["plans"]).map((x) => ({
          id: str(x["id"]),
          kind: str(x["kind"]),
          title: str(x["title"]),
          specialty: str(x["specialty"]),
          startDate: str(x["start_date"]),
          reviewDate: str(x["review_date"]),
          status: str(x["status"]),
          summary: str(x["summary"]),
          goals: list(x["goals"]).map((g) => ({
            id: str(g["id"]),
            description: str(g["description"]),
            deadline: str(g["deadline"]),
            progress: Math.max(0, Math.min(100, num(g["progress"]))),
          })),
        })),
        reportAllowed: s["report_allowed"] === true,
        records: list(s["records"]).map((x) => ({
          id: str(x["id"]),
          studentId: id,
          date: str(x["date"]),
          specialty: str(x["specialty"]) as RecordEntry["specialty"],
          objectives: str(x["objectives"]),
          activities: str(x["activities"]),
          observations: str(x["observations"]),
          evolution: str(x["evolution"]) as RecordEntry["evolution"],
          nextSteps: str(x["next_steps"]),
          templateAnswers: parseAnswers(x["template_answers"]),
        })),
      },
    ];
  });
}

/** Média do progresso das metas de um plano (0 quando não há metas). */
export function planProgress(plan: PortalPlan) {
  if (plan.goals.length === 0) return 0;
  return Math.round(plan.goals.reduce((sum, g) => sum + g.progress, 0) / plan.goals.length);
}

export async function loadFamilyPortal(): Promise<PortalStudent[]> {
  const { data, error } = await supabase.rpc("family_portal");
  if (error) throw new Error("Não foi possível carregar o portal. Tente novamente.");
  return portalFromJson(data);
}
/** A conta entra como responsável quando tem pelo menos um aluno vinculado ao portal. */
export async function isGuardianAccount(userId: string): Promise<boolean> {
  const { count, error } = await supabase
    .from("guardian_links")
    .select("student_id", { count: "exact", head: true })
    .eq("user_id", userId);
  return !error && (count ?? 0) > 0;
}
export async function listGuardians(studentId: string): Promise<Guardian[]> {
  const { data, error } = await supabase.rpc("student_guardians", { _student_id: studentId });
  if (error) throw new Error("Não foi possível carregar os acessos do portal.");
  return (data ?? []).map((g) => ({
    userId: g.user_id,
    fullName: g.full_name,
    email: g.email,
    createdAt: g.created_at,
  }));
}
export async function removeGuardian(studentId: string, userId: string) {
  const { data, error } = await supabase
    .from("guardian_links")
    .delete()
    .eq("student_id", studentId)
    .eq("user_id", userId)
    .select("user_id");
  if (error || (data ?? []).length === 0) throw new Error("Não foi possível remover o acesso.");
}
/** Mensagem para a clínica enviar ao responsável com os dados de entrada. */
export function portalAccessMessage(input: {
  guardian: string;
  studentName: string;
  clinicName: string;
  email: string;
  password: string;
  loginUrl: string;
}) {
  const first = input.guardian.trim().split(/\s+/)[0] || "Olá";
  return [
    `Olá, ${first}! O Portal da Família de ${input.studentName}${input.clinicName ? ` (${input.clinicName})` : ""} está pronto.`,
    "",
    `Endereço: ${input.loginUrl}`,
    `E-mail: ${input.email}`,
    `Senha: ${input.password}`,
    "",
    "No portal você acompanha os próximos atendimentos, as cobranças e recibos, o relatório e o plano com as metas.",
  ].join("\n");
}

const PUBLISHED_URL = "https://plenagestaointegrada.lovable.app";
/** Endereço que o responsável consegue abrir: nunca o de pré-visualização nem o da máquina local. */
export function portalLoginUrl(origin: string) {
  try {
    const { protocol, hostname } = new URL(origin);
    const preview =
      /^(id-preview|preview)(-[a-z0-9]+)?--/.test(hostname) || hostname.includes("lovableproject");
    return protocol === "https:" && !preview && hostname !== "localhost" ? origin : PUBLISHED_URL;
  } catch {
    return PUBLISHED_URL;
  }
}

export const MIN_PASSWORD = 8;
/** Confere a troca de senha antes de enviar. Retorna a mensagem de erro ou null. */
export function validatePasswordChange(
  current: string,
  next: string,
  confirm: string,
): string | null {
  if (!current) return "Informe a senha atual.";
  if (next.length < MIN_PASSWORD)
    return `A nova senha precisa ter pelo menos ${MIN_PASSWORD} caracteres.`;
  if (next.length > 72) return "A nova senha deve ter no máximo 72 caracteres.";
  if (next === current) return "A nova senha precisa ser diferente da atual.";
  if (next !== confirm) return "As senhas novas não são iguais.";
  return null;
}
/**
 * Troca a senha de quem está conectado. O servidor confere a senha atual junto com a troca,
 * e as outras sessões abertas da conta são encerradas.
 */
export async function changeOwnPassword(current: string, next: string) {
  const { error } = await supabase.auth.updateUser({ password: next, current_password: current });
  if (error) throw new Error(passwordChangeError(error.code));
  await supabase.auth.signOut({ scope: "others" });
}
/** Mensagem para cada recusa do servidor na troca de senha. */
export function passwordChangeError(code: string | undefined) {
  if (code === "current_password_invalid" || code === "current_password_required")
    return "Senha atual incorreta.";
  if (code === "weak_password") return "Senha muito fácil de adivinhar. Escolha outra.";
  if (code === "same_password") return "A nova senha precisa ser diferente da atual.";
  return "Não foi possível trocar a senha. Tente novamente.";
}
