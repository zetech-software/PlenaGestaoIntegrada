import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  CalendarDays,
  FileText,
  KeyRound,
  LogOut,
  Printer,
  Receipt,
  Target,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { PlenaMark } from "@/components/neuro/plena-logo";
import { ReceiptDocument } from "@/components/neuro/receipt-document";
import { ReportDocument } from "@/components/neuro/report-document";
import { useAuth } from "@/hooks/use-auth";
import { displayStatus, formatBRL } from "@/services/finance-service";
import {
  changeOwnPassword,
  loadFamilyPortal,
  planProgress,
  validatePasswordChange,
  type PortalStudent,
} from "@/services/family-portal";
import { buildHistoryReport } from "@/services/history-export";
import { canIssueReceipt } from "@/services/receipt-service";
import { formatDate } from "@/services/student-service";

type View = { kind: "inicio" } | { kind: "recibo"; chargeId: string } | { kind: "relatorio" };

const weekday = (date: string) =>
  new Date(`${date}T12:00:00Z`).toLocaleDateString("pt-BR", { weekday: "long", timeZone: "UTC" });

/** Tela única do responsável: só os dados dos alunos vinculados a ele, entregues por uma consulta própria. */
export function FamilyPortal() {
  const { session, signOut } = useAuth();
  const userId = session?.user.id ?? "";
  const portal = useQuery({
    queryKey: ["family-portal", userId],
    queryFn: loadFamilyPortal,
    enabled: userId !== "",
  });
  const [selected, setSelected] = useState<string | null>(null);
  const [view, setView] = useState<View>({ kind: "inicio" });
  const items = portal.data ?? [];
  const current = items.find((i) => i.student.id === selected) ?? items[0];

  return (
    <div className="min-h-screen bg-background">
      <header className="no-print border-b bg-card">
        <div className="mx-auto grid max-w-4xl grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3">
          <div className="flex min-w-0 items-center gap-3">
            <PlenaMark size={36} />
            <div className="min-w-0">
              <strong className="block truncate">Portal da Família</strong>
              <span className="block truncate text-sm text-muted-foreground">
                {current?.clinic.name || "Plena Gestão Integrada"}
              </span>
            </div>
          </div>
          <div className="flex flex-wrap justify-end gap-2">
            <PasswordButton />
            <Button variant="outline" size="sm" onClick={() => void signOut()}>
              <LogOut /> Sair
            </Button>
          </div>
        </div>
      </header>
      <main className="mx-auto grid max-w-4xl gap-5 px-4 py-6">
        {portal.isPending ? (
          <p role="status">Carregando o portal...</p>
        ) : portal.error ? (
          <div className="detail-section">
            <p role="alert">{portal.error.message}</p>
            <Button className="mt-3" onClick={() => void portal.refetch()}>
              Tentar novamente
            </Button>
          </div>
        ) : !current ? (
          <div className="detail-section">
            <h1 className="text-xl font-bold">Nada para mostrar no momento</h1>
            <p className="mt-2 text-muted-foreground">
              Seu acesso não está vinculado a nenhum aluno ativo. Fale com a clínica para conferir.
            </p>
          </div>
        ) : view.kind === "recibo" ? (
          <ReceiptView
            item={current}
            chargeId={view.chargeId}
            onBack={() => setView({ kind: "inicio" })}
          />
        ) : view.kind === "relatorio" ? (
          <ReportView item={current} onBack={() => setView({ kind: "inicio" })} />
        ) : (
          <>
            {items.length > 1 ? (
              <div className="flex flex-wrap gap-2" role="tablist" aria-label="Aluno">
                {items.map((i) => (
                  <button
                    key={i.student.id}
                    type="button"
                    role="tab"
                    aria-selected={i.student.id === current.student.id}
                    onClick={() => {
                      setSelected(i.student.id);
                      setView({ kind: "inicio" });
                    }}
                    className={`rounded-full border px-4 py-1.5 text-sm font-medium ${
                      i.student.id === current.student.id
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-input bg-card hover:bg-muted"
                    }`}
                  >
                    {i.student.name}
                  </button>
                ))}
              </div>
            ) : null}
            <Home item={current} onView={setView} />
          </>
        )}
      </main>
    </div>
  );
}

