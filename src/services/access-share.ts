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
