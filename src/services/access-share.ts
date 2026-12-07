/** Mensagem e link de WhatsApp para enviar o acesso inicial ao responsável do cliente. */
export function whatsappDigits(phone: string): string {
  const d = phone.replace(/\D/g, "");
  if (!d) return "";
  // Número nacional (DDD + telefone) recebe o código do Brasil.
  return d.length === 10 || d.length === 11 ? `55${d}` : d;
}

export function accessMessage(input: {
  ownerName: string;
  clientName: string;
  email: string;
  password: string;
  loginUrl: string;
}): string {
  const first = input.ownerName.trim().split(/\s+/)[0] || "Olá";
  return [
    `Olá, ${first}! Seu acesso à Plena Gestão Integrada (${input.clientName}) está pronto.`,
    "",
    `Endereço: ${input.loginUrl}`,
    `E-mail: ${input.email}`,
    `Senha temporária: ${input.password}`,
    "",
    "Recomendamos trocar a senha no primeiro acesso.",
  ].join("\n");
}

export function whatsappLink(phone: string, message: string): string {
  const to = whatsappDigits(phone);
  return `https://wa.me/${to}?text=${encodeURIComponent(message)}`;
}

/**
 * Senha temporária só existe para o primeiro acesso. Depois que o responsável já entrou,
 * a troca de senha vai somente para o e-mail dele: o operador nunca define a senha de uma conta em uso.
 */
export function accessDelivery(lastSignInAt: string | null | undefined): "temporary" | "email" {
  return lastSignInAt ? "email" : "temporary";
}

/** Só aceita endereços próprios da Plena para o retorno do e-mail de troca de senha. */
export function recoveryRedirect(origin: string | null | undefined, fallback: string): string {
  try {
    const url = new URL(origin ?? "");
    const host = url.hostname;
    const ok =
      url.protocol === "https:" && (host.endsWith(".lovable.app") || host === new URL(fallback).hostname);
    return ok ? url.origin : fallback;
  } catch {
    return fallback;
  }
}
