CREATE TABLE public.clinic_settings (
 tenant_id uuid PRIMARY KEY DEFAULT public.current_tenant_id() REFERENCES public.tenants(id),
 name text NOT NULL DEFAULT '',
 document text NOT NULL DEFAULT '',
 responsible text NOT NULL DEFAULT '',
 phone text NOT NULL DEFAULT '',
 email text NOT NULL DEFAULT '',
 address text NOT NULL DEFAULT '',
 city text NOT NULL DEFAULT '',
 updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.clinic_settings TO authenticated;
GRANT ALL ON public.clinic_settings TO service_role;
ALTER TABLE public.clinic_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY clinic_settings_read ON public.clinic_settings FOR SELECT TO authenticated
 USING (tenant_id = (select public.current_tenant_id()) AND (select public.tenant_is_active()) AND ((select public.is_staff()) OR (select public.has_role((select auth.uid()), 'terapeuta'))));
CREATE POLICY clinic_settings_insert ON public.clinic_settings FOR INSERT TO authenticated
 WITH CHECK (tenant_id = (select public.current_tenant_id()) AND (select public.is_staff()));
CREATE POLICY clinic_settings_update ON public.clinic_settings FOR UPDATE TO authenticated
 USING (tenant_id = (select public.current_tenant_id()) AND (select public.is_staff()))
 WITH CHECK (tenant_id = (select public.current_tenant_id()) AND (select public.is_staff()));
CREATE TRIGGER clinic_settings_touch_updated_at BEFORE UPDATE ON public.clinic_settings FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();