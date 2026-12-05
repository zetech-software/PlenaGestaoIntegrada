import { useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  Users,
  CalendarDays,
  CalendarCheck,
  ClipboardList,
  Plus,
  ArrowRight,
  ArrowUpRight,
  Sun,
  Clock3,
} from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useStudents } from "@/hooks/use-students";
import { useSessions } from "@/hooks/use-sessions";
import { endTime, sessionsOn } from "@/services/session-service";
import { attendanceByTherapist, pendingSessions } from "@/services/report-service";
import { clinicalToday } from "@/services/clinical-date";
import { useTherapists } from "@/hooks/use-therapists";
import { StudentAvatar, StudentTable, DemoFooter } from "./student-ui";

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
export function Dashboard() {
  const { students, isLoading: studentsLoading } = useStudents();
  const { sessions, isLoading: sessionsLoading } = useSessions();
  const { therapists: team } = useTherapists();
  const today = clinicalToday();
  const dateLabel = new Date(`${today}T12:00:00`).toLocaleDateString("pt-BR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  const isLoading = studentsLoading || sessionsLoading;
  const appointments = sessionsOn(sessions, today).filter((x) => x.status !== "Cancelado");
  const confirmed = appointments.filter(
    (x) => x.status === "Confirmado" || x.status === "Realizado",
  ).length;
  const pending = pendingSessions(sessions);
  const pendingToday = pending.filter((x) => x.date === today).length;
  const therapists = attendanceByTherapist(sessions, students, undefined, team);
  const [month, setMonth] = useState(today.slice(0, 7));
  const months = [...new Set([today.slice(0, 7), ...sessions.map((s) => s.date.slice(0, 7))])]
    .sort()
    .reverse();
  const active = students.filter((student) => student.status === "Ativo").length;
  const evaluation = students.filter((student) => student.status === "Em avaliação").length;
  const stats = [
    {
      title: "Alunos cadastrados",
      value: students.length,
      loading: isLoading,
      icon: Users,
      tone: "",
      foot: `${active} alunos ativos`,
      trend: false,
    },
    {
      title: "Sessões pendentes",
      value: pending.length,
      loading: isLoading,
      icon: CalendarCheck,
      tone: "info",
      foot: `${pendingToday} para hoje · aguardando confirmação`,
      trend: false,
    },
    {
      title: "Atendimentos hoje",
      value: appointments.length,
      icon: CalendarDays,
      tone: "warm",
      foot: `${plural(confirmed, "confirmado", "confirmados")} · ${plural(appointments.length - confirmed, "pendente", "pendentes")}`,
      trend: false,
    },
    {
      title: "Em avaliação",
      value: evaluation,
      icon: ClipboardList,
      tone: "",
      foot: "Cada começo, uma possibilidade",
      trend: false,
    },
  ];
  const chartData = Array.from({ length: 5 }, (_, i) => {
    const own = sessions.filter(
      (s) => s.date.startsWith(month) && Math.floor((Number(s.date.slice(8)) - 1) / 7) === i,
    );
    return {
      week: `${i * 7 + 1}–${Math.min((i + 1) * 7, 31)}`,
      done: own.filter((s) => s.status === "Realizado").length,
      planned: own.filter((s) => s.status === "Pendente" || s.status === "Confirmado").length,
    };
  });
  return (
    <main className="page">
      <div className="page-heading">
        <div>
          <div className="eyebrow">
            <Sun size={15} /> {dateLabel}
          </div>
          <h1>Olá, seja bem-vinda!</h1>
          <p>Um novo dia para cuidar de histórias e construir possibilidades.</p>
        </div>
        <div className="heading-actions">
          <span className="date-label">
            <CalendarDays size={14} /> {new Date(`${today}T12:00:00`).toLocaleDateString("pt-BR")}
          </span>
          <Button asChild>
            <Link to="/alunos/novo">
              <Plus /> Novo aluno
            </Link>
          </Button>
        </div>
      </div>
      <div className="stats-grid" aria-busy={isLoading}>
        {stats.map((stat) => (
          <article className="stat-card" key={stat.title}>
            <div className="stat-top">
              <span>{stat.title}</span>
              <span className={`stat-icon ${stat.tone}`}>
                <stat.icon size={18} strokeWidth={1.7} />
              </span>
            </div>
            {"loading" in stat && stat.loading ? (
              <>
                <Skeleton className="my-1 h-9 w-16" role="status" aria-label="Carregando" />
                <Skeleton className="h-4 w-28" />
              </>
            ) : (
              <>
                <div className="stat-value">{stat.value.toString().padStart(2, "0")}</div>
                <div className="stat-foot">
                  {stat.trend ? <ArrowUpRight className="positive" size={13} /> : null}
                  <span className={stat.trend ? "positive" : ""}>{stat.foot}</span>
                </div>
              </>
            )}
          </article>
        ))}
      </div>
      <section className="therapist-panel" aria-labelledby="therapist-heading">
        <div className="section-heading">
          <div>
            <h2 id="therapist-heading">Frequência por terapeuta</h2>
            <p>Realizadas ÷ (realizadas + faltas), com os alunos de cada profissional.</p>
          </div>
          <Button variant="ghost" size="sm" asChild>
            <Link to="/relatorios">
              Ver relatório <ArrowRight />
            </Link>
          </Button>
        </div>
        {isLoading ? (
          <p role="status" aria-busy="true">
            Carregando frequência...
          </p>
        ) : (
          <ul className="therapist-list">
            {therapists.map((row) => (
              <li key={row.therapist.id}>
                <div>
                  <strong>{row.therapist.name}</strong>
                  <small>{row.students} alunos</small>
                </div>
                <div
                  className="therapist-bar"
                  role="img"
                  aria-label={
                    row.rate === null
                      ? "Sem sessões realizadas ou faltas"
                      : `Frequência de ${row.rate}%`
                  }
                >
                  <span style={{ width: `${row.rate ?? 0}%` }} />
                </div>
                <strong className="therapist-rate">
                  {row.rate === null ? "—" : `${row.rate}%`}
                </strong>
                <small>
                  {plural(row.done, "realizada", "realizadas")} ·{" "}
                  {plural(row.missed, "falta", "faltas")} ·{" "}
                  {plural(row.pending, "pendente", "pendentes")}
                </small>
              </li>
            ))}
          </ul>
        )}
      </section>
      <div className="dashboard-grid">
        <section>
          <div className="section-heading">
            <div>
              <h2>
                Seu dia de atendimentos
                <span className="count-pill">{appointments.length} hoje</span>
              </h2>
              <p>{dateLabel}</p>
            </div>
            <Clock3 className="text-muted-foreground" size={17} />
          </div>
          <div className="schedule" aria-busy={isLoading}>
            {isLoading ? <p role="status">Carregando atendimentos...</p> : null}
            {(isLoading ? [] : appointments).map((appointment) => {
              const student = students.find((item) => item.id === appointment.studentId);
              if (!student) return null;
              return (
                <div className="appointment" key={appointment.id}>
                  <div className="appointment-time">
                    <strong>{appointment.start}</strong>
                    <small>{endTime(appointment)}</small>
                  </div>
                  <div className="appointment-divider" />
                  <StudentAvatar student={student} />
                  <div className="appointment-info">
                    <Link to="/alunos/$id" params={{ id: student.id }}>
                      <strong>{student.name}</strong>
                    </Link>
                    <small>{appointment.type}</small>
                  </div>
                  <span className={`status ${appointment.status === "Pendente" ? "warm" : ""}`}>
                    {appointment.status}
                  </span>
                </div>
              );
            })}
          </div>
        </section>
        <section>
          <div className="section-heading">
            <div>
              <h2>Atendimentos no mês</h2>
              <p>Um olhar sobre a sua rotina</p>
            </div>
            <Select
              value={month}
              onValueChange={(value) => {
                setMonth(value);
              }}
            >
              <SelectTrigger className="w-28 bg-card" aria-label="Mês dos atendimentos">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {months.map((m) => (
                  <SelectItem key={m} value={m}>
                    {new Date(`${m}-01T12:00:00`).toLocaleDateString("pt-BR", {
                      month: "short",
                      year: "numeric",
                    })}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="chart-area">
            <div className="chart-summary">
              <strong>{chartData.reduce((sum, item) => sum + item.done, 0)}</strong>
              <span>atendimentos realizados</span>
            </div>
            <div
              className="chart"
              role="img"
              aria-label={`Gráfico de atendimentos em ${month}: ${chartData.map((item) => `${item.week}: ${item.done} realizados e ${item.planned} previstos`).join("; ")}`}
            >
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={chartData}
                  barSize={22}
                  margin={{ top: 8, right: 0, bottom: 0, left: -28 }}
                >
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                  <XAxis
                    dataKey="week"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "var(--muted-foreground)", fontSize: 10 }}
                    dy={7}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "var(--muted-foreground)", fontSize: 10 }}
                    allowDecimals={false}
                  />
                  <Tooltip cursor={{ fill: "var(--muted)" }} />
                  <Bar
                    name="Realizados"
                    dataKey="done"
                    fill="var(--primary)"
                    radius={[3, 3, 0, 0]}
                  />
                  <Bar
                    name="Previstos"
                    dataKey="planned"
                    fill="var(--secondary)"
                    radius={[3, 3, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="chart-footer">
              <span className="legend">Realizados</span>
              <span className="legend light">Previstos</span>
            </div>
          </div>
        </section>
      </div>
      <section>
        <div className="section-heading">
          <div>
            <h2>Seus alunos</h2>
            <p>Cada aluno, uma jornada única.</p>
          </div>
          <Button variant="ghost" size="sm" asChild>
            <Link to="/alunos">
              Ver todos os alunos <ArrowRight />
            </Link>
          </Button>
        </div>
        {isLoading ? (
          <p role="status" aria-busy="true">
            Carregando alunos...
          </p>
        ) : (
          <StudentTable students={students.slice(0, 4)} />
        )}
      </section>
      <DemoFooter />
    </main>
  );
}
