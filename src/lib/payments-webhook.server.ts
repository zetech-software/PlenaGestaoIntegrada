import { verifyWebhook, EventName, type PaddleEnv } from "@/lib/paddle.server";

const day = (iso?: string | null) => (iso ? iso.slice(0, 10) : null);

/** Somente um evento verificado pode alterar a assinatura ou o período pago. */
export async function handlePaymentWebhook(req: Request, env: PaddleEnv) {
  const event = await verifyWebhook(req, env);
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const tenantId = "customData" in event.data ? event.data.customData?.["tenantId"] : undefined;
  if (typeof tenantId !== "string" || !tenantId) return;
  switch (event.eventType) {
    case EventName.SubscriptionCreated:
    case EventName.SubscriptionUpdated:
    case EventName.SubscriptionCanceled: {
      const data = event.data;
      if (env !== "live") return;
      // Um novo período de faturamento não prova que ele foi pago.
      const { error } = await supabaseAdmin
        .from("tenants")
        .update({
          subscription_id: data.id,
          subscription_status:
            event.eventType === EventName.SubscriptionCanceled ? "canceled" : data.status,
          subscription_env: env,
        })
        .eq("id", tenantId);
      if (error) throw new Error("Não foi possível registrar a assinatura.");
      break;
    }
    case EventName.TransactionCompleted: {
      const data = event.data;
      const end = day(data.billingPeriod?.endsAt);
      const total = Number(data.details?.totals?.grandTotal ?? data.details?.totals?.total ?? 0);
      const { error } = await supabaseAdmin.from("tenant_payments").upsert(
        {
          tenant_id: tenantId,
          amount_cents: total,
          paid_on: day(data.billedAt ?? data.createdAt) ?? new Date().toISOString().slice(0, 10),
          method: "Cartão",
          period_start: day(data.billingPeriod?.startsAt),
          period_end: end,
          notes: env === "sandbox" ? "Cobrança automática (teste)" : "Cobrança automática",
          external_id: data.id,
        },
        { onConflict: "external_id", ignoreDuplicates: true },
      );
      if (error) throw new Error("Não foi possível registrar o pagamento.");
      if (end && env === "live") {
        // Atômico e monotônico: eventos antigos não encurtam o prazo já contratado.
        const { error: periodError } = await supabaseAdmin.rpc("extend_tenant_paid_period", {
          _tenant_id: tenantId,
          _period_end: end,
        });
        if (periodError) throw new Error("Não foi possível atualizar o período pago.");
      }
      break;
    }
    case EventName.TransactionPaymentFailed: {
      if (env !== "live") return;
      const { error } = await supabaseAdmin
        .from("tenants")
        .update({
          subscription_status: "past_due",
          subscription_env: env,
        })
        .eq("id", tenantId);
      if (error) throw new Error("Não foi possível registrar a pendência.");
      // A validade já paga permanece intacta; o banco bloqueia ao final dela.
      break;
    }
  }
}
