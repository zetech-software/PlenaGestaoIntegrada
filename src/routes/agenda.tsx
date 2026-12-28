import { lazy, Suspense, useState } from "react";
import { ClientOnly, createFileRoute, Link } from "@tanstack/react-router";
import { CalendarDays, Lock, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { DEFAULT_SESSION_DURATION } from "@/services/session-calendar";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useStudents } from "@/hooks/use-students";
import { useSessions } from "@/hooks/use-sessions";
import { AttendanceCheckIn } from "@/components/neuro/attendance-checkin";
import { useWaitlist } from "@/hooks/use-waitlist";
import { WaitlistSection } from "@/components/neuro/waitlist-section";
import { reminderMessage, whatsappLink } from "@/services/reminder-service";
import {
  MAX_RECURRENCE_WEEKS,
  attendanceRate,
  endTime,
  recurrenceDates,
  sessionsOn,
  sessionTherapistIds,
  validateBlock,
  weekDays,
} from "@/services/session-service";
import { formatDate } from "@/services/student-service";
import { sessionStatuses, type SessionStatus } from "@/types/session";
import { clinicalToday } from "@/services/clinical-date";
import { useTherapists } from "@/hooks/use-therapists";
import { useAuth } from "@/hooks/use-auth";
import { StudentAvatar, DemoFooter } from "@/components/neuro/student-ui";

const SessionCalendar = lazy(() => import("@/components/neuro/session-calendar"));

