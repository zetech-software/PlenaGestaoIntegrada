CREATE TABLE public.access_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  tenant_id uuid REFERENCES public.tenants(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('login','acesso')),
  at timestamptz NOT NULL DEFAULT now(),
  day date NOT NULL DEFAULT ((now() AT TIME ZONE 'America/Sao_Paulo')::date)
);
GRANT ALL ON public.access_events TO service_role;
ALTER TABLE public.access_events ENABLE ROW LEVEL SECURITY;
CREATE INDEX access_events_user_at_idx ON public.access_events (user_id, at DESC);
CREATE INDEX access_events_tenant_idx ON public.access_events (tenant_id);
CREATE UNIQUE INDEX access_events_daily_idx ON public.access_events (user_id, day) WHERE kind = 'acesso';

CREATE OR REPLACE FUNCTION public.record_access(_login boolean)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
declare _uid uuid := auth.uid(); _tenant uuid;
  _today date := (now() AT TIME ZONE 'America/Sao_Paulo')::date;
begin
  if _uid is null or not exists (select 1 from public.profiles where id = _uid) then return; end if;
  select tenant_id into _tenant from public.profiles where id = _uid;
  insert into public.access_events(user_id, tenant_id, kind, day)
    values (_uid, _tenant, 'acesso', _today)
    on conflict (user_id, day) where kind = 'acesso' do nothing;
  -- Limite diário evita que alguém infle a própria contagem.
  if _login and (select count(*) from public.access_events
                 where user_id = _uid and kind = 'login' and day = _today) < 50 then
    insert into public.access_events(user_id, tenant_id, kind, day) values (_uid, _tenant, 'login', _today);
  end if;
end $$;

CREATE OR REPLACE FUNCTION public.access_report()
RETURNS TABLE(user_id uuid, full_name text, email text, tenant_id uuid, tenant_name text, roles text[],
  logins_total integer, logins_30d integer, logins_today integer, last_login_at timestamptz,
  last_seen_on date, seen_today boolean)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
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
     or (public.is_tenant_admin() and p.tenant_id = public.current_tenant_id())
  order by tn.name nulls last, p.full_name
$$;

REVOKE EXECUTE ON FUNCTION public.record_access(boolean), public.access_report() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.record_access(boolean), public.access_report() TO authenticated, service_role;