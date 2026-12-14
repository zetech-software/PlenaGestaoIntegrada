import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import type { ClinicTemplate, TemplateField, TemplateKind } from "@/types/template";
import { cleanFields, parseFields, validateTemplate } from "./template-service";

/** Modelos personalizados da clínica de quem está conectado (a regra de acesso separa por clínica). */
export async function listTemplates(): Promise<ClinicTemplate[]> {
  const { data, error } = await supabase
    .from("clinical_templates")
    .select("specialty, kind, fields, updated_at");
  if (error) throw error;
  return (data ?? []).map((r) => ({
    specialty: r.specialty,
    kind: r.kind as TemplateKind,
    fields: parseFields(r.fields),
    updatedAt: r.updated_at,
  }));
}
export async function saveTemplate(specialty: string, kind: TemplateKind, fields: TemplateField[]) {
  const clean = cleanFields(fields);
  const problem = validateTemplate(clean);
  if (problem) throw new Error(problem);
  const { error } = await supabase
    .from("clinical_templates")
    .upsert(
      { specialty, kind, fields: clean as unknown as NonNullable<Json> },
      { onConflict: "tenant_id,specialty,kind" },
    );
  if (error) throw new Error("Não foi possível salvar o modelo. Tente novamente.");
}
/** Volta ao modelo padrão da especialidade. */
export async function resetTemplate(specialty: string, kind: TemplateKind) {
  const { error } = await supabase
    .from("clinical_templates")
    .delete()
    .eq("specialty", specialty)
    .eq("kind", kind);
  if (error) throw new Error("Não foi possível restaurar o modelo padrão. Tente novamente.");
}
