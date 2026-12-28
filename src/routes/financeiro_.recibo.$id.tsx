import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ReceiptDocument } from "@/components/neuro/receipt-document";
import { useAudit } from "@/hooks/use-audit";
import { useClinic } from "@/hooks/use-clinic";
import { useFinance } from "@/hooks/use-finance";
import { useStudents } from "@/hooks/use-students";
import { canIssueReceipt } from "@/services/receipt-service";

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
  if (clinicError)
    return (
      <main className="page">
        <BackLink />
        <p role="alert">{clinicError.message}</p>
        <Button onClick={() => void reload()}>Tentar novamente</Button>
      </main>
    );
  const charge = charges.find((c) => c.id === id);
  const student = charge ? students.find((s) => s.id === charge.studentId) : undefined;
  if (!charge || !student || !canIssueReceipt(charge))
    return (
      <main className="page">
        <BackLink />
        <p>O recibo só fica disponível para cobranças com pagamento registrado.</p>
      </main>
    );
  const issuer = clinic.name.trim();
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
      <ReceiptDocument charge={charge} student={student} clinic={clinic} />
    </main>
  );
}
