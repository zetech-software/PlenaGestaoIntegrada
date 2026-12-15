-- Run only in an empty, isolated PostgreSQL test database, never in Cloud.
-- psql -v ON_ERROR_STOP=1 -f docs/rls/schedule-block-access.sql
BEGIN;
CREATE ROLE authenticated;
CREATE SCHEMA auth;
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$
  SELECT nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
$$;
CREATE TYPE public.app_role AS ENUM ('admin', 'clinica', 'terapeuta', 'plataforma');
CREATE TABLE public.profiles(id uuid PRIMARY KEY, tenant_id uuid);
CREATE TABLE public.user_roles(user_id uuid, role public.app_role);
CREATE TABLE public.tenants(id uuid PRIMARY KEY, active boolean);
CREATE TABLE public.schedule_blocks(id int PRIMARY KEY, tenant_id uuid, therapist_id uuid);
CREATE FUNCTION public.has_role(_user_id uuid, _role public.app_role) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
  SELECT _user_id=auth.uid() AND EXISTS (
    SELECT 1 FROM public.user_roles WHERE user_id=_user_id AND role=_role)
$$;
CREATE FUNCTION public.current_tenant_id() RETURNS uuid
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
  SELECT CASE WHEN public.has_role(auth.uid(),'plataforma') THEN NULL
    ELSE (SELECT tenant_id FROM public.profiles WHERE id=auth.uid()) END
$$;
-- This fixture isolates the role gate; existing paid-period tests cover activity.
CREATE FUNCTION public.tenant_is_active() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
  SELECT EXISTS (SELECT 1 FROM public.tenants WHERE id=public.current_tenant_id() AND active)
$$;
CREATE FUNCTION public.is_staff() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
  SELECT (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'clinica'))
    AND public.current_tenant_id() IS NOT NULL AND public.tenant_is_active()
$$;
GRANT USAGE ON SCHEMA public,auth TO authenticated;
GRANT SELECT,INSERT,DELETE ON public.schedule_blocks TO authenticated;
ALTER TABLE public.schedule_blocks ENABLE ROW LEVEL SECURITY;
CREATE POLICY blocks_tenant ON public.schedule_blocks AS RESTRICTIVE FOR ALL TO authenticated
  USING (tenant_id=public.current_tenant_id() AND public.tenant_is_active())
  WITH CHECK (tenant_id=public.current_tenant_id() AND public.tenant_is_active());
CREATE POLICY blocks_read ON public.schedule_blocks FOR SELECT TO authenticated USING (public.tenant_is_active());
CREATE POLICY blocks_create ON public.schedule_blocks FOR INSERT TO authenticated WITH CHECK (public.is_staff() OR therapist_id=auth.uid());
CREATE POLICY blocks_delete ON public.schedule_blocks FOR DELETE TO authenticated USING (public.is_staff() OR therapist_id=auth.uid());
\ir ../../drizzle/migrations/0038_require_current_role_for_schedule_blocks.sql
\ir ../../drizzle/migrations/0039_cache_schedule_block_role_checks.sql
INSERT INTO public.tenants VALUES
  ('00000000-0000-4000-8000-000000000001',true),
  ('00000000-0000-4000-8000-000000000002',true);
INSERT INTO public.profiles VALUES
  ('00000000-0000-4000-8000-000000000011','00000000-0000-4000-8000-000000000001'),
  ('00000000-0000-4000-8000-000000000012','00000000-0000-4000-8000-000000000001'),
  ('00000000-0000-4000-8000-000000000013','00000000-0000-4000-8000-000000000001'),
  ('00000000-0000-4000-8000-000000000014','00000000-0000-4000-8000-000000000001'),
  ('00000000-0000-4000-8000-000000000015','00000000-0000-4000-8000-000000000002');
INSERT INTO public.user_roles VALUES
  ('00000000-0000-4000-8000-000000000011','admin'),
  ('00000000-0000-4000-8000-000000000012','clinica'),
  ('00000000-0000-4000-8000-000000000013','terapeuta'),
  ('00000000-0000-4000-8000-000000000014','plataforma'),
  ('00000000-0000-4000-8000-000000000015','terapeuta');
INSERT INTO public.schedule_blocks VALUES
  (1,'00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000013'),
  (2,'00000000-0000-4000-8000-000000000002','00000000-0000-4000-8000-000000000015');
SET LOCAL ROLE authenticated;
DO $$ DECLARE uid uuid; BEGIN
  FOREACH uid IN ARRAY ARRAY[
    '00000000-0000-4000-8000-000000000011'::uuid,
    '00000000-0000-4000-8000-000000000012'::uuid,
    '00000000-0000-4000-8000-000000000013'::uuid,
    '00000000-0000-4000-8000-000000000015'::uuid] LOOP
    PERFORM set_config('request.jwt.claim.sub',uid::text,true);
    IF (SELECT count(*) FROM public.schedule_blocks) <> 1 THEN RAISE EXCEPTION 'Active clinic role lost tenant-scoped access'; END IF;
  END LOOP;
  PERFORM set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000014',true);
  IF EXISTS(SELECT 1 FROM public.schedule_blocks) THEN RAISE EXCEPTION 'Operator sees clinical blocks'; END IF;
  PERFORM set_config('request.jwt.claim.sub','',true);
  IF EXISTS(SELECT 1 FROM public.schedule_blocks) THEN RAISE EXCEPTION 'Missing identity sees blocks'; END IF;
END $$;
RESET ROLE;
-- Revoke all three clinical roles, retaining profiles and the same identity/session.
DELETE FROM public.user_roles WHERE role IN ('admin','clinica','terapeuta');
SET LOCAL ROLE authenticated;
DO $$ DECLARE uid uuid; n int; BEGIN
  FOREACH uid IN ARRAY ARRAY[
    '00000000-0000-4000-8000-000000000011'::uuid,
    '00000000-0000-4000-8000-000000000012'::uuid,
    '00000000-0000-4000-8000-000000000013'::uuid] LOOP
    PERFORM set_config('request.jwt.claim.sub',uid::text,true);
    IF EXISTS(SELECT 1 FROM public.schedule_blocks) THEN RAISE EXCEPTION 'Removed role retains read access'; END IF;
    DELETE FROM public.schedule_blocks;
    GET DIAGNOSTICS n=ROW_COUNT;
    IF n<>0 THEN RAISE EXCEPTION 'Removed role retains delete access'; END IF;
    BEGIN
      INSERT INTO public.schedule_blocks VALUES (3,'00000000-0000-4000-8000-000000000001',uid);
      RAISE EXCEPTION 'Removed role retains insert access';
    EXCEPTION WHEN insufficient_privilege THEN NULL;
    END;
  END LOOP;
END $$;
RESET ROLE;
DO $$ BEGIN
  IF (SELECT count(*) FROM public.schedule_blocks)<>2 THEN RAISE EXCEPTION 'Existing blocks changed'; END IF;
END $$;
ROLLBACK;
\echo 'PASS: current roles, clinic isolation, operator exclusion, immediate read/write revocation, unchanged blocks'