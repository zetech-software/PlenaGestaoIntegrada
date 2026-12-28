import type { AnswerValues, TemplateAnswer, TemplateField } from "@/types/template";
import { TextField } from "@/components/neuro/record-ui";

/** Perguntas do modelo da especialidade, dentro de um formulário de anamnese ou de sessão. */
export function TemplateFields({
  idPrefix,
  fields,
  values,
  onChange,
}: {
  idPrefix: string;
  fields: TemplateField[];
  values: AnswerValues;
  onChange: (fieldId: string, values: string[]) => void;
}) {
  return (
    <>
      {fields.map((f) => {
        const current = values[f.id] ?? [];
        if (f.type === "texto")
          return (
            <TextField
              key={f.id}
              id={`${idPrefix}-${f.id}`}
              label={f.label}
              value={current[0] ?? ""}
              onChange={(v) => onChange(f.id, [v])}
            />
          );
        const toggle = (option: string) => {
          if (current.includes(option))
            onChange(
              f.id,
              current.filter((o) => o !== option),
            );
          else onChange(f.id, f.type === "escolha" ? [option] : [...current, option]);
        };
        return (
          <div key={f.id} className="form-field full" role="group" aria-label={f.label}>
            <label>
              {f.label}
              <span className="font-normal text-muted-foreground">
                {f.type === "escolha" ? " · escolha uma" : " · escolha quantas quiser"}
              </span>
            </label>
            <div className="flex flex-wrap gap-2">
              {f.options.map((option) => {
                const on = current.includes(option);
                return (
                  <button
                    key={option}
                    type="button"
                    aria-pressed={on}
                    onClick={() => toggle(option)}
                    className={`rounded-full border px-3 py-1.5 text-sm transition-colors ${
                      on
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-input bg-card text-foreground hover:bg-muted"
                    }`}
                  >
                    {option}
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </>
  );
}

/** Respostas gravadas, para uso dentro de uma lista `dl.details`. */
export function TemplateAnswersList({ answers }: { answers: TemplateAnswer[] }) {
  return (
    <>
      {answers.map((a) => (
        <div key={a.fieldId}>
          <dt>{a.label}</dt>
          <dd>{a.values.join(", ")}</dd>
        </div>
      ))}
    </>
  );
}
