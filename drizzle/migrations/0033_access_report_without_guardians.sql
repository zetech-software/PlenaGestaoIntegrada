CREATE OR REPLACE FUNCTION public.access_report()
 RETURNS TABLE(user_id uuid, full_name text, email text, tenant_id uuid, tenant_name text, roles text[], logins_total integer, logins_30d integer, logins_today integer, last_login_at timestamp with time zone, last_seen_on date, seen_today boolean)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  with t as (select (now() AT TIME ZONE 'America/Sao_Paulo')::date as today)
  select p.id, p.full_name, p.email, p.tenant_id, tn.name,
    coalesce((select array_agg(r.role::text order by r.role::text) from public.user_roles r where r.user_id = p.id), '{}'),
    (select count(*) from public.access_events e where e.user_id = p.id and e.kind = 'login')::int,
    (select count(*) from public.access_events e, t where e.user_id = p.id and e.kind = 'login' and e.day > t.today - 30)::int,
    (select count(*) from public.access_events e, t where e.user_id = p.id and e.kind = 'login' and e.day = t.today)::int,
    (select max(e.at) from public.access_events e where e.user_id = p.id and e.kind = 'login'),
    (select max(e.day) from public.access_events e where e.user_id = p.id),
    exists (select 1 from public.access_events e, t where e.user_id = p.id and e.day = t.today)
  from public.profiles p left join public.tenants tn on tn.id = p.tenant_id
  where public.is_platform_operator()
    -- Responsáveis do Portal da Família não fazem parte da equipe dos clientes.
    and not (p.tenant_id is null and exists (select 1 from public.guardian_links l where l.user_id = p.id))
  order by tn.name nulls last, p.full_name
$function$;