function Home({ item, onView }: { item: PortalStudent; onView: (v: View) => void }) {
  const open = item.charges.filter((c) => c.status === "Em aberto");
  return (
    <>
      <div>
        <h1 className="text-2xl font-bold">{item.student.name}</h1>
        <p className="text-muted-foreground">
          {[item.student.school, item.student.grade].filter(Boolean).join(" · ") ||
            "Acompanhamento"}
        </p>
      </div>

      <section className="detail-section" aria-labelledby="fp-sessions">
        <h2 id="fp-sessions">
          <CalendarDays /> Próximos atendimentos
        </h2>
        {item.sessions.length === 0 ? (
          <p className="profile-note">Nenhum atendimento agendado.</p>
        ) : (
          <ul className="grid gap-2">
            {item.sessions.map((s) => (
              <li
                key={s.id}
                className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-xl border bg-card px-3 py-2"
              >
                <div className="min-w-0">
                  <strong className="block">
                    {formatDate(s.date)} · {s.start}
                    <span className="font-normal text-muted-foreground"> · {weekday(s.date)}</span>
                  </strong>
                  <span className="block text-sm text-muted-foreground">
                    {[s.type, `${s.duration} min`, s.therapist].filter(Boolean).join(" · ")}
                  </span>
                </div>
                <span className={`status ${s.status === "Confirmado" ? "" : "info"}`}>
                  {s.status === "Confirmado" ? "Confirmado" : "Agendado"}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="detail-section" aria-labelledby="fp-charges">
        <h2 id="fp-charges">
          <Wallet /> Cobranças e recibos
        </h2>
        {open.length ? (
          <p className="profile-note">
            Em aberto: <strong>{formatBRL(open.reduce((sum, c) => sum + c.amountCents, 0))}</strong>
          </p>
        ) : null}
        {item.charges.length === 0 ? (
          <p className="profile-note">Nenhuma cobrança registrada.</p>
        ) : (
          <ul className="grid gap-2">
            {item.charges.map((c) => {
              const status = displayStatus(c);
              return (
                <li
                  key={c.id}
                  className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-xl border bg-card px-3 py-2"
                >
                  <div className="min-w-0">
                    <strong className="block">{c.description}</strong>
                    <span className="block text-sm text-muted-foreground">
                      {formatBRL(c.amountCents)} ·{" "}
                      {c.paidOn
                        ? `pago em ${formatDate(c.paidOn)}`
                        : `vence em ${formatDate(c.dueDate)}`}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center justify-end gap-2">
                    <span
                      className={`status ${status === "Pago" ? "" : status === "Atrasado" ? "warm" : "info"}`}
                    >
                      {status}
                    </span>
                    {canIssueReceipt(c) ? (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => onView({ kind: "recibo", chargeId: c.id })}
                      >
                        <Receipt /> Recibo
                      </Button>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="detail-section" aria-labelledby="fp-plans">
        <h2 id="fp-plans">
          <Target /> Plano e metas
        </h2>
        {item.plans.length === 0 ? (
          <p className="profile-note">Nenhum plano compartilhado até o momento.</p>
        ) : (
          <div className="grid gap-4">
            {item.plans.map((p) => (
              <article key={p.id} className="rounded-xl border bg-card p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <strong>{p.title}</strong>
                  <span className={`status ${p.status === "Ativo" ? "" : "muted"}`}>
                    {p.status}
                  </span>
                </div>
                <p className="text-sm text-muted-foreground">
                  {[
                    p.kind,
                    p.specialty,
                    p.reviewDate ? `revisão em ${formatDate(p.reviewDate)}` : "",
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                  {p.goals.length ? ` · ${planProgress(p)}% no geral` : ""}
                </p>
                {p.summary ? <p className="mt-2 text-sm">{p.summary}</p> : null}
                <ul className="mt-3 grid gap-3">
                  {p.goals.map((g) => (
                    <li key={g.id}>
                      <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 text-sm">
                        <span>{g.description}</span>
                        <strong>{g.progress}%</strong>
                      </div>
                      <div
                        className="mt-1 h-2 overflow-hidden rounded-full bg-muted"
                        role="progressbar"
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={g.progress}
                        aria-label={g.description}
                      >
                        <div
                          className="h-full rounded-full bg-primary"
                          style={{ width: `${g.progress}%` }}
                        />
                      </div>
                      {g.deadline ? (
                        <span className="text-xs text-muted-foreground">
                          Prazo: {formatDate(g.deadline)}
                        </span>
                      ) : null}
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="detail-section" aria-labelledby="fp-report">
        <h2 id="fp-report">
          <FileText /> Relatório de acompanhamento
        </h2>
        {!item.reportAllowed ? (
          <p className="profile-note">
            O relatório fica disponível depois que a clínica registrar o consentimento do
            responsável para o tratamento de dados.
          </p>
        ) : item.records.length === 0 ? (
          <p className="profile-note">Ainda não há sessões registradas.</p>
        ) : (
          <>
            <p className="profile-note">
              {item.records.length === 1
                ? "1 sessão registrada"
                : `${item.records.length} sessões registradas`}{" "}
              até agora.
            </p>
            <Button className="mt-3" onClick={() => onView({ kind: "relatorio" })}>
              <FileText /> Ver relatório
            </Button>
          </>
        )}
      </section>
    </>
  );
}

function Toolbar({ onBack, label }: { onBack: () => void; label: string }) {
  return (
    <div className="no-print flex flex-wrap items-center justify-between gap-3">
      <Button variant="ghost" onClick={onBack}>
        <ArrowLeft /> Voltar
      </Button>
      <Button onClick={() => window.print()}>
        <Printer /> {label}
      </Button>
    </div>
  );
}

function ReceiptView({
  item,
  chargeId,
  onBack,
}: {
  item: PortalStudent;
  chargeId: string;
  onBack: () => void;
}) {
  const charge = item.charges.find((c) => c.id === chargeId);
  if (!charge || !canIssueReceipt(charge))
    return (
      <div className="detail-section">
        <p>O recibo só fica disponível para cobranças pagas.</p>
        <Button className="mt-3" variant="outline" onClick={onBack}>
          Voltar
        </Button>
      </div>
    );
  return (
    <>
      <Toolbar onBack={onBack} label="Imprimir ou salvar em PDF" />
      <ReceiptDocument charge={charge} student={item.student} clinic={item.clinic} />
    </>
  );
}

function ReportView({ item, onBack }: { item: PortalStudent; onBack: () => void }) {
  // As respostas dos modelos só chegam ao portal com o consentimento de tratamento vigente.
  const report = buildHistoryReport(
    item.student,
    item.records,
    "familia",
    {},
    {
      consented: item.reportAllowed,
      includeAnamnesis: false,
      includeEvolution: true,
    },
  );
  return (
    <>
      <Toolbar onBack={onBack} label="Baixar relatório em PDF" />
      <ReportDocument report={report} student={item.student} clinicName={item.clinic.name} />
    </>
  );
}

/** O responsável troca a própria senha; a senha atual é exigida de novo. */
function PasswordButton() {
  const [open, setOpen] = useState(false);
  const empty = { current: "", next: "", confirm: "" };
  const [form, setForm] = useState(empty);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const field = (k: keyof typeof empty) => ({
    value: form[k],
    onChange: (e: { target: { value: string } }) => {
      setForm({ ...form, [k]: e.target.value });
      setError("");
    },
  });
  return (
    <>
      <Button
        variant="outline"
        size="sm"
        onClick={() => {
          setForm(empty);
          setError("");
          setOpen(true);
        }}
      >
        <KeyRound /> <span className="sr-only sm:not-sr-only">Trocar senha</span>
      </Button>
      <Dialog open={open} onOpenChange={(v) => (busy ? undefined : setOpen(v))}>
        <DialogContent className="agenda-dialog">
          <DialogHeader>
            <DialogTitle>Trocar senha</DialogTitle>
            <DialogDescription>
              Depois da troca, outros aparelhos conectados com esta conta precisam entrar de novo.
            </DialogDescription>
          </DialogHeader>
          <form
            className="agenda-form"
            onSubmit={(e) => {
              e.preventDefault();
              const problem = validatePasswordChange(form.current, form.next, form.confirm);
              if (problem) return setError(problem);
              if (busy) return;
              setBusy(true);
              void changeOwnPassword(form.current, form.next)
                .then(() => {
                  toast.success("Senha alterada.");
                  setOpen(false);
                })
                .catch((err: Error) => setError(err.message))
                .finally(() => setBusy(false));
            }}
          >
            <div className="form-field">
              <label htmlFor="pw-current">Senha atual</label>
              <Input
                id="pw-current"
                type="password"
                autoComplete="current-password"
                required
                {...field("current")}
              />
            </div>
            <div className="form-field">
              <label htmlFor="pw-next">Nova senha</label>
              <Input
                id="pw-next"
                type="password"
                autoComplete="new-password"
                required
                minLength={8}
                maxLength={72}
                {...field("next")}
              />
            </div>
            <div className="form-field">
              <label htmlFor="pw-confirm">Repita a nova senha</label>
              <Input
                id="pw-confirm"
                type="password"
                autoComplete="new-password"
                required
                {...field("confirm")}
              />
            </div>
            {error ? (
              <p role="alert" className="ai-error">
                {error}
              </p>
            ) : null}
            <div className="form-actions">
              <Button type="button" variant="ghost" disabled={busy} onClick={() => setOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={busy}>
                {busy ? "Salvando..." : "Salvar nova senha"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
