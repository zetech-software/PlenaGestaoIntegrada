import { formatCpf, validateGuardianCpf } from "./cpf";
import type { Charge } from "@/types/finance";

const units = [
  "",
  "um",
  "dois",
  "três",
  "quatro",
  "cinco",
  "seis",
  "sete",
  "oito",
  "nove",
  "dez",
  "onze",
  "doze",
  "treze",
  "quatorze",
  "quinze",
  "dezesseis",
  "dezessete",
  "dezoito",
  "dezenove",
];
const tens = [
  "",
  "",
  "vinte",
  "trinta",
  "quarenta",
  "cinquenta",
  "sessenta",
  "setenta",
  "oitenta",
  "noventa",
];
const hundreds = [
  "",
  "cento",
  "duzentos",
  "trezentos",
  "quatrocentos",
  "quinhentos",
  "seiscentos",
  "setecentos",
  "oitocentos",
  "novecentos",
];
function below1000(n: number): string {
  if (n === 100) return "cem";
  const parts: string[] = [];
  const h = Math.floor(n / 100);
  const rest = n % 100;
  if (h) parts.push(hundreds[h] ?? "");
  if (rest > 0 && rest < 20) parts.push(units[rest] ?? "");
  else if (rest >= 20) {
    const u = rest % 10;
    parts.push(`${tens[Math.floor(rest / 10)] ?? ""}${u ? ` e ${units[u] ?? ""}` : ""}`);
  }
  return parts.join(" e ");
}
function integerInWords(n: number): string {
  const thousands = Math.floor(n / 1000);
  const rest = n % 1000;
  if (!thousands) return below1000(rest);
  const head = thousands === 1 ? "mil" : `${below1000(thousands)} mil`;
  if (!rest) return head;
  // "mil e duzentos", "mil e cinco", mas "mil duzentos e trinta".
  const joiner = rest < 100 || rest % 100 === 0 ? " e " : " ";
  return `${head}${joiner}${below1000(rest)}`;
}
/** Valor por extenso para o recibo. Aceita de R$ 0,01 a R$ 999.999,99; fora disso retorna "". */
export function centsInWords(cents: number): string {
  if (!Number.isInteger(cents) || cents <= 0 || cents > 99_999_999) return "";
  const reais = Math.floor(cents / 100);
  const rest = cents % 100;
  const parts: string[] = [];
  if (reais) parts.push(reais === 1 ? "um real" : `${integerInWords(reais)} reais`);
  if (rest) parts.push(rest === 1 ? "um centavo" : `${below1000(rest)} centavos`);
  return parts.join(" e ");
}
/** Recibo só existe para cobrança paga, com data e forma de pagamento registradas. */
export function canIssueReceipt(charge: Charge): charge is Charge & { paidOn: string } {
  return charge.status === "Pago" && charge.paidOn !== null;
}
/** Número estável do recibo: ano do pagamento e final do identificador da cobrança. */
export function receiptNumber(charge: Pick<Charge, "id" | "paidOn">) {
  const year = (charge.paidOn ?? "").slice(0, 4);
  const code = charge.id.replace(/-/g, "").slice(-8).toUpperCase();
  return year ? `${year}-${code}` : code;
}

/** Quem pagou: o responsável (ou o próprio aluno) e o CPF formatado, quando informado e válido. */
export function receiptPayer(student: {
  name: string;
  guardian: string;
  guardianCpf?: string | undefined;
}) {
  const name = student.guardian.trim() || student.name;
  const cpf = student.guardianCpf ?? "";
  return { name, cpf: cpf && validateGuardianCpf(cpf) === null ? formatCpf(cpf) : null };
}
