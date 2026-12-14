ALTER POLICY "Operador vê clientes" ON public.tenants USING ((select public.is_platform_operator()) OR (id = (select public.current_tenant_id()) AND (select public.has_role((select auth.uid()), 'admin'))));
DROP POLICY "Administrador consulta própria clínica para renovar" ON public.tenants;
DO $$
DECLARE today date := (now() AT TIME ZONE 'America/Sao_Paulo')::date;
BEGIN
  IF public.tenant_period_is_valid(today, true) IS DISTINCT FROM true THEN RAISE EXCEPTION 'Last paid day must remain accessible'; END IF;
  IF public.tenant_period_is_valid(today + 1, true) IS DISTINCT FROM true THEN RAISE EXCEPTION 'Prepaid future must remain accessible'; END IF;
  IF public.tenant_period_is_valid(today - 1, true) IS DISTINCT FROM false THEN RAISE EXCEPTION 'Expired paid subscription must be denied'; END IF;
  IF public.tenant_period_is_valid(NULL, true) IS DISTINCT FROM false THEN RAISE EXCEPTION 'Live subscription without paid period must be denied'; END IF;
  IF public.tenant_period_is_valid(NULL, false) IS DISTINCT FROM true THEN RAISE EXCEPTION 'Legacy setup must be preserved'; END IF;
  IF public.tenant_period_is_valid(today - 1, false) IS DISTINCT FROM false THEN RAISE EXCEPTION 'Expired manual contract must be denied'; END IF;
  IF public.tenant_period_is_valid(today + 1, false) IS DISTINCT FROM true THEN RAISE EXCEPTION 'Valid trial must remain accessible'; END IF;
END $$;