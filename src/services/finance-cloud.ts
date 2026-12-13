import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { clinicalToday } from "@/services/clinical-date";
import { validateCharge } from "@/services/finance-service";
import type { Charge, ChargeDraft, FinanceService, PaymentMethod } from "@/types/finance";

export function chargeFromRow(row: Tables<"charges">): Charge {
  return {
    id: row.id,
    studentId: row.student_id,
    description: row.description,
    amountCents: row.amount_cents,
    dueDate: row.due_date,
    status: row.status as Charge["status"],
    paidOn: row.paid_on,
    method: row.method as PaymentMethod | null,
  };
}
/**
 * Cobranças gravadas no Cloud. Não processa pagamentos: registra cobranças e baixas feitas por fora.
 * O banco só deixa alterar cobrança em aberto, então pagamento registrado não é desfeito.
 */
export class CloudFinanceService implements FinanceService {
  async list() {
    const { data, error } = await supabase.from("charges").select("*").order("due_date");
    if (error) throw new Error("Não foi possível carregar as cobranças.");
    return (data ?? []).map(chargeFromRow);
  }
  async create(draft: ChargeDraft) {
    const problem = validateCharge(draft);
    if (problem) throw new Error(problem);
    const { data, error } = await supabase
      .from("charges")
      .insert({
        student_id: draft.studentId,
        description: draft.description.trim(),
        amount_cents: draft.amountCents,
        due_date: draft.dueDate,
      })
      .select("*")
      .single();
    if (error || !data) throw new Error("Não foi possível lançar a cobrança.");
    return chargeFromRow(data);
  }
  async markPaid(id: string, method: PaymentMethod) {
    const { data, error } = await supabase
      .from("charges")
      .update({ status: "Pago", paid_on: clinicalToday(), method })
      .eq("id", id)
      .eq("status", "Em aberto")
      .select("id")
      .maybeSingle();
    if (error) throw new Error("Não foi possível registrar o pagamento.");
    if (!data) throw new Error("Só cobranças em aberto podem ser baixadas.");
  }
  async cancel(id: string) {
    const { data, error } = await supabase
      .from("charges")
      .update({ status: "Cancelado" })
      .eq("id", id)
      .eq("status", "Em aberto")
      .select("id")
      .maybeSingle();
    if (error) throw new Error("Não foi possível cancelar a cobrança.");
    if (!data) throw new Error("Só cobranças em aberto podem ser canceladas.");
  }
}
