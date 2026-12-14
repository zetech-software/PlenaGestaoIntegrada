export const templateKinds = ["anamnese", "evolucao"] as const;
export type TemplateKind = (typeof templateKinds)[number];
export const templateKindLabels: Record<TemplateKind, string> = {
  anamnese: "Anamnese",
  evolucao: "Evolução",
};
export const fieldTypes = ["texto", "escolha", "multipla"] as const;
export type TemplateFieldType = (typeof fieldTypes)[number];
export const fieldTypeLabels: Record<TemplateFieldType, string> = {
  texto: "Texto livre",
  escolha: "Uma opção",
  multipla: "Várias opções",
};
export interface TemplateField {
  id: string;
  label: string;
  type: TemplateFieldType;
  options: string[];
}
/** Modelo que a clínica personalizou; sem ele, vale o modelo padrão da especialidade. */
export interface ClinicTemplate {
  specialty: string;
  kind: TemplateKind;
  fields: TemplateField[];
  updatedAt: string;
}
/** Resposta gravada com o texto da pergunta, para o histórico não mudar quando o modelo mudar. */
export interface TemplateAnswer {
  fieldId: string;
  label: string;
  values: string[];
}
export type AnswerValues = Record<string, string[]>;