export const Route = createFileRoute("/agenda")({
  head: () => ({
    meta: [
      { title: "Agenda | Plena Gestão Integrada" },
      {
        name: "description",
        content:
          "Agenda semanal de atendimentos, status das sessões e frequência na Plena Gestão Integrada.",
      },
      { property: "og:title", content: "Agenda | Plena Gestão Integrada" },
      {
        property: "og:description",
        content:
          "Organize sessões e reuniões com os pais, confirme presenças e acompanhe a frequência.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AgendaPage,
});

const statusTone: Record<SessionStatus, string> = {
  Pendente: "warm",
  Confirmado: "",
  Realizado: "info",
  Faltou: "warm",
  Cancelado: "muted",
};
const longDate = new Intl.DateTimeFormat("pt-BR", {
  weekday: "long",
  day: "numeric",
  month: "long",
  timeZone: "UTC",
});
const asDate = (d: string) => new Date(`${d}T12:00:00Z`);

function AgendaPage() {
  const { students } = useStudents();
  const { therapists } = useTherapists();
  const { session: account, role } = useAuth();
  const preferredTherapist = (studentId: string) =>
    role === "terapeuta"
      ? (account?.user.id ?? "")
      : (sessions.find((s) => s.studentId === studentId)?.therapistId ?? therapists[0]?.id ?? "");
  const { sessions, isLoading, addSession, addSessions, setStatus, blocks, addBlock, removeBlock } =
    useSessions();
  const [showBlock, setShowBlock] = useState(false);
  const [blockError, setBlockError] = useState("");
  const [blockForm, setBlockForm] = useState({
    therapistId: "",
    startDate: clinicalToday(),
    endDate: clinicalToday(),
    reason: "",
  });
  const therapistName = (id: string) => therapists.find((t) => t.id === id)?.name ?? "Profissional";
  async function submitBlock(event: React.FormEvent) {
    event.preventDefault();
    const problem = validateBlock(blockForm);
    if (problem) return setBlockError(problem);
    try {
      await addBlock(blockForm);
      setBlockError("");
      setShowBlock(false);
    } catch (e) {
      setBlockError(e instanceof Error ? e.message : "Não foi possível travar o período.");
    }
  }
  const [selected, setSelected] = useState(clinicalToday());
  const [showForm, setShowForm] = useState(false);
  const [waitingEntryId, setWaitingEntryId] = useState<string | null>(null);
  const { schedule: scheduleWaitingEntry } = useWaitlist();
  const [therapistFilter, setTherapistFilter] = useState("all");
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    studentId: "",
    therapistId: "",
    secondTherapistId: "",
    start: "09:00",
    duration: String(DEFAULT_SESSION_DURATION),
    type: "Atendimento individual",
    weeks: "1",
  });
  const days = weekDays(selected);
  const filteredSessions = sessions.filter(
    (session) =>
      therapistFilter === "all" || sessionTherapistIds(session).includes(therapistFilter),
  );
  const daySessions = sessionsOn(filteredSessions, selected);
  const weekSessions = filteredSessions.filter((x) => days.includes(x.date));
  const rate = attendanceRate(weekSessions);
  const selectedSession = sessions.find((session) => session.id === selectedSessionId);
  const selectedStudent = students.find((student) => student.id === selectedSession?.studentId);
  const meetingStudent = students.find((student) => student.id === form.studentId);

  function openNewSession(date = selected, start = "09:00") {
    setWaitingEntryId(null);
    setSelected(date);
    setForm({
      studentId: "",
      therapistId: therapistFilter === "all" ? "" : therapistFilter,
      secondTherapistId: "",
      start,
      duration: String(DEFAULT_SESSION_DURATION),
      type: "Atendimento individual",
      weeks: "1",
    });
    setError("");
    setShowForm(true);
  }

  async function changeStatus(id: string, status: SessionStatus) {
    try {
      await setStatus(id, status);
      setError("");
    } catch {
      setError("Não foi possível atualizar o status. Tente novamente.");
    }
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!form.studentId) return setError("Escolha um aluno.");
    if (!form.therapistId) return setError("Escolha o terapeuta.");
    if (
      form.type === "Sessão conjunta — dois profissionais" &&
      (!form.secondTherapistId || form.secondTherapistId === form.therapistId)
    )
      return setError("Escolha um segundo profissional diferente.");
    setSaving(true);
    try {
      const drafts = recurrenceDates(selected, Number(form.weeks)).map((date) => ({
        studentId: form.studentId,
        therapistId: form.therapistId,
        ...(form.type === "Sessão conjunta — dois profissionais"
          ? { secondTherapistId: form.secondTherapistId }
          : {}),
        date,
        start: form.start,
        duration: Number(form.duration),
        type: form.type,
      }));
      if (waitingEntryId) await scheduleWaitingEntry(waitingEntryId, drafts);
      else if (drafts.length > 1) await addSessions(drafts);
      else if (drafts[0]) await addSession(drafts[0]);
      setError("");
      setShowForm(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Não foi possível agendar.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="page">
      <div className="page-heading">
        <div>
          <div className="eyebrow">
            <CalendarDays size={15} /> AGENDA E SESSÕES
          </div>
          <h1>Agenda</h1>
          <p>{longDate.format(asDate(selected))}</p>
        </div>
        <div className="heading-actions">
          <Button
            variant="outline"
            onClick={() => {
              setBlockForm({
                therapistId: therapistFilter === "all" ? "" : therapistFilter,
                startDate: selected,
                endDate: selected,
                reason: "",
              });
              setBlockError("");
              setShowBlock(true);
            }}
          >
            <Lock /> Travar período
          </Button>
          <Button onClick={() => openNewSession()}>
            <Plus /> Novo atendimento
          </Button>
        </div>
      </div>

      <div className="stats-grid">
        <article className="stat-card">
          <div className="stat-top">
            <span>Sessões na semana</span>
          </div>
          <div className="stat-value">{String(weekSessions.length).padStart(2, "0")}</div>
        </article>
        <article className="stat-card">
          <div className="stat-top">
            <span>Realizadas</span>
          </div>
          <div className="stat-value">
            {String(weekSessions.filter((x) => x.status === "Realizado").length).padStart(2, "0")}
          </div>
        </article>
        <article className="stat-card">
          <div className="stat-top">
            <span>Pendentes de confirmação</span>
          </div>
          <div className="stat-value">
            {String(weekSessions.filter((x) => x.status === "Pendente").length).padStart(2, "0")}
          </div>
        </article>
        <article className="stat-card">
          <div className="stat-top">
            <span>Frequência na semana</span>
          </div>
          <div className="stat-value">{rate === null ? "—" : `${rate}%`}</div>
          <div className="stat-foot">Realizadas ÷ (realizadas + faltas)</div>
        </article>
      </div>

      <div className="calendar-filters">
        <div className="form-field">
          <label htmlFor="calendar-date">Data</label>
          <Input
            id="calendar-date"
            type="date"
            value={selected}
            onChange={(event) => {
              if (event.target.value) setSelected(event.target.value);
            }}
          />
        </div>
        <div className="form-field">
          <label>Profissional</label>
          <Select value={therapistFilter} onValueChange={setTherapistFilter}>
            <SelectTrigger aria-label="Filtrar profissional" className="bg-card">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos os profissionais</SelectItem>
              {therapists
                .filter((therapist) =>
                  sessions.some((session) => sessionTherapistIds(session).includes(therapist.id)),
                )
                .map((therapist) => (
                  <SelectItem key={therapist.id} value={therapist.id}>
                    {therapist.name}
                  </SelectItem>
                ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      {error && !showForm ? (
        <p className="ai-error" role="alert">
          {error}
        </p>
      ) : null}
      <ClientOnly fallback={<p role="status">Carregando calendário...</p>}>
        <Suspense fallback={<p role="status">Carregando calendário...</p>}>
          <SessionCalendar
            sessions={filteredSessions}
            students={students}
            selectedDate={selected}
            onDateChange={setSelected}
            onNewSession={openNewSession}
            onSelectSession={setSelectedSessionId}
          />
        </Suspense>
      </ClientOnly>

      <section className="form-section" aria-label="Travas de agenda">
        <h2>
          <Lock size={18} className="inline" /> Travas de agenda
        </h2>
        <p className="text-sm text-muted-foreground">
          Períodos em que o profissional não atende. Nenhum atendimento pode ser marcado neles.
        </p>
        {blocks.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">Nenhum período travado.</p>
        ) : (
          <ul className="block-list">
            {blocks.map((b) => (
              <li key={b.id}>
                <span className="min-w-0">
                  <strong className="block truncate">{therapistName(b.therapistId)}</strong>
                  <small className="block text-muted-foreground">
                    {b.startDate === b.endDate
                      ? formatDate(b.startDate)
                      : `${formatDate(b.startDate)} a ${formatDate(b.endDate)}`}
                    {b.reason ? ` · ${b.reason}` : ""}
                  </small>
                </span>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Remover trava de ${therapistName(b.therapistId)}`}
                  onClick={() => void removeBlock(b.id)}
                >
                  <Trash2 />
                </Button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <Dialog open={showBlock} onOpenChange={setShowBlock}>
        <DialogContent className="agenda-dialog">
          <DialogHeader>
            <DialogTitle>Travar período na agenda</DialogTitle>
            <DialogDescription>
              Férias, congressos, folgas ou outros períodos sem atendimento.
            </DialogDescription>
          </DialogHeader>
          <form className="agenda-form" onSubmit={(e) => void submitBlock(e)}>
            <div className="form-grid">
              <div className="form-field">
                <label>Profissional</label>
                <Select
                  value={blockForm.therapistId}
                  onValueChange={(v) => setBlockForm({ ...blockForm, therapistId: v })}
                >
                  <SelectTrigger className="bg-card" aria-label="Profissional da trava">
                    <SelectValue placeholder="Selecione" />
                  </SelectTrigger>
                  <SelectContent>
                    {therapists.map((t) => (
                      <SelectItem key={t.id} value={t.id}>
                        {t.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="form-field">
                <label htmlFor="block-reason">Motivo (opcional)</label>
                <Input
                  id="block-reason"
                  maxLength={80}
                  value={blockForm.reason}
                  onChange={(e) => setBlockForm({ ...blockForm, reason: e.target.value })}
                />
              </div>
              <div className="form-field">
                <label htmlFor="block-start">De</label>
                <Input
                  id="block-start"
                  type="date"
                  value={blockForm.startDate}
                  onChange={(e) => setBlockForm({ ...blockForm, startDate: e.target.value })}
                />
              </div>
              <div className="form-field">
                <label htmlFor="block-end">Até</label>
                <Input
                  id="block-end"
                  type="date"
                  value={blockForm.endDate}
                  onChange={(e) => setBlockForm({ ...blockForm, endDate: e.target.value })}
                />
              </div>
            </div>
            {blockError ? (
              <p className="ai-error" role="alert">
                {blockError}
              </p>
            ) : null}
            <div className="form-actions">
              <Button type="button" variant="ghost" onClick={() => setShowBlock(false)}>
                Cancelar
              </Button>
              <Button type="submit">Travar período</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="agenda-dialog">
          <DialogHeader>
            <DialogTitle>Novo atendimento</DialogTitle>
            <DialogDescription>{longDate.format(asDate(selected))}</DialogDescription>
          </DialogHeader>
          <form className="agenda-form" onSubmit={(e) => void submit(e)}>
            <div className="form-grid">
              <div className="form-field">
                <label>Tipo de agendamento</label>
                <Select
                  value={form.type}
                  onValueChange={(v) =>
                    setForm({
                      ...form,
                      type: v,
                      secondTherapistId: "",
                      duration:
                        v === "Sessão dupla — mesmo aluno"
                          ? "90"
                          : String(DEFAULT_SESSION_DURATION),
                    })
                  }
                >
                  <SelectTrigger className="bg-card" aria-label="Tipo de agendamento">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {[
                      "Atendimento individual",
                      "Reunião com os pais",
                      "Sessão dupla — mesmo aluno",
                      "Sessão conjunta — dois profissionais",
                      "Encontro inicial",
                      "Devolutiva à família",
                      "Reunião escolar",
                    ].map((type) => (
                      <SelectItem key={type} value={type}>
                        {type}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="form-field">
                <label htmlFor="ag-date">Data do agendamento</label>
                <Input
                  id="ag-date"
                  type="date"
                  required
                  value={selected}
                  onChange={(event) => {
                    if (event.target.value) setSelected(event.target.value);
                  }}
                />
              </div>
              <div className="form-field">
                <label>Aluno</label>
                <Select
                  value={form.studentId}
                  onValueChange={(v) =>
                    setForm({ ...form, studentId: v, therapistId: preferredTherapist(v) })
                  }
                >
                  <SelectTrigger className="bg-card" aria-label="Aluno">
                    <SelectValue placeholder="Selecione" />
                  </SelectTrigger>
                  <SelectContent>
                    {students
                      .filter((x) => x.status !== "Inativo")
                      .map((x) => (
                        <SelectItem key={x.id} value={x.id}>
                          {x.name}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>
              {form.type === "Reunião com os pais" && meetingStudent ? (
                <div className="form-field sm:col-span-2">
                  <span className="text-sm font-medium">Responsável</span>
                  <p className="text-sm text-muted-foreground">
                    {meetingStudent.guardian || "Não informado"} ·{" "}
                    {meetingStudent.relationship || "Família"}
                  </p>
                </div>
              ) : null}
              <div className="form-field">
                <label>Terapeuta</label>
                <Select
                  value={form.therapistId}
                  onValueChange={(v) => setForm({ ...form, therapistId: v })}
                >
                  <SelectTrigger className="bg-card" aria-label="Terapeuta">
                    <SelectValue placeholder="Selecione" />
                  </SelectTrigger>
                  <SelectContent>
                    {therapists.map((t) => (
                      <SelectItem key={t.id} value={t.id}>
                        {t.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="form-field">
                <label htmlFor="ag-start">Horário</label>
                <Input
                  id="ag-start"
                  type="time"
                  value={form.start}
                  onChange={(e) => setForm({ ...form, start: e.target.value })}
                  required
                />
              </div>
              {form.type === "Sessão conjunta — dois profissionais" ? (
                <div className="form-field">
                  <label>Segundo profissional</label>
                  <Select
                    value={form.secondTherapistId}
                    onValueChange={(value) => setForm({ ...form, secondTherapistId: value })}
                  >
                    <SelectTrigger className="bg-card" aria-label="Segundo profissional">
                      <SelectValue placeholder="Selecione" />
                    </SelectTrigger>
                    <SelectContent>
                      {therapists
                        .filter((therapist) => therapist.id !== form.therapistId)
                        .map((therapist) => (
                          <SelectItem key={therapist.id} value={therapist.id}>
                            {therapist.name}
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                </div>
              ) : null}
              <div className="form-field">
                <label>Duração</label>
                <Select
                  disabled={form.type === "Sessão dupla — mesmo aluno"}
                  value={form.duration}
                  onValueChange={(v) => setForm({ ...form, duration: v })}
                >
                  <SelectTrigger className="bg-card" aria-label="Duração">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {["30", "45", "50", "60", "90"].map((d) => (
                      <SelectItem key={d} value={d}>
                        {d} min
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="form-field">
                <label>Repetir toda semana por</label>
                <Select value={form.weeks} onValueChange={(v) => setForm({ ...form, weeks: v })}>
                  <SelectTrigger className="bg-card" aria-label="Repetição semanal">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Array.from({ length: MAX_RECURRENCE_WEEKS }, (_, i) => String(i + 1)).map(
                      (n) => (
                        <SelectItem key={n} value={n}>
                          {n === "1" ? "Não repetir" : `${n} semanas`}
                        </SelectItem>
                      ),
                    )}
                  </SelectContent>
                </Select>
              </div>
            </div>
            {error ? (
              <p className="ai-error" role="alert">
                {error}
              </p>
            ) : null}
            <div className="form-actions">
              <Button type="button" variant="ghost" onClick={() => setShowForm(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? "Agendando..." : "Agendar"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(selectedSession && selectedStudent)}
        onOpenChange={(open) => {
          if (!open) setSelectedSessionId(null);
        }}
      >
        <DialogContent className="agenda-dialog">
          <DialogHeader>
            <DialogTitle>{selectedStudent?.name}</DialogTitle>
            <DialogDescription>
              {selectedSession
                ? `${longDate.format(asDate(selectedSession.date))} · ${selectedSession.start}–${endTime(selectedSession)} · ${selectedSession.duration} min`
                : ""}
            </DialogDescription>
          </DialogHeader>
          {selectedSession && selectedStudent ? (
            <>
              <p className="text-sm">{selectedSession.type}</p>
              <AttendanceCheckIn session={selectedSession} student={selectedStudent} />
              {selectedSession.type === "Reunião com os pais" ? (
                <p className="text-sm">
                  Responsável: {selectedStudent.guardian || "Não informado"}
                </p>
              ) : null}
              <p className="text-sm text-muted-foreground">
                {therapists
                  .filter((therapist) =>
                    sessionTherapistIds(selectedSession).includes(therapist.id),
                  )
                  .map((therapist) => therapist.name)
                  .join(" + ")}
              </p>
              <div className="form-field">
                <label>Status</label>
                <Select
                  value={selectedSession.status}
                  onValueChange={(value) =>
                    void changeStatus(selectedSession.id, value as SessionStatus)
                  }
                >
                  <SelectTrigger aria-label="Status do atendimento">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {sessionStatuses.map((status) => (
                      <SelectItem key={status} value={status}>
                        {status}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button asChild variant="outline">
                  <Link to="/alunos/$id" params={{ id: selectedStudent.id }}>
                    Ver aluno
                  </Link>
                </Button>
                {selectedSession.status === "Pendente" ? (
                  <ReminderLink student={selectedStudent} session={selectedSession} />
                ) : null}
              </div>
            </>
          ) : null}
        </DialogContent>
      </Dialog>

      <section>
        <div className="section-heading">
          <div>
            <h2>{longDate.format(asDate(selected))}</h2>
            <p>{daySessions.length} atendimentos</p>
          </div>
        </div>
        <div className="schedule" aria-busy={isLoading}>
          {isLoading ? <p role="status">Carregando agenda...</p> : null}
          {!isLoading && daySessions.length === 0 ? (
            <p className="text-muted-foreground p-4">Nenhum atendimento neste dia.</p>
          ) : null}
          {(isLoading ? [] : daySessions).map((session) => {
            const student = students.find((x) => x.id === session.studentId);
            if (!student) return null;
            return (
              <div className="appointment flex-wrap" key={session.id}>
                <div className="appointment-time">
                  <strong>{session.start}</strong>
                  <small>{endTime(session)}</small>
                </div>
                <div className="appointment-divider" />
                <StudentAvatar student={student} />
                <div className="appointment-info min-w-40">
                  <Link to="/alunos/$id" params={{ id: student.id }}>
                    <strong>{student.name}</strong>
                  </Link>
                  <small>
                    {session.type} · {session.duration} min
                  </small>
                </div>
                <span className={`status ${statusTone[session.status]}`}>{session.status}</span>
                <AttendanceCheckIn session={session} student={student} />
                {session.status === "Pendente" ? (
                  <ReminderLink student={student} session={session} />
                ) : null}
                <Select
                  value={session.status}
                  onValueChange={(v) => void changeStatus(session.id, v as SessionStatus)}
                >
                  <SelectTrigger
                    className="w-36 bg-card"
                    aria-label={`Alterar status de ${student.name}`}
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {sessionStatuses.map((s) => (
                      <SelectItem key={s} value={s}>
                        {s}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            );
          })}
        </div>
      </section>
      <WaitlistSection
        onSchedule={(entry) => {
          openNewSession();
          setWaitingEntryId(entry.id);
          setForm((current) => ({
            ...current,
            studentId: entry.studentId,
            therapistId: preferredTherapist(entry.studentId),
            start: entry.period === "Tarde" ? "14:00" : "09:00",
            type: entry.specialty,
          }));
        }}
      />
      <DemoFooter />
    </main>
  );
}
function ReminderLink({
  student,
  session,
}: {
  student: { name: string; guardian: string; phone: string };
  session: { date: string; start: string; type: string };
}) {
  const href = whatsappLink(
    student.phone,
    reminderMessage({
      guardian: student.guardian,
      studentFirstName: student.name.split(" ")[0] ?? "",
      date: session.date,
      start: session.start,
      type: session.type,
    }),
  );
  if (!href)
    return (
      <span className="status muted" title="Telefone do responsável inválido ou não informado">
        Sem telefone
      </span>
    );
  return (
    <Button variant="outline" size="sm" asChild>
      <a href={href} target="_blank" rel="noopener noreferrer">
        Lembrete
      </a>
    </Button>
  );
}
