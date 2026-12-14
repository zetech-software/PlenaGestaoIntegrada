CREATE TABLE public.clinical_templates (
  tenant_id uuid NOT NULL DEFAULT public.current_tenant_id() REFERENCES public.tenants(id) ON DELETE CASCADE,
  specialty text NOT NULL CHECK (char_length(specialty) BETWEEN 1 AND 80),
  kind text NOT NULL CHECK (kind IN ('anamnese', 'evolucao')),
  fields jsonb NOT NULL DEFAULT '[]'::jsonb
    CHECK (jsonb_typeof(fields) = 'array' AND octet_length(fields::text) <= 40000),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (tenant_id, specialty, kind)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.clinical_templates TO authenticated;
GRANT ALL ON public.clinical_templates TO service_role;
ALTER TABLE public.clinical_templates ENABLE ROW LEVEL SECURITY;

CREATE POLICY clinical_templates_tenant ON public.clinical_templates AS RESTRICTIVE FOR ALL TO authenticated
  USING (tenant_id = (select public.current_tenant_id()) AND (select public.tenant_is_active()))
  WITH CHECK (tenant_id = (select public.current_tenant_id()) AND (select public.tenant_is_active()));
CREATE POLICY clinical_templates_read ON public.clinical_templates FOR SELECT TO authenticated
  USING (true);
CREATE POLICY clinical_templates_insert ON public.clinical_templates FOR INSERT TO authenticated
  WITH CHECK ((select public.is_staff()));
CREATE POLICY clinical_templates_update ON public.clinical_templates FOR UPDATE TO authenticated
  USING ((select public.is_staff())) WITH CHECK ((select public.is_staff()));
CREATE POLICY clinical_templates_delete ON public.clinical_templates FOR DELETE TO authenticated
  USING ((select public.is_staff()));

CREATE TRIGGER clinical_templates_touch BEFORE UPDATE ON public.clinical_templates
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

ALTER TABLE public.anamneses
  ADD COLUMN template_answers jsonb NOT NULL DEFAULT '[]'::jsonb
  CHECK (jsonb_typeof(template_answers) = 'array' AND octet_length(template_answers::text) <= 60000);
ALTER TABLE public.record_entries
  ADD COLUMN template_answers jsonb NOT NULL DEFAULT '[]'::jsonb
  CHECK (jsonb_typeof(template_answers) = 'array' AND octet_length(template_answers::text) <= 60000);