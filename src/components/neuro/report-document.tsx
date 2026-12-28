import { EvolutionBadge } from "@/components/neuro/record-ui";
import { PrintHeader, PrintFooter } from "@/components/neuro/print-ui";
import { TemplateAnswersList } from "@/components/neuro/template-fields";
import type { HistoryReport } from "@/services/history-export";
import { formatDate } from "@/services/student-service";
import type { Student } from "@/types/student";

/** Relatório de acompanhamento, igual na clínica e no Portal da Família. */
export function ReportDocument({
  report,
  student,
  clinicName,
  note = "",
  signer = "",
}: {
  report: HistoryReport;
  student: Student;
  clinicName: string;
  note?: string;
  signer?: string;
}) {
  return (
    <article className="report-doc" aria-label="Pré-visualização do relatório">
      <PrintHeader title={report.title} detail={student.name} />
      <header className="report-doc-head">
        <span className="eyebrow">{clinicName || "Plena Gestão Integrada"}</span>
        <h1>{report.title}</h1>
        <p>{report.greeting}</p>
      </header>
      <dl className="report-ident">
        <div>
          <dt>Nome</dt>
          <dd>{student.name}</dd>
        </div>
        <div>
          <dt>Nascimento</dt>
          <dd>{student.birthDate ? formatDate(student.birthDate) : "—"}</dd>
        </div>
        <div>
          <dt>Escola / série</dt>
          <dd>{[student.school, student.grade].filter(Boolean).join(" · ") || "—"}</dd>
        </div>
        <div>
          <dt>Responsável</dt>
          <dd>{student.guardian || "—"}</dd>
        </div>
        <div>
          <dt>Período</dt>
          <dd>
            {report.period
              ? `${formatDate(report.period.from)} a ${formatDate(report.period.to)}`
              : "—"}
          </dd>
        </div>
        <div>
          <dt>Áreas</dt>
          <dd>{report.specialties.join(", ") || "—"}</dd>
        </div>
      </dl>

      <section className="report-block">
        <h2>Resumo do período</h2>
        <div className="report-totals">
          <div>
            <strong>{report.totals.sessions}</strong>
            <span>sessões</span>
          </div>
          <div>
            <strong>{report.totals.advanced}</strong>
            <span>com avanço</span>
          </div>
          <div>
            <strong>{report.totals.stable}</strong>
            <span>estáveis</span>
          </div>
          <div>
            <strong>{report.totals.attention}</strong>
            <span>pedem atenção</span>
          </div>
        </div>
      </section>

      {report.anamnesis ? (
        <section className="report-block">
          <h2>Anamnese · {report.anamnesis.specialty}</h2>
          <dl className="details">
            <TemplateAnswersList answers={report.anamnesis.answers} />
          </dl>
        </section>
      ) : null}

      {report.goals.length ? (
        <section className="report-block">
          <h2>Objetivos trabalhados</h2>
          <ul>
            {report.goals.map((g) => (
              <li key={g}>{g}</li>
            ))}
          </ul>
        </section>
      ) : null}

      {report.recommendations.length ? (
        <section className="report-block report-highlight">
          <h2>
            {report.audience === "familia"
              ? "Como apoiar em casa"
              : "Sugestões para a sala de aula"}
          </h2>
          <ul>
            {report.recommendations.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="report-block">
        <h2>Registro das sessões</h2>
        {report.sessions.length === 0 ? (
          <p>Nenhuma sessão registrada no período.</p>
        ) : (
          <ol className="report-sessions">
            {report.sessions.map((s, i) => (
              <li key={`${s.date}-${i}`}>
                <div className="report-session-head">
                  <strong>{formatDate(s.date)}</strong>
                  <span>{s.specialty}</span>
                  <EvolutionBadge value={s.evolution} />
                </div>
                <p>
                  <b>Objetivo:</b> {s.objectives || "—"}
                </p>
                {s.activities ? (
                  <p>
                    <b>Atividades:</b> {s.activities}
                  </p>
                ) : null}
                {s.observations ? (
                  <p>
                    <b>Observações:</b> {s.observations}
                  </p>
                ) : null}
                {s.nextSteps ? (
                  <p>
                    <b>Próximos passos:</b> {s.nextSteps}
                  </p>
                ) : null}
                {(s.answers ?? []).map((a) => (
                  <p key={a.fieldId}>
                    <b>{a.label}:</b> {a.values.join(", ")}
                  </p>
                ))}
              </li>
            ))}
          </ol>
        )}
      </section>

      {note.trim() ? (
        <section className="report-block">
          <h2>Mensagem do profissional</h2>
          <p className="whitespace-pre-line">{note}</p>
        </section>
      ) : null}

      <div className="report-sign">
        <div>
          <span />
          {signer || "Profissional responsável"}
        </div>
        <div>
          <span />
          {clinicName || "Plena Gestão Integrada"}
        </div>
      </div>
      <p className="report-disclaimer">
        Este relatório descreve o acompanhamento realizado e não constitui laudo ou diagnóstico.
        {report.audience === "escola"
          ? " Informações clínicas detalhadas são compartilhadas apenas com a família."
          : ""}
      </p>
      <PrintFooter />
    </article>
  );
}
