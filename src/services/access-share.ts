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
 * o operador não define a senha nem dispara e-mail: o próprio responsável pede a troca na tela de entrada.
 */
export function accessDelivery(lastSignInAt: string | null | undefined): "temporary" | "self" {
  return lastSignInAt ? "self" : "temporary";
}

/** Orientação que o operador envia a quem já usa a conta: sem senha e sem link de troca. */
export function recoveryGuidance(input: { ownerName: string; loginUrl: string }): string {
  const first = input.ownerName.trim().split(/\s+/)[0] || "Olá";
  return [
    `Olá, ${first}! Para criar uma nova senha na Plena Gestão Integrada:`,
    "",
    `1. Abra ${input.loginUrl}`,
    '2. Toque em "Esqueci minha senha" e informe o seu e-mail.',
    "3. Abra o link que chegar no seu e-mail e escolha a nova senha.",
    "",
    "A senha atual continua valendo até você concluir a troca.",
  ].join("\n");
}
