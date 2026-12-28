import { beforeEach, describe, expect, it, vi } from "vitest";
const { rpc, from } = vi.hoisted(() => ({ rpc: vi.fn(), from: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { rpc, from } }));
import { CloudPlanService, planFromRow } from "@/services/plan-cloud";
import { CloudFinanceService, chargeFromRow } from "@/services/finance-cloud";
import type { PlanDraft } from "@/types/plan";

/** Encadeia os filtros e devolve o resultado no fim, como o cliente do banco. */
function chain(result: unknown) {
  const calls: unknown[][] = [];
  const builder: Record<string, unknown> = {};
  for (const name of ["select", "update", "insert", "eq", "order"])
    builder[name] = (...args: unknown[]) => (calls.push([name, ...args]), builder);
  builder["single"] = () => Promise.resolve(result);
  builder["maybeSingle"] = () => Promise.resolve(result);
  return { builder, calls };
}
const planRow = {
  id: "plan",
  student_id: "student",
  kind: "PTI",
  title: "Leitura",
  specialty: "Fonoaudiologia",
  start_date: "2026-12-01",
  review_date: "2027-03-01",
  status: "Ativo",
  summary: "",
  tenant_id: "clinic",
  created_at: "",
  updated_at: "",
  plan_goals: [
    {
      id: "g2",
      plan_id: "plan",
      description: "Segunda meta",
      strategy: "",
      deadline: "2027-02-01",
      progress: 30,
      position: 1,
      created_at: "",
      updated_at: "",
    },
    {
      id: "g1",
      plan_id: "plan",
      description: "Primeira meta",
      strategy: "",
      deadline: "2027-01-10",
      progress: 80,
      position: 0,
      created_at: "",
      updated_at: "",
    },
  ],
};
const draft: PlanDraft = {
  studentId: "student",
  kind: "PTI",
  title: " Leitura ",
  specialty: "Fonoaudiologia",
  startDate: "2026-12-01",
  reviewDate: "2027-03-01",
  status: "Ativo",
  summary: "",
  goals: [
    { description: "Primeira meta do plano", strategy: "", deadline: "2027-01-10" },
    { description: "Segunda meta do plano", strategy: "Jogos", deadline: "2027-02-01" },
  ],
};
describe("planos de intervenção persistentes", () => {
  beforeEach(() => vi.clearAllMocks());
  it("grava o plano e todas as metas em uma única requisição", async () => {
    rpc.mockResolvedValue({ data: "plan", error: null });
    from.mockReturnValue(chain({ data: planRow, error: null }).builder);
    const saved = await new CloudPlanService().create(draft);
    expect(rpc).toHaveBeenCalledTimes(1);
    expect(rpc).toHaveBeenCalledWith("create_intervention_plan", {
      _plan: expect.objectContaining({ student_id: "student", title: "Leitura", status: "Ativo" }),
      _goals: [
        { description: "Primeira meta do plano", strategy: "", deadline: "2027-01-10" },
        { description: "Segunda meta do plano", strategy: "Jogos", deadline: "2027-02-01" },
      ],
    });
    expect(saved.goals.map((g) => g.id)).toEqual(["g1", "g2"]);
  });
  it("não envia nada ao banco quando o plano é inválido", async () => {
    await expect(new CloudPlanService().create({ ...draft, goals: [] })).rejects.toThrow("meta");
    expect(rpc).not.toHaveBeenCalled();
  });
  it("lê as metas na ordem gravada, com o progresso salvo", () => {
    expect(planFromRow(planRow).goals.map((g) => g.progress)).toEqual([80, 30]);
  });
  it("limita o progresso gravado entre 0 e 100", async () => {
    const { builder, calls } = chain({ data: { id: "g1" }, error: null });
    from.mockReturnValue(builder);
    await new CloudPlanService().setGoalProgress("plan", "g1", 250);
    expect(calls[0]).toEqual(["update", { progress: 100 }]);
  });
});
describe("financeiro dos pacientes persistente", () => {
  beforeEach(() => vi.clearAllMocks());
  it("só baixa cobrança em aberto e grava forma e data do pagamento", async () => {
    const { builder, calls } = chain({ data: { id: "c1" }, error: null });
    from.mockReturnValue(builder);
    await new CloudFinanceService().markPaid("c1", "PIX");
    expect(calls[0]?.[1]).toMatchObject({ status: "Pago", method: "PIX" });
    expect((calls[0]?.[1] as { paid_on: string }).paid_on).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(calls).toContainEqual(["eq", "status", "Em aberto"]);
  });
  it("recusa baixa ou cancelamento de cobrança já paga ou cancelada", async () => {
    from.mockReturnValue(chain({ data: null, error: null }).builder);
    await expect(new CloudFinanceService().markPaid("c1", "PIX")).rejects.toThrow(
      "Só cobranças em aberto",
    );
    await expect(new CloudFinanceService().cancel("c1")).rejects.toThrow("Só cobranças em aberto");
  });
  it("não lança cobrança sem valor", async () => {
    await expect(
      new CloudFinanceService().create({
        studentId: "s",
        description: "Mensalidade",
        amountCents: 0,
        dueDate: "2026-12-20",
      }),
    ).rejects.toThrow("valor");
    expect(from).not.toHaveBeenCalled();
  });
  it("lê valor em centavos, vencimento e situação", () => {
    expect(
      chargeFromRow({
        id: "c1",
        student_id: "s",
        description: "Mensalidade",
        amount_cents: 48000,
        due_date: "2026-12-10",
        status: "Em aberto",
        paid_on: null,
        method: null,
        tenant_id: "t",
        created_at: "",
        updated_at: "",
      }),
    ).toEqual({
      id: "c1",
      studentId: "s",
      description: "Mensalidade",
      amountCents: 48000,
      dueDate: "2026-12-10",
      status: "Em aberto",
      paidOn: null,
      method: null,
    });
  });
});
