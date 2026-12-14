import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { ArrowDown, ArrowUp, ListChecks, Plus, RotateCcw, Save, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/hooks/use-auth";
import { templatesKey, useTemplates } from "@/hooks/use-templates";
import { resetTemplate, saveTemplate } from "@/services/template-cloud";
import {
  MAX_FIELDS,
  MAX_LABEL,
  cleanFields,
  resolveTemplate,
  validateTemplate,
} from "@/services/template-service";
import { specialties, type Specialty } from "@/types/record";
import {
  fieldTypeLabels,
  fieldTypes,
  templateKindLabels,
  templateKinds,
  type TemplateField,
  type TemplateFieldType,
  type TemplateKind,
} from "@/types/template";

export const Route = createFileRoute("/configuracoes/modelos")({
  head: () => ({
    meta: [
      { title: "Modelos por especialidade | Plena Gestão Integrada" },
      {
        name: "description",
        content:
          "Perguntas e opções dos modelos de anamnese e evolução de cada especialidade da clínica.",
      },
      { property: "og:title", content: "Modelos por especialidade | Plena Gestão Integrada" },
      {
        property: "og:description",
        content: "Modelos de anamnese e evolução configuráveis por clínica e especialidade.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: TemplatesPage,
});

const selectClass = "h-9 w-full rounded-md border border-input bg-background px-3 text-sm";

function TemplatesPage() {
  const { templates, isLoading, error } = useTemplates();
  const [specialty, setSpecialty] = useState<Specialty>("Neuropsicopedagogia");
  const [kind, setKind] = useState<TemplateKind>("anamnese");
  const [dirty, setDirtyState] = useState(false);
  // A mensagem fica aqui porque o editor é recriado quando o modelo salvo muda.
  const [feedback, setFeedback] = useState("");
  const setDirty = (value: boolean) => {
    setDirtyState(value);
    if (value) setFeedback("");
  };
  if (isLoading)
    return (
      <p className="text-muted-foreground" role="status">
        Carregando modelos…
      </p>
    );
  if (error)
    return (
      <p role="alert" className="text-destructive">
        Não foi possível carregar os modelos. Recarregue a página.
      </p>
    );
  const resolved = resolveTemplate(templates, specialty, kind);
  const own = templates.find((t) => t.specialty === specialty && t.kind === kind);
  const leave = () =>
    !dirty || window.confirm("Há alterações não salvas neste modelo. Deseja descartá-las?");
  return (
    <section className="max-w-4xl space-y-6">
      <div className="flex items-center gap-3">
        <ListChecks className="size-6 text-primary" />
        <h2 className="text-xl font-semibold">Modelos por especialidade</h2>
      </div>
      <p className="text-sm text-muted-foreground">
        Defina as perguntas que aparecem na anamnese e no registro de evolução de cada
        especialidade. Os registros já salvos guardam as perguntas como estavam no dia do
        preenchimento.
      </p>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <label className="space-y-1 text-sm font-medium">
          Especialidade
          <select
            className={selectClass}
            value={specialty}
            onChange={(e) => {
              if (!leave()) return;
              setDirty(false);
              setFeedback("");
              setSpecialty(e.target.value as Specialty);
            }}
          >
            {specialties.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>
        <div className="space-y-1 text-sm font-medium">
          <span>Modelo de</span>
          <div className="flex gap-2" role="group" aria-label="Tipo de modelo">
            {templateKinds.map((k) => (
              <Button
                key={k}
                type="button"
                variant={k === kind ? "default" : "outline"}
                aria-pressed={k === kind}
                onClick={() => {
                  if (k === kind || !leave()) return;
                  setDirty(false);
                  setFeedback("");
                  setKind(k);
                }}
              >
                {templateKindLabels[k]}
              </Button>
            ))}
          </div>
        </div>
      </div>
      <TemplateEditor
        key={`${specialty}|${kind}|${own?.updatedAt ?? "padrao"}`}
        specialty={specialty}
        kind={kind}
        initial={resolved.fields}
        custom={resolved.custom}
        onDirty={setDirty}
        feedback={feedback}
        onDone={setFeedback}
      />
    </section>
  );
}

function TemplateEditor({
  specialty,
  kind,
  initial,
  custom,
  onDirty,
  feedback,
  onDone,
}: {
  specialty: Specialty;
  kind: TemplateKind;
  initial: TemplateField[];
  custom: boolean;
  onDirty: (dirty: boolean) => void;
  feedback: string;
  onDone: (message: string) => void;
}) {
  const { session } = useAuth();
  const queryClient = useQueryClient();
  const [fields, setFields] = useState(initial);
  const [invalid, setInvalid] = useState("");
  const done = async (message: string) => {
    onDirty(false);
    setInvalid("");
    onDone(message);
    await queryClient.invalidateQueries({ queryKey: templatesKey(session?.user.id) });
  };
  const save = useMutation({
    mutationFn: (next: TemplateField[]) => saveTemplate(specialty, kind, next),
    onSuccess: () => done("Modelo salvo para esta clínica."),
    onError: (e) => setInvalid(e.message),
  });
  const reset = useMutation({
    mutationFn: () => resetTemplate(specialty, kind),
    onSuccess: () => done("Modelo padrão restaurado."),
    onError: (e) => setInvalid(e.message),
  });
  const change = (next: TemplateField[]) => {
    setFields(next);
    setInvalid("");
    onDirty(true);
  };
  const patch = (id: string, part: Partial<TemplateField>) =>
    change(fields.map((f) => (f.id === id ? { ...f, ...part } : f)));
  const move = (index: number, by: number) => {
    const next = [...fields];
    const a = next[index];
    const b = next[index + by];
    if (!a || !b) return;
    next[index] = b;
    next[index + by] = a;
    change(next);
  };
  const busy = save.isPending || reset.isPending;
  return (
    <form
      className="space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        const clean = cleanFields(fields);
        const problem = validateTemplate(clean);
        if (problem) {
          setInvalid(problem);
          return;
        }
        save.mutate(clean);
      }}
    >
      <p className="border-l-4 border-accent bg-muted p-3 text-sm">
        {custom
          ? "Modelo personalizado pela clínica."
          : "Modelo padrão da Plena. Ao salvar, ele passa a ser o modelo da sua clínica."}
      </p>
      {fields.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Nenhuma pergunta neste modelo. O formulário mostra só os campos comuns.
        </p>
      ) : null}
      <ol className="space-y-4">
        {fields.map((field, index) => (
          <li key={field.id} className="space-y-3 rounded-lg border bg-card p-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_180px]">
              <label className="space-y-1 text-sm font-medium">
                Pergunta {index + 1}
                <Input
                  maxLength={MAX_LABEL}
                  value={field.label}
                  onChange={(e) => patch(field.id, { label: e.target.value })}
                />
              </label>
              <label className="space-y-1 text-sm font-medium">
                Tipo de resposta
                <select
                  className={selectClass}
                  aria-label={`Tipo de resposta da pergunta ${index + 1}`}
                  value={field.type}
                  onChange={(e) => patch(field.id, { type: e.target.value as TemplateFieldType })}
                >
                  {fieldTypes.map((t) => (
                    <option key={t} value={t}>
                      {fieldTypeLabels[t]}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            {field.type !== "texto" ? (
              <label className="block space-y-1 text-sm font-medium">
                Opções (uma por linha)
                <Textarea
                  rows={Math.max(3, field.options.length + 1)}
                  aria-label={`Opções da pergunta ${index + 1}`}
                  value={field.options.join("\n")}
                  onChange={(e) => patch(field.id, { options: e.target.value.split("\n") })}
                />
              </label>
            ) : null}
            <div className="flex flex-wrap justify-end gap-1">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                disabled={index === 0}
                title="Mover para cima"
                aria-label={`Mover pergunta ${index + 1} para cima`}
                onClick={() => move(index, -1)}
              >
                <ArrowUp />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                disabled={index === fields.length - 1}
                title="Mover para baixo"
                aria-label={`Mover pergunta ${index + 1} para baixo`}
                onClick={() => move(index, 1)}
              >
                <ArrowDown />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                title="Remover pergunta"
                aria-label={`Remover pergunta ${index + 1}`}
                onClick={() => change(fields.filter((f) => f.id !== field.id))}
              >
                <Trash2 />
              </Button>
            </div>
          </li>
        ))}
      </ol>
      <Button
        type="button"
        variant="outline"
        disabled={fields.length >= MAX_FIELDS}
        onClick={() =>
          change([...fields, { id: crypto.randomUUID(), label: "", type: "texto", options: [] }])
        }
      >
        <Plus />
        Adicionar pergunta
      </Button>
      <footer className="flex flex-wrap items-center gap-3 border-t pt-5">
        <Button type="submit" disabled={busy}>
          <Save />
          {save.isPending ? "Salvando…" : "Salvar modelo"}
        </Button>
        {custom ? (
          <Button
            type="button"
            variant="outline"
            disabled={busy}
            onClick={() => {
              if (window.confirm("Restaurar o modelo padrão desta especialidade?")) reset.mutate();
            }}
          >
            <RotateCcw />
            Restaurar padrão
          </Button>
        ) : null}
        {feedback ? (
          <p role="status" className="text-sm text-primary">
            {feedback}
          </p>
        ) : null}
        {invalid ? (
          <p role="alert" className="text-sm text-destructive">
            {invalid}
          </p>
        ) : null}
      </footer>
    </form>
  );
}
