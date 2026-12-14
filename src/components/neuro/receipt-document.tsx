import { PrintBrandMark } from "@/components/neuro/print-ui";
import { clinicalToday } from "@/services/clinical-date";
import type { ClinicInfo } from "@/services/clinic-cloud";
import { formatBRL } from "@/services/finance-service";
import { centsInWords, receiptNumber, receiptPayer } from "@/services/receipt-service";
import { formatDate } from "@/services/student-service";
import type { Charge } from "@/types/finance";
import type { Student } from "@/types/student";

/** Recibo de uma cobrança paga, igual na clínica e no Portal da Família. */
export function ReceiptDocument({
  charge,
  student,
  clinic,
}: {
  charge: Charge & { paidOn: string };
  student: Student;
  clinic: ClinicInfo;
}) {
  const { name: payer, cpf: payerCpf } = receiptPayer(student);
  const issuer = clinic.name.trim();
  const contact = [clinic.address, clinic.city, clinic.phone, clinic.email]
    .map((v) => v.trim())
    .filter(Boolean)
    .join(" · ");
  return (
    <article
      className="mx-auto max-w-3xl rounded-2xl border bg-card p-8 text-foreground print:max-w-none print:border-0 print:p-0"
      aria-label="Recibo"
    >
      <header className="flex flex-wrap items-start justify-between gap-4 border-b pb-5">
        <div className="flex min-w-0 items-center gap-3">
          <PrintBrandMark />
          <div className="min-w-0">
            <strong className="block text-lg">{issuer || "Clínica"}</strong>
            {clinic.document.trim() ? (
              <span className="block text-sm text-muted-foreground">
                CNPJ/CPF {clinic.document.trim()}
              </span>
            ) : null}
            {contact ? (
              <span className="block text-sm text-muted-foreground">{contact}</span>
            ) : null}
          </div>
        </div>
        <div className="text-right">
          <span className="block text-xs font-semibold tracking-widest text-muted-foreground">
            RECIBO Nº {receiptNumber(charge)}
          </span>
          <strong className="block text-2xl">{formatBRL(charge.amountCents)}</strong>
        </div>
      </header>
      <p className="mt-6 leading-relaxed">
        Recebemos de <strong>{payer}</strong>
        {payerCpf ? <>, CPF {payerCpf}</> : null}
        {payer !== student.name ? (
          <>
            , responsável por <strong>{student.name}</strong>
          </>
        ) : null}
        , a importância de <strong>{formatBRL(charge.amountCents)}</strong> (
        {centsInWords(charge.amountCents)}), referente a <strong>{charge.description}</strong>.
      </p>
      <dl className="details mt-6">
        <div>
          <dt>Data do pagamento</dt>
          <dd>{formatDate(charge.paidOn)}</dd>
        </div>
        <div>
          <dt>Forma de pagamento</dt>
          <dd>{charge.method ?? "Não informada"}</dd>
        </div>
      </dl>
      <p className="mt-8 text-sm text-muted-foreground">
        {clinic.city.trim() ? `${clinic.city.trim()}, ` : ""}
        {formatDate(clinicalToday())}.
      </p>
      <div className="mt-14 max-w-sm border-t pt-2 text-sm">
        <strong className="block">{clinic.responsible.trim() || issuer || "Assinatura"}</strong>
        {clinic.responsible.trim() && issuer ? (
          <span className="text-muted-foreground">{issuer}</span>
        ) : null}
      </div>
    </article>
  );
}
