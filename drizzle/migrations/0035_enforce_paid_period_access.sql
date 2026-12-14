CREATE OR REPLACE FUNCTION public.tenant_period_is_valid(_valid_until date, _requires_payment boolean)
RETURNS boolean LANGUAGE sql STABLE SET search_path = public AS $$
  SELECT CASE WHEN _valid_until IS NULL THEN NOT coalesce(_requires_payment, false)
    ELSE _valid_until >= (now() AT TIME ZONE 'America/Sao_Paulo')::date END
$$;
REVOKE ALL ON FUNCTION public.tenant_period_is_valid(date, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.tenant_period_is_valid(date, boolean) TO authenticated, service_role;
CREATE OR REPLACE FUNCTION public.tenant_is_active()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.tenants t
    WHERE t.id = public.current_tenant_id() AND t.status <> 'Suspenso'
      AND public.tenant_period_is_valid(t.valid_until, t.subscription_env = 'live'))
$$;
CREATE OR REPLACE FUNCTION public.extend_tenant_paid_period(_tenant_id uuid, _period_end date)
RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  UPDATE public.tenants SET valid_until = greatest(valid_until, _period_end)
  WHERE id = _tenant_id AND _period_end IS NOT NULL
$$;
REVOKE ALL ON FUNCTION public.extend_tenant_paid_period(uuid, date) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.extend_tenant_paid_period(uuid, date) TO service_role;
DO $$
DECLARE definition text;
BEGIN
  definition := pg_get_functiondef('public.family_portal()'::regprocedure);
  IF position('and t.status <> ''Suspenso''' in definition) = 0 THEN
    RAISE EXCEPTION 'Expected family portal clinic guard not found';
  END IF;
  definition := replace(definition, 'and t.status <> ''Suspenso''',
    'and t.status <> ''Suspenso'' and public.tenant_period_is_valid(t.valid_until, t.subscription_env = ''live'')');
  EXECUTE definition;
END $$;