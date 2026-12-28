const clientToken = import.meta.env["VITE_PAYMENTS_CLIENT_TOKEN"] as string | undefined;
interface PaddleClient {
  Environment: { set(environment: "sandbox" | "production"): void };
  Initialize(options: { token: string }): void;
  Checkout: {
    open(options: {
      items: { priceId: string; quantity: number }[];
      customer: { email: string } | undefined;
      customData: { tenantId: string; userId: string };
      settings: {
        displayMode: "overlay";
        successUrl: string;
        allowLogout: boolean;
        variant: "one-page";
      };
    }): void;
  };
}
declare global {
  interface Window {
    Paddle: PaddleClient;
  }
}
export function getPaddleEnvironment(): "sandbox" | "live" {
  return clientToken?.startsWith("test_") ? "sandbox" : "live";
}
let ready: Promise<void> | null = null;
export function initializePaddle() {
  if (ready) return ready;
  if (!clientToken) throw new Error("Cobrança não configurada.");
  ready = new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://cdn.paddle.com/paddle/v2/paddle.js";
    script.onload = () => {
      window.Paddle.Environment.set(
        getPaddleEnvironment() === "sandbox" ? "sandbox" : "production",
      );
      window.Paddle.Initialize({ token: clientToken });
      resolve();
    };
    script.onerror = () => {
      ready = null;
      reject(new Error("Não foi possível carregar a cobrança."));
    };
    document.head.appendChild(script);
  });
  return ready;
}
