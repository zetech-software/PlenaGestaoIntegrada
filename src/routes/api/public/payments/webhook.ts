import { createFileRoute } from "@tanstack/react-router";
import type { PaddleEnv } from "@/lib/paddle.server";
import { handlePaymentWebhook } from "@/lib/payments-webhook.server";

export const Route = createFileRoute("/api/public/payments/webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const env = (
          new URL(request.url).searchParams.get("env") === "live" ? "live" : "sandbox"
        ) as PaddleEnv;
        try {
          await handlePaymentWebhook(request, env);
          return Response.json({ received: true });
        } catch (e) {
          console.error("Webhook error:", e);
          return new Response("Webhook error", { status: 400 });
        }
      },
    },
  },
});
