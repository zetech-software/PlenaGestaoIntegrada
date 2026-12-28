import { useQuery } from "@tanstack/react-query";
import { attendanceForStudent, attendanceLabel } from "@/services/attendance-service";
import { formatDate } from "@/services/student-service";

export function AttendanceHistory({ studentId }: { studentId: string }) {
  const {
    data = [],
    isPending,
    error,
  } = useQuery({
    queryKey: ["attendance-events", studentId],
    queryFn: () => attendanceForStudent(studentId),
  });
  return (
    <section aria-label="Ocorrências de presença" className="mt-6">
      <div className="section-heading">
        <h2>Presenças e faltas</h2>
      </div>
      {isPending ? <p role="status">Carregando ocorrências...</p> : null}
      {error ? (
        <p role="alert" className="text-destructive">
          {error.message}
        </p>
      ) : null}
      {!isPending && !error && data.length === 0 ? (
        <p className="text-muted-foreground">Nenhuma ocorrência registrada.</p>
      ) : null}
      <ol className="timeline">
        {data.map((event) => (
          <li key={event.id} className="timeline-item">
            <div className="timeline-head">
              <strong>
                {formatDate(event.session_date)} · {event.session_start.slice(0, 5)}
              </strong>
              <span className="status info">{attendanceLabel(event.status)}</span>
            </div>
            <p className="text-sm">
              {event.duration} min · {event.previous_status} → {event.status}
            </p>
            {event.note ? <p className="mt-2 text-sm whitespace-pre-wrap">{event.note}</p> : null}
            <p className="mt-2 text-sm text-muted-foreground">
              Registrado em {new Date(event.recorded_at).toLocaleString("pt-BR")}
            </p>
          </li>
        ))}
      </ol>
    </section>
  );
}
