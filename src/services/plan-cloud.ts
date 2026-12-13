import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { clampProgress, validatePlan } from "@/services/plan-service";
import type { InterventionPlan, PlanDraft, PlanService, PlanStatus } from "@/types/plan";

type PlanRow = Tables<"intervention_plans"> & { plan_goals: Tables<"plan_goals">[] };

export function planFromRow(row: PlanRow): InterventionPlan {
  return {
    id: row.id,
    studentId: row.student_id,
    kind: row.kind as InterventionPlan["kind"],
    title: row.title,
    specialty: row.specialty as InterventionPlan["specialty"],
    startDate: row.start_date,
    reviewDate: row.review_date,
    status: row.status as PlanStatus,
    summary: row.summary,
    goals: [...row.plan_goals]
      .sort((a, b) => a.position - b.position)
      .map((g) => ({
        id: g.id,
        description: g.description,
        strategy: g.strategy,
        deadline: g.deadline,
        progress: g.progress,
      })),
  };
}
const columns = "*, plan_goals(*)";
/** Planos e metas gravados no Cloud; as regras de acesso por clínica e aluno ficam no banco. */
export class CloudPlanService implements PlanService {
  async list() {
    const { data, error } = await supabase
      .from("intervention_plans")
      .select(columns)
      .order("created_at", { ascending: false });
    if (error) throw new Error("Não foi possível carregar os planos de intervenção.");
    return (data ?? []).map(planFromRow);
  }
  /** Plano e metas vão em uma única gravação: se uma meta for recusada, nada fica salvo. */
  async create(draft: PlanDraft) {
    const problem = validatePlan(draft);
    if (problem) throw new Error(problem);
    const { data: id, error } = await supabase.rpc("create_intervention_plan", {
      _plan: {
        student_id: draft.studentId,
        kind: draft.kind,
        title: draft.title.trim(),
        specialty: draft.specialty,
        start_date: draft.startDate,
        review_date: draft.reviewDate,
        status: draft.status,
        summary: draft.summary.trim(),
      },
      _goals: draft.goals.map((g) => ({
        description: g.description.trim(),
        strategy: g.strategy.trim(),
        deadline: g.deadline,
      })),
    });
    if (error || !id) throw new Error("Não foi possível salvar o plano.");
    const saved = await supabase.from("intervention_plans").select(columns).eq("id", id).single();
    if (saved.error || !saved.data) throw new Error("O plano foi salvo, mas não pôde ser relido.");
    return planFromRow(saved.data);
  }
  async setStatus(id: string, status: PlanStatus) {
    const { data, error } = await supabase
      .from("intervention_plans")
      .update({ status })
      .eq("id", id)
      .select("id")
      .maybeSingle();
    if (error || !data) throw new Error("Não foi possível atualizar a situação do plano.");
  }
  async setGoalProgress(planId: string, goalId: string, progress: number) {
    const { data, error } = await supabase
      .from("plan_goals")
      .update({ progress: clampProgress(progress) })
      .eq("id", goalId)
      .eq("plan_id", planId)
      .select("id")
      .maybeSingle();
    if (error || !data) throw new Error("Não foi possível salvar o progresso da meta.");
  }
}
