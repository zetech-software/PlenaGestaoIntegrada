import { defaultTemplates } from "@/data/default-templates";
import { specialties, type Specialty } from "@/types/record";
import {
  fieldTypes,
  type AnswerValues,
  type ClinicTemplate,
  type TemplateAnswer,
  type TemplateField,
  type TemplateFieldType,
  type TemplateKind,
} from "@/types/template";

export const MAX_FIELDS = 20;
export const MAX_OPTIONS = 20;
export const MAX_LABEL = 120;
export const MAX_OPTION = 80;
export const MAX_ANSWER = 2000;

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);
const strings = (v: unknown) =>
  Array.isArray(v) ? v.filter((s): s is string => typeof s === "string") : [];

/** Lê o que veio do banco sem confiar no formato. */
export function parseFields(json: unknown): TemplateField[] {
  if (!Array.isArray(json)) return [];
  return json.flatMap((item) => {
    if (!isRecord(item)) return [];
    const id = item["id"];
    const label = item["label"];
    const type = item["type"];
    if (typeof id !== "string" || typeof label !== "string") return [];
    if (!fieldTypes.includes(type as TemplateFieldType)) return [];
    return [{ id, label, type: type as TemplateFieldType, options: strings(item["options"]) }];
  });
}
export function parseAnswers(json: unknown): TemplateAnswer[] {
  if (!Array.isArray(json)) return [];
  return json.flatMap((item) => {
    if (!isRecord(item)) return [];
    const fieldId = item["fieldId"];
    const label = item["label"];
    if (typeof fieldId !== "string" || typeof label !== "string") return [];
    return [{ fieldId, label, values: strings(item["values"]) }];
  });
}

/** Apara textos e descarta opções vazias; campo de texto não guarda opções. */
export function cleanFields(fields: TemplateField[]): TemplateField[] {
  return fields.map((f) => ({
    id: f.id,
    label: f.label.trim(),
    type: f.type,
    options: f.type === "texto" ? [] : f.options.map((o) => o.trim()).filter(Boolean),
  }));
}

/** Confere um modelo já limpo. Retorna a mensagem de erro ou null. */
export function validateTemplate(fields: TemplateField[]): string | null {
  if (fields.length > MAX_FIELDS) return `Use no máximo ${MAX_FIELDS} perguntas por modelo.`;
  const labels = new Set<string>();
  for (const [i, f] of fields.entries()) {
    const n = i + 1;
    if (f.label.length < 2) return `Escreva a pergunta ${n}.`;
    if (f.label.length > MAX_LABEL)
      return `A pergunta ${n} deve ter no máximo ${MAX_LABEL} caracteres.`;
    const key = f.label.toLocaleLowerCase("pt-BR");
    if (labels.has(key)) return `A pergunta "${f.label}" está repetida.`;
    labels.add(key);
    if (f.type === "texto") continue;
    if (f.options.length < 2) return `Informe pelo menos 2 opções em "${f.label}".`;
    if (f.options.length > MAX_OPTIONS)
      return `Use no máximo ${MAX_OPTIONS} opções em "${f.label}".`;
    if (f.options.some((o) => o.length > MAX_OPTION))
      return `Cada opção de "${f.label}" deve ter no máximo ${MAX_OPTION} caracteres.`;
    if (new Set(f.options.map((o) => o.toLocaleLowerCase("pt-BR"))).size !== f.options.length)
      return `Há opções repetidas em "${f.label}".`;
  }
  return null;
}

/** O modelo da clínica vale no lugar do padrão, mesmo quando ela deixou a lista vazia. */
export function resolveTemplate(
  saved: ClinicTemplate[],
  specialty: string,
  kind: TemplateKind,
): { fields: TemplateField[]; custom: boolean } {
  const own = saved.find((s) => s.specialty === specialty && s.kind === kind);
  if (own) return { fields: own.fields, custom: true };
  const known = specialties.includes(specialty as Specialty)
    ? defaultTemplates[specialty as Specialty][kind]
    : [];
  return { fields: known.map((f) => ({ ...f, options: [...f.options] })), custom: false };
}

export function valuesFromAnswers(answers: TemplateAnswer[]): AnswerValues {
  return Object.fromEntries(answers.map((a) => [a.fieldId, [...a.values]]));
}

export function validateAnswers(fields: TemplateField[], values: AnswerValues): string | null {
  for (const f of fields) {
    if (f.type !== "texto") continue;
    if ((values[f.id]?.[0] ?? "").length > MAX_ANSWER)
      return `A resposta de "${f.label}" deve ter no máximo ${MAX_ANSWER} caracteres.`;
  }
  return null;
}

/**
 * Monta o que será gravado: só respostas preenchidas e, nas perguntas de escolha, só opções do modelo.
 * Respostas antigas de perguntas que saíram do modelo são mantidas, para não apagar histórico.
 */
export function collectAnswers(
  fields: TemplateField[],
  values: AnswerValues,
  previous: TemplateAnswer[] = [],
): TemplateAnswer[] {
  const current = fields.flatMap((f): TemplateAnswer[] => {
    const raw = values[f.id] ?? [];
    let picked: string[];
    if (f.type === "texto") picked = [(raw[0] ?? "").trim()].filter(Boolean);
    else {
      const allowed = f.options.filter((o) => raw.includes(o));
      picked = f.type === "escolha" ? allowed.slice(0, 1) : allowed;
    }
    return picked.length ? [{ fieldId: f.id, label: f.label, values: picked }] : [];
  });
  const ids = new Set(fields.map((f) => f.id));
  return [...current, ...previous.filter((a) => !ids.has(a.fieldId) && a.values.length > 0)];
}

/** Respostas gravadas cujas perguntas não estão mais no modelo em uso. */
export function orphanAnswers(fields: TemplateField[], answers: TemplateAnswer[]) {
  const ids = new Set(fields.map((f) => f.id));
  return answers.filter((a) => !ids.has(a.fieldId) && a.values.length > 0);
}
