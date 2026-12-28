import { beforeEach, describe, expect, it, vi } from "vitest";
const { verify, update, upsert, rpc, from, eq } = vi.hoisted(() => ({
  verify: vi.fn(),
  update: vi.fn(),
  upsert: vi.fn(),
  rpc: vi.fn(),
  from: vi.fn(),
  eq: vi.fn(),
}));
vi.mock("@/lib/paddle.server", () => ({
  verifyWebhook: verify,
  EventName: {
    SubscriptionCreated: "subscription.created",
    SubscriptionUpdated: "subscription.updated",
    SubscriptionCanceled: "subscription.canceled",
    TransactionCompleted: "transaction.completed",
    TransactionPaymentFailed: "transaction.payment_failed",
  },
}));
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: { from, rpc } }));
import { handlePaymentWebhook } from "@/lib/payments-webhook.server";

function event(eventType: string) {
  verify.mockResolvedValue({
    eventType,
    data: {
      id: "transaction-or-subscription",
      status: "active",
      customData: { tenantId: "clinic" },
      currentBillingPeriod: { endsAt: "2027-02-01T00:00:00Z" },
      billingPeriod: { startsAt: "2027-01-01T00:00:00Z", endsAt: "2027-02-01T00:00:00Z" },
      details: { totals: { grandTotal: "11900" } },
    },
  });
}
const request = () =>
  new Request("https://example.test/api/public/payments/webhook", { method: "POST" });
describe("pagamentos e período contratado", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    eq.mockResolvedValue({ error: null });
    update.mockReturnValue({ eq });
    upsert.mockResolvedValue({ error: null });
    rpc.mockResolvedValue({ error: null });
    from.mockReturnValue({ update, upsert });
  });
  it("falha de pagamento preserva a validade já paga", async () => {
    event("transaction.payment_failed");
    await handlePaymentWebhook(request(), "live");
    expect(update).toHaveBeenCalledWith({
      subscription_status: "past_due",
      subscription_env: "live",
    });
    expect(rpc).not.toHaveBeenCalled();
  });
  it.each(["subscription.created", "subscription.updated", "subscription.canceled"])(
    "%s não libera um novo período sem pagamento",
    async (kind) => {
      event(kind);
      await handlePaymentWebhook(request(), "live");
      expect(update).toHaveBeenCalledWith({
        subscription_id: "transaction-or-subscription",
        subscription_status: kind === "subscription.canceled" ? "canceled" : "active",
        subscription_env: "live",
      });
      expect(rpc).not.toHaveBeenCalled();
    },
  );
  it("pagamento real confirmado estende o prazo pela operação atômica", async () => {
    event("transaction.completed");
    await handlePaymentWebhook(request(), "live");
    expect(upsert).toHaveBeenCalledWith(
      expect.objectContaining({ external_id: "transaction-or-subscription" }),
      { onConflict: "external_id", ignoreDuplicates: true },
    );
    expect(rpc).toHaveBeenCalledWith("extend_tenant_paid_period", {
      _tenant_id: "clinic",
      _period_end: "2027-02-01",
    });
  });
  it.each(["subscription.updated", "transaction.payment_failed", "transaction.completed"])(
    "teste de %s nunca altera o acesso real",
    async (kind) => {
      event(kind);
      await handlePaymentWebhook(request(), "sandbox");
      expect(update).not.toHaveBeenCalled();
      expect(rpc).not.toHaveBeenCalled();
    },
  );
  it("assinatura inválida não chega a nenhuma gravação", async () => {
    verify.mockRejectedValue(new Error("Assinatura inválida"));
    await expect(handlePaymentWebhook(request(), "live")).rejects.toThrow("Assinatura inválida");
    expect(from).not.toHaveBeenCalled();
    expect(rpc).not.toHaveBeenCalled();
  });
  it("falha ao registrar pagamento não libera o prazo e permite nova tentativa", async () => {
    event("transaction.completed");
    upsert.mockResolvedValue({ error: { message: "failure" } });
    await expect(handlePaymentWebhook(request(), "live")).rejects.toThrow("registrar o pagamento");
    expect(rpc).not.toHaveBeenCalled();
  });
});
