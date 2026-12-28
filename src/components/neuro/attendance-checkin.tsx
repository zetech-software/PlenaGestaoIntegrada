import { useState } from "react";
import { Check, UserX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { useQueryClient } from "@tanstack/react-query";
import { checkInSession } from "@/services/attendance-service";
import { formatHours, packageBalance } from "@/services/session-service";
import { useSessions } from "@/hooks/use-sessions";
import type { Session } from "@/types/session";
import type { Student } from "@/types/student";

export function AttendanceCheckIn({ session, student }: { session: Session; student: Student }) {
  const [status, setStatus] = useState<"Realizado" | "Faltou" | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const queryClient = useQueryClient();
  const { sessions } = useSessions();
  const balance = packageBalance(student.packageHours, sessions, student.id);
  async function confirm() {
    if (!status) return;
    setBusy(true);
    try {
      await checkInSession(session.id, status, note);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["sessions"] }),
        queryClient.invalidateQueries({ queryKey: ["attendance-events", student.id] }),
      ]);
      setStatus(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Não foi possível confirmar.");
    } finally {
      setBusy(false);
    }
  }
  function open(value: "Realizado" | "Faltou") {
    setNote("");
    setError("");
    setStatus(value);
  }
  return (
    <>
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          variant={session.status === "Realizado" ? "secondary" : "outline"}
          disabled={session.status === "Realizado"}
          onClick={() => open("Realizado")}
        >
          <Check /> Presença
        </Button>
        <Button
          size="sm"
          variant={session.status === "Faltou" ? "secondary" : "outline"}
          disabled={session.status === "Faltou"}
          onClick={() => open("Faltou")}
        >
          <UserX /> Falta
        </Button>
      </div>
      <Dialog
        open={status !== null}
        onOpenChange={(value) => {
          if (!value && !busy) setStatus(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {status === "Realizado" ? "Confirmar presença" : "Registrar falta"}
            </DialogTitle>
            <DialogDescription>
              {student.name} · {session.date.split("-").reverse().join("/")} · {session.start} ·{" "}
              {session.duration} min
            </DialogDescription>
          </DialogHeader>
          {balance ? (
            <p className="text-sm">
              Saldo atual: {formatHours(balance.remaining)}.{" "}
              {status === "Realizado"
                ? `Desconto de ${session.duration} minutos.`
                : "Falta não desconta aulas."}
              {session.status === "Realizado" && status === "Faltou"
                ? " O desconto anterior será devolvido."
                : ""}
            </p>
          ) : null}
          <label htmlFor={`attendance-note-${session.id}`} className="text-sm">
            Observação ou justificativa (opcional)
          </label>
          <Input
            id={`attendance-note-${session.id}`}
            value={note}
            maxLength={1000}
            onChange={(e) => setNote(e.target.value)}
            disabled={busy}
          />
          {error ? (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          ) : null}
          <div className="flex justify-end gap-2">
            <Button variant="ghost" disabled={busy} onClick={() => setStatus(null)}>
              Cancelar
            </Button>
            <Button disabled={busy} onClick={() => void confirm()}>
              {busy ? "Salvando..." : "Confirmar"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
