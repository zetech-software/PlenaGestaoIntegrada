import { useAuth } from "@/hooks/use-auth";
import { canEditPackage } from "@/services/permissions";
import { toast } from "sonner";
import { useRef, useState } from "react";
import { AlertTriangle, Camera, HeartPulse, Pencil, Phone, Timer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useStudents } from "@/hooks/use-students";
import { useSessions } from "@/hooks/use-sessions";
import { useAudit } from "@/hooks/use-audit";
import { hasHealthAlert, validatePhoto } from "@/services/student-service";
import { formatHours, packageBalance } from "@/services/session-service";
import type { Student } from "@/types/student";
import { MaskedInput } from "@/components/ui/masked-input";
import { cpfDigits, formatCpf, validateGuardianCpf } from "@/services/cpf";

/** Informa, corrige ou apaga o CPF do responsável (usado no recibo). */
export function GuardianCpfButton({ student }: { student: Student }) {
  const { updateStudent } = useStudents();
  const { log } = useAudit();
  const [open, setOpen] = useState(false);
  const [cpf, setCpf] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  return (
    <>
      <Button
        variant="ghost"
        size="sm"
        className="no-print"
        onClick={() => {
          setCpf(student.guardianCpf ? formatCpf(student.guardianCpf) : "");
          setError(null);
          setOpen(true);
        }}
      >
        <Pencil /> {student.guardianCpf ? "Alterar CPF" : "Informar CPF"}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="agenda-dialog">
          <DialogHeader>
            <DialogTitle>CPF do responsável</DialogTitle>
            <DialogDescription>
              {student.guardian || student.name} · aparece no recibo de pagamento
            </DialogDescription>
          </DialogHeader>
          <form
            className="agenda-form"
            onSubmit={(e) => {
              e.preventDefault();
              const problem = validateGuardianCpf(cpf);
              setError(problem);
              if (problem || saving) return;
              setSaving(true);
              void updateStudent(student.id, { guardianCpf: cpfDigits(cpf) })
                .then(() => {
                  log("editou", "aluno", student.id, "CPF do responsável");
                  toast.success(cpfDigits(cpf) ? "CPF salvo." : "CPF removido.");
                  setOpen(false);
                })
                .catch(() => setError("Não foi possível salvar o CPF. Tente novamente."))
                .finally(() => setSaving(false));
            }}
          >
            <div className="form-field">
              <label htmlFor="edit-guardian-cpf">CPF (opcional)</label>
              <MaskedInput
                id="edit-guardian-cpf"
                mask="cpf"
                value={cpf}
                onValueChange={(v) => {
                  setCpf(v);
                  setError(null);
                }}
                placeholder="000.000.000-00"
                autoComplete="off"
                aria-invalid={error ? true : undefined}
                aria-describedby="edit-guardian-cpf-help"
              />
              <p
                id="edit-guardian-cpf-help"
                role={error ? "alert" : undefined}
                className={`text-xs ${error ? "text-destructive" : "text-muted-foreground"}`}
              >
                {error ?? "Deixe em branco para não informar."}
              </p>
            </div>
            <div className="form-actions">
              <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={saving}>
                Salvar
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}

/** Troca a foto do aluno (carômetro). */
export function PhotoButton({ student }: { student: Student }) {
  const { updateStudent } = useStudents();
  const { log } = useAudit();
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState("");
  function onFile(file: File | undefined) {
    if (!file) return;
    const problem = validatePhoto(file);
    if (problem) return setError(problem);
    const reader = new FileReader();
    reader.onload = () => {
      void updateStudent(student.id, { photo: String(reader.result) })
        .then(() => {
          log("editou", "aluno", student.id, "foto do aluno");
          setError("");
        })
        .catch((e: Error) => setError(e.message));
    };
    reader.readAsDataURL(file);
  }
  return (
    <div className="no-print">
      <Button type="button" variant="outline" size="sm" onClick={() => input.current?.click()}>
        <Camera /> {student.photo ? "Trocar foto" : "Adicionar foto"}
      </Button>
      {student.photo ? (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() =>
            void updateStudent(student.id, { photo: undefined }).catch((e: Error) =>
              setError(e.message),
            )
          }
        >
          Remover foto
        </Button>
      ) : null}
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        data-testid="foto-aluno"
        onChange={(e) => onFile(e.target.files?.[0])}
      />
      {error ? (
        <p className="ai-error" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}

function Item({ label, value }: { label: string; value?: string | undefined }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>{value?.trim() || "Não informado"}</dd>
    </div>
  );
}

export function HealthSection({ student }: { student: Student }) {
  const [open, setOpen] = useState(false);
  const alert = hasHealthAlert(student);
  return (
    <section className={`detail-section health-section${alert ? " alert" : ""}`}>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
        <h2>
          <HeartPulse /> Saúde e emergência
        </h2>
        <Button variant="ghost" size="sm" className="no-print" onClick={() => setOpen(true)}>
          <Pencil /> Editar
        </Button>
      </div>
      {alert ? (
        <p className="health-alert" role="note">
          <AlertTriangle size={16} /> Atenção às condições de saúde abaixo.
        </p>
      ) : null}
      <dl className="details">
        <Item
          label="Contato de emergência"
          value={[student.emergencyName, student.emergencyPhone].filter(Boolean).join(" · ")}
        />
        <Item label="Alergias" value={student.allergies} />
        <Item label="Intolerâncias alimentares" value={student.foodIntolerances} />
        <Item label="Histórico de convulsões" value={student.seizureHistory} />
        <Item label="Outras condições importantes" value={student.healthNotes} />
      </dl>
      <CareDialog student={student} open={open} onOpenChange={setOpen} />
    </section>
  );
}

function CareDialog({
  student,
  open,
  onOpenChange,
}: {
  student: Student;
  open: boolean;
  onOpenChange: (v: boolean) => void;
}) {
  const { updateStudent } = useStudents();
  const { log } = useAudit();
  const [form, setForm] = useState({
    emergencyName: student.emergencyName ?? "",
    emergencyPhone: student.emergencyPhone ?? "",
    allergies: student.allergies ?? "",
    foodIntolerances: student.foodIntolerances ?? "",
    seizureHistory: student.seizureHistory ?? "",
    healthNotes: student.healthNotes ?? "",
  });
  const set = (k: keyof typeof form) => (e: { target: { value: string } }) =>
    setForm({ ...form, [k]: e.target.value });
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="agenda-dialog">
        <DialogHeader>
          <DialogTitle>Saúde e emergência</DialogTitle>
          <DialogDescription>{student.name}</DialogDescription>
        </DialogHeader>
        <form
          className="agenda-form"
          onSubmit={(e) => {
            e.preventDefault();
            void updateStudent(student.id, form)
              .then(() => {
                log("editou", "aluno", student.id, "saúde e emergência");
                onOpenChange(false);
              })
              .catch((e: Error) => toast.error(e.message));
          }}
        >
          <div className="form-grid">
            <div className="form-field">
              <label htmlFor="em-name">Contato de emergência</label>
              <Input
                id="em-name"
                maxLength={120}
                value={form.emergencyName}
                onChange={set("emergencyName")}
              />
            </div>
            <div className="form-field">
              <label htmlFor="em-phone">Telefone de emergência</label>
              <Input
                id="em-phone"
                maxLength={30}
                value={form.emergencyPhone}
                onChange={set("emergencyPhone")}
              />
            </div>
            <div className="form-field full">
              <label htmlFor="h-allergies">Alergias</label>
              <Textarea
                id="h-allergies"
                rows={2}
                maxLength={500}
                value={form.allergies}
                onChange={set("allergies")}
              />
            </div>
            <div className="form-field full">
              <label htmlFor="h-food">Intolerâncias alimentares</label>
              <Textarea
                id="h-food"
                rows={2}
                maxLength={500}
                value={form.foodIntolerances}
                onChange={set("foodIntolerances")}
              />
            </div>
            <div className="form-field full">
              <label htmlFor="h-seizure">Histórico de convulsões</label>
              <Textarea
                id="h-seizure"
                rows={2}
                maxLength={500}
                value={form.seizureHistory}
                onChange={set("seizureHistory")}
              />
            </div>
            <div className="form-field full">
              <label htmlFor="h-notes">Outras condições importantes</label>
              <Textarea
                id="h-notes"
                rows={2}
                maxLength={1000}
                value={form.healthNotes}
                onChange={set("healthNotes")}
              />
            </div>
          </div>
          <div className="form-actions">
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit">Salvar</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function PackageSection({ student }: { student: Student }) {
  const { updateStudent } = useStudents();
  const { sessions } = useSessions();
  const { role } = useAuth();
  const canEdit = canEditPackage(role);
  const [hours, setHours] = useState(student.packageHours ? String(student.packageHours) : "");
  const balance = packageBalance(student.packageHours, sessions, student.id);
  return (
    <section className="detail-section">
      <h2>
        <Timer /> Pacote de horas
      </h2>
      {balance ? (
        <div className="package-balance">
          <strong>{formatHours(balance.remaining)}</strong>
          <span>
            restantes de {formatHours(balance.contracted)} · {formatHours(balance.used)} utilizadas
            (presenças confirmadas)
          </span>
          {balance.exceeded ? (
            <p className="ai-error" role="alert">
              Pacote esgotado: há mais horas realizadas do que contratadas.
            </p>
          ) : null}
        </div>
      ) : (
        <p className="profile-note">Sem pacote contratado.</p>
      )}
      {canEdit ? (
        <form
          className="mt-3 flex flex-wrap items-end gap-2 no-print"
          onSubmit={(e) => {
            e.preventDefault();
            const n = Number(hours.replace(",", "."));
            void updateStudent(student.id, {
              packageHours: Number.isFinite(n) && n > 0 ? Math.min(n, 500) : undefined,
            })
              .then(() => toast.success("Pacote salvo."))
              .catch((e: Error) => toast.error(e.message));
          }}
        >
          <div className="form-field">
            <label htmlFor="pkg-hours">Horas contratadas</label>
            <Input
              id="pkg-hours"
              inputMode="decimal"
              placeholder="ex.: 12 ou 24"
              className="w-32 bg-card"
              value={hours}
              onChange={(e) => setHours(e.target.value)}
            />
          </div>
          <Button type="submit" variant="outline">
            Salvar pacote
          </Button>
        </form>
      ) : (
        <p className="profile-note no-print">
          As horas contratadas são alteradas pela administração da clínica.
        </p>
      )}
    </section>
  );
}

export function EmergencyBadge({ student }: { student: Student }) {
  if (!hasHealthAlert(student) && !student.emergencyPhone) return null;
  return (
    <span className="emergency-badge">
      {hasHealthAlert(student) ? <AlertTriangle size={14} /> : <Phone size={14} />}
      {hasHealthAlert(student) ? "Atenção à saúde" : `Emergência: ${student.emergencyPhone}`}
    </span>
  );
}
