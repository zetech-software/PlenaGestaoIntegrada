import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PrintBrandMark } from "@/components/neuro/print-ui";
import { useAudit } from "@/hooks/use-audit";
import { useClinic } from "@/hooks/use-clinic";
import { useFinance } from "@/hooks/use-finance";
import { useStudents } from "@/hooks/use-students";
import { clinicalToday } from "@/services/clinical-date";
import { formatBRL } from "@/services/finance-service";
import { canIssueReceipt, centsInWords, receiptNumber, receiptPayer } from "@/services/receipt-service";
import { formatDate } from "@/services/student-service";

export const Route = createFileRoute("/financeiro_/recibo/$id")({
  head: () => ({
    meta: [
      { title: "Recibo de pagamento | Plena Gestão Integrada" },
      { name: "description", content: "Recibo de pagamento para imprimir ou salvar em PDF." },
      { property: "og:title", content: "Recibo de pagamento | Plena Gestão Integrada" },
      {
        property: "og:description",
        content: "Recibo de pagamento registrado no financeiro da clínica.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ReceiptPage,
});

function BackLink() {
  return (
    <Link to="/financeiro" className="back-link">
      <ArrowLeft size={14} /> Voltar para o financeiro
    </Link>
  );
}

function ReceiptPage() {
  const { id } = Route.useParams();
  const { log } = useAudit();
  const { clinic, isLoading: clinicLoading, error: clinicError, reload } = useClinic();
  const { charges, isLoading } = useFinance();
  const { students, isLoading: studentsLoading } = useStudents();
  if (isLoading || studentsLoading || clinicLoading)
    return (
      <main className="page" aria-busy="true">
        <p role="status">Carregando recibo...</p>
      </main>
    );
  if (clinicError) return <main className="page"><BackLink /><p role="alert">{clinicError.message}</p>
    <Button onClick={() => void reload()}>Tentar novamente</Button></main>;
  const charge = charges.find((c) => c.id === id);
  const student = charge ? students.find((s) => s.id === charge.studentId) : undefined;
  if (!charge || !student || !canIssueReceipt(charge))
    return (
      <main className="page">
        <BackLink />
        <p>O recibo só fica disponível para cobranças com pagamento registrado.</p>
      </main>
    );
  const { name: payer, cpf: payerCpf } = receiptPayer(student);
  const issuer = clinic.name.trim();
  const contact = [clinic.address, clinic.city, clinic.phone, clinic.email]
    .map((v) => v.trim())
    .filter(Boolean)
    .join(" · ");
  return (
    <main className="page">
      <BackLink />
      <div className="no-print mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Recibo de pagamento</h1>
        <Button
          onClick={() => {
            log("exportou", "cobranca", charge.studentId, "recibo impresso/PDF");
            window.print();
          }}
        >
          <Printer /> Imprimir ou salvar em PDF
        </Button>
      </div>
      {!issuer ? (
        <p className="demo-note no-print">
          Preencha o cadastro da clínica em{" "}
          <Link to="/configuracoes" className="underline">
            Configurações
          </Link>{" "}
          para o recibo sair com nome, CNPJ/CPF e endereço de quem recebeu.
        </p>
      ) : null}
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
    </main>
  );
}
