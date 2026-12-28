import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Mail, MessageCircle, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useStudents } from "@/hooks/use-students";
import { useRecords } from "@/hooks/use-records";
import { useAudit } from "@/hooks/use-audit";
import { useClinic } from "@/hooks/use-clinic";
import {
  answersConsentPurpose,
  buildHistoryReport,
  defaultAnswerChoice,
  historyMessage,
  mailtoLink,
  type HistoryAudience,
} from "@/services/history-export";
import { useConsents } from "@/hooks/use-consents";
import { hasConsent } from "@/services/consent-service";
import { consentPurposes } from "@/types/consent";
import { whatsappLink } from "@/services/reminder-service";
import { BackToProfile } from "@/components/neuro/record-ui";
import { ReportDocument } from "@/components/neuro/report-document";

export const Route = createFileRoute("/alunos/$id_/relatorio")({
  validateSearch: (search: Record<string, unknown>): { para: HistoryAudience } => ({
    para: search["para"] === "escola" ? "escola" : "familia",
  }),
  head: () => ({
    meta: [
      { title: "Relatório de acompanhamento | Plena Gestão Integrada" },
      {
        name: "description",
        content: "Relatório do histórico de atendimentos para a família ou a escola.",
      },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ReportPage,
});

function ReportPage() {
  const { id } = Route.useParams();
  const { para } = Route.useSearch();
  const { students, isLoading } = useStudents();
  const { records, anamneses, isLoading: recLoading } = useRecords();
  const { consents, isLoading: consentsLoading } = useConsents();
  const [choice, setChoice] = useState({
    familia: defaultAnswerChoice("familia"),
    escola: defaultAnswerChoice("escola"),
  });
  const { log } = useAudit();
  const { clinic } = useClinic();
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [note, setNote] = useState("");
  const [signer, setSigner] = useState("");
  const student = students.find((s) => s.id === id);
  if (isLoading || recLoading || consentsLoading)
    return (
      <main className="page">
        <p role="status">Carregando relatório...</p>
      </main>
    );
  if (!student)
    return (
      <main className="page">
        <p>Aluno não encontrado.</p>
      </main>
    );

  const purpose = answersConsentPurpose(para);
  const consented = hasConsent(consents, id, purpose);
  const purposeLabel = consentPurposes.find((p) => p.id === purpose)?.label ?? purpose;
  const picked = choice[para];
  const anamnesis = anamneses.find((a) => a.studentId === id);
  const toggle = (key: "includeAnamnesis" | "includeEvolution") => (checked: boolean) =>
    setChoice({ ...choice, [para]: { ...picked, [key]: checked } });
  const report = buildHistoryReport(
    student,
    records,
    para,
    {
      ...(from ? { from } : {}),
      ...(to ? { to } : {}),
    },
    {
      consented,
      includeAnamnesis: picked.includeAnamnesis,
      includeEvolution: picked.includeEvolution,
      anamnesis,
    },
  );
  const recipientLabel = para === "familia" ? "família" : "escola";
  const message = historyMessage(
    student,
    records.filter((r) => report.sessions.some((s) => s.date === r.date && r.studentId === id)),
    para,
  );
  const whats = para === "familia" ? whatsappLink(student.phone, message) : null;

  return (
    <main className="page report-page">
      <BackToProfile id={id} />
      <section className="form-section no-print report-controls" aria-label="Opções do relatório">
        <div className="report-tabs" role="tablist" aria-label="Destinatário">
          <Link
            to="/alunos/$id/relatorio"
            params={{ id }}
            search={{ para: "familia" }}
            role="tab"
            aria-selected={para === "familia"}
            className={para === "familia" ? "active" : ""}
          >
            Para os pais
          </Link>
          <Link
            to="/alunos/$id/relatorio"
            params={{ id }}
            search={{ para: "escola" }}
            role="tab"
            aria-selected={para === "escola"}
            className={para === "escola" ? "active" : ""}
          >
            Para a escola
          </Link>
        </div>
        <div className="report-fields">
          <label>
            De
            <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
          </label>
          <label>
            Até
            <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
          </label>
          <label>
            Profissional que assina
            <Input
              value={signer}
              onChange={(e) => setSigner(e.target.value)}
              placeholder="Nome e registro profissional"
            />
          </label>
        </div>
        <label className="report-note-field">
          Mensagem do profissional (opcional)
          <Textarea
            value={note}
            maxLength={1500}
            onChange={(e) => setNote(e.target.value)}
            placeholder={
              para === "familia"
                ? "Um recado carinhoso para a família..."
                : "Orientações adicionais para a professora..."
            }
          />
        </label>
        {para === "escola" ? (
          <p className="report-hint">A versão da escola não inclui observações clínicas.</p>
        ) : null}
        <fieldset className="grid gap-2" disabled={!consented}>
          <legend className="mb-1 text-sm font-semibold">
            Respostas dos modelos da especialidade
          </legend>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              className="size-4 accent-primary"
              checked={consented && picked.includeAnamnesis}
              onChange={(e) => toggle("includeAnamnesis")(e.target.checked)}
            />
            Incluir respostas da anamnese
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              className="size-4 accent-primary"
              checked={consented && picked.includeEvolution}
              onChange={(e) => toggle("includeEvolution")(e.target.checked)}
            />
            Incluir respostas da evolução de cada sessão
          </label>
          {!consented ? (
            <p className="report-hint" role="note">
              As respostas não entram neste relatório: falta o consentimento vigente do responsável
              para “{purposeLabel}”. Registre-o no perfil do aluno.
            </p>
          ) : picked.includeAnamnesis && !report.anamnesis ? (
            <p className="report-hint">Este aluno ainda não tem respostas de anamnese salvas.</p>
          ) : para === "escola" && picked.includeAnamnesis ? (
            <p className="report-hint">
              A anamnese pode trazer informações de saúde e da família. Confira o que será enviado à
              escola.
            </p>
          ) : null}
        </fieldset>
        <div className="heading-actions">
          <Button
            onClick={() => {
              log("exportou", "prontuario", id, `relatório para ${recipientLabel} impresso/PDF`);
              window.print();
            }}
          >
            <Printer /> Baixar relatório em PDF
          </Button>
          <Button variant="outline" asChild>
            <a
              href={mailtoLink(
                para === "familia" ? student.email : "",
                `${report.title} — ${student.name}`,
                message,
              )}
              onClick={() =>
                log(
                  "exportou",
                  "prontuario",
                  id,
                  `relatório enviado à ${recipientLabel} por e-mail`,
                )
              }
            >
              <Mail /> Enviar resumo por e-mail
            </a>
          </Button>
          {whats ? (
            <Button variant="outline" asChild>
              <a
                href={whats}
                target="_blank"
                rel="noreferrer"
                onClick={() =>
                  log("exportou", "prontuario", id, "relatório enviado à família por WhatsApp")
                }
              >
                <MessageCircle /> WhatsApp dos pais
              </a>
            </Button>
          ) : null}
        </div>
        <p className="report-hint">
          Para enviar o PDF, baixe o arquivo e anexe-o ao e-mail ou à conversa.
        </p>
      </section>

      <ReportDocument
        report={report}
        student={student}
        clinicName={clinic.name}
        note={note}
        signer={signer}
      />
    </main>
  );
}
