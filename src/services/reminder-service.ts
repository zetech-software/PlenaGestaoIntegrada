import { formatBRL } from "@/services/finance-service";

const dayMonth = (date: string) => `${date.slice(8, 10)}/${date.slice(5, 7)}`;
export interface ReminderInput {
  guardian: string;
  studentFirstName: string;
  date: string;
  start: string;
  type?: string;
}
/** Mensagem curta, sem dados clínicos: só nome, data e horário. */
export function reminderMessage(input: ReminderInput) {
  const first = input.guardian.trim().split(/\s+/)[0] ?? "";
  if (input.type === "Reunião com os pais") {
    return `Olá${first ? `, ${first}` : ""}! Confirmamos sua reunião com o profissional em ${dayMonth(input.date)} às ${input.start}? Responda SIM para confirmar. Plena Gestão Integrada.`;
  }
  return `Olá${first ? `, ${first}` : ""}! Confirmamos o atendimento de ${input.studentFirstName} em ${dayMonth(input.date)} às ${input.start}? Responda SIM para confirmar. Plena Gestão Integrada.`;
}
/** Link de WhatsApp (Brasil) ou null quando o telefone não parece válido. */
export function whatsappLink(phone: string, message: string) {
  const digits = phone.replace(/\D/g, "");
  const national = digits.startsWith("55") && digits.length > 11 ? digits.slice(2) : digits;
  if (national.length < 10 || national.length > 11) return null;
  if (/^(\d)\1+$/.test(national.slice(2))) return null; // ex.: 00000-0000
  return `https://wa.me/55${national}?text=${encodeURIComponent(message)}`;
}

const fullDate = (date: string) => `${date.slice(8, 10)}/${date.slice(5, 7)}/${date.slice(0, 4)}`;
const greeting = (guardian: string) => {
  const first = guardian.trim().split(/\s+/)[0] ?? "";
  return `Olá${first ? `, ${first}` : ""}!`;
};
const money = (cents: number) => formatBRL(cents).replace(/\u00a0/g, " ");
const signature = (clinicName: string) => (clinicName.trim() ? ` ${clinicName.trim()}.` : "");
export interface ChargeMessageInput {
  guardian: string;
  studentFirstName: string;
  description: string;
  amountCents: number;
  clinicName: string;
}
/** Lembrete de cobrança em aberto; o texto muda quando o vencimento já passou. */
export function chargeReminderMessage(
  input: ChargeMessageInput & { dueDate: string; overdue: boolean },
) {
  const what = `a cobrança "${input.description}" de ${input.studentFirstName}, no valor de ${money(input.amountCents)}`;
  const body = input.overdue
    ? `Consta em aberto ${what}, vencida em ${fullDate(input.dueDate)}. Se o pagamento já foi feito, desconsidere esta mensagem.`
    : `Lembramos que ${what}, vence em ${fullDate(input.dueDate)}. Qualquer dúvida, estamos à disposição.`;
  return `${greeting(input.guardian)} ${body}${signature(input.clinicName)}`;
}
/** Aviso de pagamento recebido, para acompanhar o envio do recibo. */
export function paymentReceivedMessage(input: ChargeMessageInput & { paidOn: string }) {
  return `${greeting(input.guardian)} Confirmamos o recebimento de ${money(input.amountCents)} referente a "${input.description}" de ${input.studentFirstName}, em ${fullDate(input.paidOn)}. Obrigado!${signature(input.clinicName)}`;
}
