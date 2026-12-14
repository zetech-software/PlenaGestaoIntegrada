import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, UserRound, School, Users, Check } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectTrigger,
  SelectContent,
  SelectItem,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useStudents } from "@/hooks/use-students";
import { clinicalToday } from "@/services/clinical-date";
import { MaskedInput } from "@/components/ui/masked-input";
import { cpfDigits, validateGuardianCpf } from "@/services/cpf";
import { DemoFooter } from "@/components/neuro/student-ui";
import type { StudentStatus } from "@/types/student";
export const Route = createFileRoute("/alunos/novo")({
  head: () => ({
    meta: [
      { title: "Novo aluno | Plena Gestão Integrada" },
      {
        name: "description",
        content:
          "Cadastro de alunos e responsáveis com acompanhamento pela Plena Gestão Integrada.",
      },
      { property: "og:title", content: "Novo aluno | Plena Gestão Integrada" },
      {
        property: "og:description",
        content: "Informações do aluno, da escola e do responsável para acompanhamento.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: NewStudent,
});
function Field({
  label,
  name,
  type = "text",
  required = false,
  placeholder = "",
}: {
  label: string;
  name: string;
  type?: string;
  required?: boolean;
  placeholder?: string;
}) {
  return (
    <div className="form-field">
      <label htmlFor={name}>
        {label}
        {required ? <span className="text-primary"> *</span> : null}
      </label>
      <Input
        id={name}
        name={name}
        type={type}
        required={required}
        placeholder={placeholder}
        maxLength={150}
        {...(type === "date" ? { max: clinicalToday(), min: "1990-01-01" } : {})}
      />
    </div>
  );
}
function NewStudent() {
  const { addStudent } = useStudents();
  const navigate = useNavigate();
  const [status, setStatus] = useState<StudentStatus>("Ativo");
  const [relationship, setRelationship] = useState("Mãe");
  const [submitting, setSubmitting] = useState(false);
  const [failed, setFailed] = useState(false);
  const [cpf, setCpf] = useState("");
  const [cpfError, setCpfError] = useState<string | null>(null);
  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const value = (name: string) => String(form.get(name) ?? "").trim();
    if (!value("name") || !value("guardian") || submitting) return;
    const cpfProblem = validateGuardianCpf(cpf);
    setCpfError(cpfProblem);
    if (cpfProblem) {
      document.getElementById("guardianCpf")?.focus();
      return;
    }
    setSubmitting(true);
    setFailed(false);
    try {
      const student = await addStudent({
        name: value("name"),
        birthDate: value("birthDate"),
        school: value("school"),
        grade: value("grade"),
        guardian: value("guardian"),
        relationship,
        guardianCpf: cpfDigits(cpf),
        phone: value("phone"),
        email: value("email"),
        notes: value("notes"),
        status,
      });
      await navigate({ to: "/alunos/$id", params: { id: student.id }, search: { created: true } });
    } catch {
      setFailed(true);
      setSubmitting(false);
    }
  }
  return (
    <main className="page">
      <Link to="/alunos" className="back-link">
        <ArrowLeft size={14} /> Voltar para alunos
      </Link>
      <div className="page-heading">
        <div>
          <h1>Novo aluno</h1>
          <p>O primeiro passo de uma nova jornada.</p>
        </div>
      </div>
      <form onSubmit={(event) => void onSubmit(event)}>
        <section className="form-section">
          <h2>
            <UserRound /> Dados do aluno
          </h2>
          <p>Informações de identificação · Campos com * são obrigatórios</p>
          <div className="form-grid">
            <Field
              label="Nome completo"
              name="name"
              required
              placeholder="Ex.: João Silva"
            />
            <Field label="Data de nascimento" name="birthDate" type="date" required />
            <div className="form-field">
              <label htmlFor="student-status">Status</label>
              <Select
                value={status}
                onValueChange={(value) => {
                  if (value === "Ativo" || value === "Em avaliação" || value === "Inativo")
                    setStatus(value);
                }}
              >
                <SelectTrigger id="student-status">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Ativo">Ativo</SelectItem>
                  <SelectItem value="Em avaliação">Em avaliação</SelectItem>
                  <SelectItem value="Inativo">Inativo</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </section>
        <section className="form-section">
          <h2>
            <School /> Informações escolares
          </h2>
          <p>O contexto escolar do aluno.</p>
          <div className="form-grid">
            <Field label="Escola" name="school" placeholder="Nome da escola" />
            <Field
              label="Série / Ano"
              name="grade"
              placeholder="Ex.: 3º ano do Ensino Fundamental"
            />
          </div>
        </section>
        <section className="form-section">
          <h2>
            <Users /> Responsável
          </h2>
          <p>Informações de contato do responsável.</p>
          <div className="form-grid">
            <Field
              label="Nome do responsável"
              name="guardian"
              required
              placeholder="Nome do responsável"
            />
            <div className="form-field">
              <label htmlFor="relationship">Parentesco</label>
              <Select value={relationship} onValueChange={setRelationship}>
                <SelectTrigger id="relationship">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {["Mãe", "Pai", "Avó / Avô", "Outro responsável"].map((value) => (
                    <SelectItem value={value} key={value}>
                      {value}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="form-field">
              <label htmlFor="guardianCpf">CPF do responsável (opcional)</label>
              <MaskedInput
                id="guardianCpf"
                mask="cpf"
                value={cpf}
                onValueChange={(v) => {
                  setCpf(v);
                  setCpfError(null);
                }}
                placeholder="000.000.000-00"
                autoComplete="off"
                aria-invalid={cpfError ? true : undefined}
                aria-describedby="guardianCpf-help"
              />
              <p
                id="guardianCpf-help"
                role={cpfError ? "alert" : undefined}
                className={`text-xs ${cpfError ? "text-destructive" : "text-muted-foreground"}`}
              >
                {cpfError ?? "Aparece no recibo de pagamento. Pode ficar em branco."}
              </p>
            </div>
            <Field label="Telefone" name="phone" type="tel" placeholder="(11) 00000-0000" />
            <Field label="E-mail" name="email" type="email" placeholder="responsavel@example.com" />
            <div className="form-field full">
              <label htmlFor="notes">Observações cadastrais</label>
              <Textarea
                name="notes"
                id="notes"
                className="bg-card"
                placeholder="Observações importantes para o cadastro."
                maxLength={1000}
              />
            </div>
          </div>
        </section>
        <div className="form-actions">
          <Button type="button" variant="outline" asChild>
            <Link to="/alunos">Cancelar</Link>
          </Button>
          {failed && (
            <p role="alert" className="text-sm text-destructive">
              Não foi possível cadastrar o aluno. Tente novamente.
            </p>
          )}
          <Button type="submit" disabled={submitting}>
            <Check /> Cadastrar aluno
          </Button>
        </div>
      </form>
      <DemoFooter />
    </main>
  );
}
