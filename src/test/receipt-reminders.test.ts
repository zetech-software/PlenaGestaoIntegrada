import { describe, expect, it } from "vitest";
import { canIssueReceipt, centsInWords, receiptNumber } from "@/services/receipt-service";
import { chargeReminderMessage, paymentReceivedMessage } from "@/services/reminder-service";
import type { Charge } from "@/types/finance";

const paid: Charge = {
  id: "00000000-0000-4000-8000-7000000000aa",
  studentId: "s1",
  description: "Mensalidade de dezembro",
  amountCents: 35000,
  dueDate: "2026-12-10",
  status: "Pago",
  paidOn: "2026-12-09",
  method: "PIX",
};
const base = {
  guardian: "Ana Paula Souza",
  studentFirstName: "Lucas",
  description: "Mensalidade de dezembro",
  amountCents: 35000,
  clinicName: "Clínica Piloto",
};

describe("recibo", () => {
  it("escreve o valor por extenso", () => {
    expect(centsInWords(12345)).toBe("cento e vinte e três reais e quarenta e cinco centavos");
    expect(centsInWords(100)).toBe("um real");
    expect(centsInWords(1)).toBe("um centavo");
    expect(centsInWords(35000)).toBe("trezentos e cinquenta reais");
    expect(centsInWords(120000)).toBe("mil e duzentos reais");
    expect(centsInWords(100500)).toBe("mil e cinco reais");
    expect(centsInWords(123456)).toBe(
      "mil duzentos e trinta e quatro reais e cinquenta e seis centavos",
    );
    expect(centsInWords(2100000)).toBe("vinte e um mil reais");
    expect(centsInWords(10000000)).toBe("cem mil reais");
    expect(centsInWords(0)).toBe("");
    expect(centsInWords(10.5)).toBe("");
  });
  it("só emite recibo de cobrança paga", () => {
    expect(canIssueReceipt(paid)).toBe(true);
    expect(canIssueReceipt({ ...paid, status: "Em aberto", paidOn: null, method: null })).toBe(
      false,
    );
    expect(canIssueReceipt({ ...paid, status: "Cancelado", paidOn: null, method: null })).toBe(
      false,
    );
  });
  it("numera o recibo pelo ano do pagamento e pela cobrança", () => {
    expect(receiptNumber(paid)).toBe("2026-000000AA");
    expect(receiptNumber({ id: "ab12cd34-ef56-4000-8000-0000ab12cd34", paidOn: "2027-01-02" })).toBe(
      "2027-AB12CD34",
    );
  });
});

describe("mensagens de cobrança por WhatsApp", () => {
  it("lembra a cobrança no prazo com valor e vencimento", () => {
    expect(chargeReminderMessage({ ...base, dueDate: "2026-12-20", overdue: false })).toBe(
      'Olá, Ana! Lembramos que a cobrança "Mensalidade de dezembro" de Lucas, no valor de R$ 350,00, vence em 20/12/2026. Qualquer dúvida, estamos à disposição. Clínica Piloto.',
    );
  });
  it("avisa do atraso e pede para desconsiderar se já pagou", () => {
    const text = chargeReminderMessage({ ...base, dueDate: "2026-12-10", overdue: true });
    expect(text).toContain("vencida em 10/12/2026");
    expect(text).toContain("Se o pagamento já foi feito, desconsidere esta mensagem.");
  });
  it("confirma o recebimento e não assina quando a clínica não tem nome cadastrado", () => {
    expect(paymentReceivedMessage({ ...base, clinicName: "", paidOn: "2026-12-09" })).toBe(
      'Olá, Ana! Confirmamos o recebimento de R$ 350,00 referente a "Mensalidade de dezembro" de Lucas, em 09/12/2026. Obrigado!',
    );
  });
});
