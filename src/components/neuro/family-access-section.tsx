import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { MessageCircle, Trash2, UsersRound } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/hooks/use-auth";
import { useAudit } from "@/hooks/use-audit";
import { useClinic } from "@/hooks/use-clinic";
import { createGuardianAccess } from "@/lib/family.functions";
import { whatsappLink } from "@/services/access-share";
import {
  listGuardians,
  portalAccessMessage,
  portalLoginUrl,
  removeGuardian,
} from "@/services/family-portal";
import { canManageFamilyAccess } from "@/services/permissions";
import type { Student } from "@/types/student";

function suggestPassword() {
  const alphabet = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return Array.from(
    crypto.getRandomValues(new Uint8Array(12)),
    (b) => alphabet[b % alphabet.length],
  ).join("");
}

/** Administração e clínica liberam ou retiram o acesso do responsável ao Portal da Família. */
export function FamilyAccessSection({ student }: { student: Student }) {
  const { role } = useAuth();
  const { log } = useAudit();
  const { clinic } = useClinic();
  const queryClient = useQueryClient();
  const create = useServerFn(createGuardianAccess);
  const allowed = canManageFamilyAccess(role);
  const key = ["guardians", student.id] as const;
  const guardians = useQuery({
    queryKey: key,
    queryFn: () => listGuardians(student.id),
    enabled: allowed,
  });
  const [form, setForm] = useState({
    fullName: student.guardian,
    email: student.email,
    password: "",
  });
  const [error, setError] = useState("");
  const [sent, setSent] = useState<{ message: string; reused: boolean } | null>(null);
  const add = useMutation({
    mutationFn: async () => {
      const result = await create({ data: { studentId: student.id, ...form } });
      if (result.error) throw new Error(result.error);
      return result;
    },
    onSuccess: async (result) => {
      log("editou", "aluno", student.id, "acesso ao Portal da Família liberado");
      setSent({
        reused: result.reused === true,
        message: portalAccessMessage({
          guardian: form.fullName,
          studentName: student.name,
          clinicName: clinic.name,
          email: form.email.trim().toLowerCase(),
          password: result.reused ? "a mesma que o responsável já usa" : form.password,
          loginUrl: portalLoginUrl(window.location.origin),
        }),
      });
      setForm({ fullName: "", email: "", password: "" });
      setError("");
      await queryClient.invalidateQueries({ queryKey: key });
    },
    onError: (e: Error) => setError(e.message),
  });
  const remove = useMutation({
    mutationFn: (userId: string) => removeGuardian(student.id, userId),
    onSuccess: async () => {
      log("editou", "aluno", student.id, "acesso ao Portal da Família removido");
      toast.success("Acesso removido.");
      await queryClient.invalidateQueries({ queryKey: key });
    },
    onError: (e: Error) => toast.error(e.message),
  });
  if (!allowed) return null;
  return (
    <section className="detail-section no-print" aria-labelledby="family-access-heading">
      <h2 id="family-access-heading">
        <UsersRound /> Portal da Família
      </h2>
      <p className="ai-intro">
        O responsável entra com e-mail e senha e vê só este aluno: próximos atendimentos, cobranças
        e recibos, o relatório para a família e o plano com as metas. O relatório só aparece com o
        consentimento de tratamento de dados vigente.
      </p>
      {guardians.isPending ? (
        <p role="status">Carregando acessos...</p>
      ) : guardians.error ? (
        <p role="alert" className="ai-error">
          {guardians.error.message}
        </p>
      ) : guardians.data.length === 0 ? (
        <p className="profile-note">Nenhum responsável com acesso ao portal.</p>
      ) : (
        <ul className="grid gap-2">
          {guardians.data.map((g) => (
            <li
              key={g.userId}
              className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-xl border bg-card px-3 py-2"
            >
              <div className="min-w-0">
                <strong className="block truncate">{g.fullName || "Responsável"}</strong>
                <span className="block truncate text-sm text-muted-foreground">{g.email}</span>
              </div>
              <Button
                variant="ghost"
                size="sm"
                disabled={remove.isPending}
                aria-label={`Remover acesso de ${g.email}`}
                onClick={() => {
                  if (window.confirm(`Remover o acesso de ${g.email} ao portal deste aluno?`))
                    remove.mutate(g.userId);
                }}
              >
                <Trash2 /> Remover
              </Button>
            </li>
          ))}
        </ul>
      )}
      {sent ? (
        <div className="mt-3 rounded-xl border bg-muted p-4" role="status">
          <p className="font-semibold">
            {sent.reused
              ? "Acesso liberado. Este responsável já tinha conta no portal e continua com a mesma senha."
              : "Acesso criado. Envie os dados abaixo ao responsável — a senha não será mostrada de novo."}
          </p>
          <pre className="mt-2 whitespace-pre-wrap break-words font-sans text-sm">
            {sent.message}
          </pre>
          <div className="mt-2 flex flex-wrap gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                void navigator.clipboard
                  .writeText(sent.message)
                  .then(() => toast.success("Mensagem copiada."))
              }
            >
              Copiar mensagem
            </Button>
            {student.phone.replace(/\D/g, "").length >= 10 ? (
              <Button variant="outline" size="sm" asChild>
                <a
                  href={whatsappLink(student.phone, sent.message)}
                  target="_blank"
                  rel="noreferrer"
                >
                  <MessageCircle /> Enviar por WhatsApp
                </a>
              </Button>
            ) : null}
            <Button variant="ghost" size="sm" onClick={() => setSent(null)}>
              Fechar
            </Button>
          </div>
        </div>
      ) : null}
      <form
        className="mt-4 grid gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (!add.isPending) add.mutate();
        }}
      >
        <div className="form-grid">
          <div className="form-field">
            <label htmlFor="fa-name">Nome do responsável</label>
            <Input
              id="fa-name"
              required
              minLength={2}
              maxLength={120}
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
            />
          </div>
          <div className="form-field">
            <label htmlFor="fa-email">E-mail do responsável</label>
            <Input
              id="fa-email"
              type="email"
              required
              maxLength={255}
              autoComplete="off"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </div>
          <div className="form-field">
            <label htmlFor="fa-pass">Senha de entrada</label>
            <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
              <Input
                id="fa-pass"
                minLength={8}
                maxLength={72}
                aria-describedby="fa-pass-help"
                autoComplete="off"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
              />
              <Button
                type="button"
                variant="outline"
                onClick={() => setForm({ ...form, password: suggestPassword() })}
              >
                Gerar
              </Button>
            </div>
            <p id="fa-pass-help" className="text-xs text-muted-foreground">
              Se o responsável já usa o portal por outro filho, deixe em branco: ele continua com a
              própria senha.
            </p>
          </div>
        </div>
        {error ? (
          <p role="alert" className="ai-error">
            {error}
          </p>
        ) : null}
        <div>
          <Button type="submit" disabled={add.isPending}>
            {add.isPending ? "Liberando..." : "Liberar acesso ao portal"}
          </Button>
        </div>
      </form>
    </section>
  );
}
