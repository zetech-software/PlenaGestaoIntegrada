CREATE TABLE public.guardian_links (
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  tenant_id uuid NOT NULL REFERENCES public.tenants(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, student_id)
);
CREATE INDEX guardian_links_student_idx ON public.guardian_links (student_id);
CREATE INDEX guardian_links_tenant_idx ON public.guardian_links (tenant_id);

GRANT SELECT, DELETE ON public.guardian_links TO authenticated;
GRANT ALL ON public.guardian_links TO service_role;
ALTER TABLE public.guardian_links ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Responsável vê os próprios vínculos; equipe vê os da clínica"
  ON public.guardian_links FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid())
         OR (tenant_id = (SELECT public.current_tenant_id()) AND (SELECT public.is_staff())));
CREATE POLICY "Equipe remove acesso da própria clínica"
  ON public.guardian_links FOR DELETE TO authenticated
  USING (tenant_id = (SELECT public.current_tenant_id()) AND (SELECT public.is_staff()));

CREATE OR REPLACE FUNCTION public.guard_guardian_link()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
begin
  if not exists (select 1 from public.students s where s.id = new.student_id and s.tenant_id = new.tenant_id) then
    raise exception 'Aluno não pertence a esta clínica';
  end if;
  if exists (select 1 from public.profiles p where p.id = new.user_id and p.tenant_id is not null)
     or exists (select 1 from public.user_roles r where r.user_id = new.user_id) then
    raise exception 'Conta da equipe não pode ser vinculada como responsável';
  end if;
  perform 1 from public.students where id = new.student_id for update;
  if (select count(*) from public.guardian_links where student_id = new.student_id) >= 4 then
    raise exception 'Este aluno já tem 4 responsáveis com acesso ao portal';
  end if;
  return new;
end $$;
CREATE TRIGGER guardian_links_guard BEFORE INSERT ON public.guardian_links
  FOR EACH ROW EXECUTE FUNCTION public.guard_guardian_link();

CREATE OR REPLACE FUNCTION public.student_guardians(_student_id uuid)
RETURNS TABLE(user_id uuid, full_name text, email text, created_at timestamptz)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  select p.id, p.full_name, p.email, l.created_at
  from public.guardian_links l join public.profiles p on p.id = l.user_id
  where l.student_id = _student_id
    and l.tenant_id = public.current_tenant_id()
    and public.is_staff() and public.can_see_student(_student_id)
  order by l.created_at
$$;
REVOKE EXECUTE ON FUNCTION public.student_guardians(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.student_guardians(uuid) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.family_portal()
RETURNS jsonb
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  with today as (select (now() AT TIME ZONE 'America/Sao_Paulo')::date as d)
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', s.id,
    'name', s.name,
    'guardian', s.guardian,
    'guardian_cpf', s.guardian_cpf,
    'birth_date', s.birth_date,
    'school', s.school,
    'grade', s.grade,
    'clinic', jsonb_build_object(
      'name', coalesce(nullif(c.name, ''), t.name),
      'document', coalesce(c.document, ''),
      'responsible', coalesce(c.responsible, ''),
      'phone', coalesce(c.phone, ''),
      'email', coalesce(c.email, ''),
      'address', coalesce(c.address, ''),
      'city', coalesce(c.city, '')),
    'sessions', coalesce((
      select jsonb_agg(x.j order by x.date, x.start) from (
        select se.date, se.start, jsonb_build_object(
          'id', se.id, 'date', se.date, 'start', to_char(se.start, 'HH24:MI'),
          'duration', se.duration, 'type', se.type, 'status', se.status,
          'therapist', coalesce((select p.full_name from public.profiles p where p.id = se.therapist_id), '')) as j
        from public.sessions se, today
        where se.student_id = s.id and se.date >= today.d and se.status in ('Pendente', 'Confirmado')
        order by se.date, se.start limit 30) x), '[]'::jsonb),
    'charges', coalesce((
      select jsonb_agg(x.j order by x.due_date desc) from (
        select ch.due_date, jsonb_build_object(
          'id', ch.id, 'description', ch.description, 'amount_cents', ch.amount_cents,
          'due_date', ch.due_date, 'status', ch.status, 'paid_on', ch.paid_on, 'method', ch.method) as j
        from public.charges ch
        where ch.student_id = s.id and ch.status <> 'Cancelado'
        order by ch.due_date desc limit 100) x), '[]'::jsonb),
    'plans', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', pl.id, 'kind', pl.kind, 'title', pl.title, 'specialty', pl.specialty,
        'start_date', pl.start_date, 'review_date', pl.review_date, 'status', pl.status, 'summary', pl.summary,
        'goals', coalesce((
          select jsonb_agg(jsonb_build_object(
            'id', g.id, 'description', g.description, 'deadline', g.deadline, 'progress', g.progress)
            order by g.position)
          from public.plan_goals g where g.plan_id = pl.id), '[]'::jsonb))
        order by pl.start_date desc)
      from public.intervention_plans pl
      where pl.student_id = s.id and pl.status <> 'Rascunho'), '[]'::jsonb),
    'report_allowed', cons.ok,
    'records', case when cons.ok then coalesce((
      select jsonb_agg(x.j order by x.date) from (
        select r.date, jsonb_build_object(
          'id', r.id, 'date', r.date, 'specialty', r.specialty, 'objectives', r.objectives,
          'activities', r.activities, 'observations', r.observations, 'evolution', r.evolution,
          'next_steps', r.next_steps, 'template_answers', r.template_answers) as j
        from public.record_entries r
        where r.student_id = s.id
        order by r.date desc limit 200) x), '[]'::jsonb) else '[]'::jsonb end
  ) order by s.name), '[]'::jsonb)
  from public.guardian_links l
  join public.students s on s.id = l.student_id and s.tenant_id = l.tenant_id
  join public.tenants t on t.id = s.tenant_id and t.status <> 'Suspenso'
  left join public.clinic_settings c on c.tenant_id = t.id
  cross join lateral (
    select exists (select 1 from public.consents k
                   where k.student_id = s.id and k.purpose = 'tratamento' and k.revoked_on is null) as ok) cons
  where l.user_id = auth.uid()
$$;
REVOKE EXECUTE ON FUNCTION public.family_portal() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.family_portal() TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.record_access(_login boolean)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare _uid uuid := auth.uid(); _tenant uuid;
  _today date := (now() AT TIME ZONE 'America/Sao_Paulo')::date;
begin
  if _uid is null or not exists (select 1 from public.profiles where id = _uid) then return; end if;
  select tenant_id into _tenant from public.profiles where id = _uid;
  -- Responsáveis do Portal da Família não entram no acompanhamento de acessos da equipe.
  if _tenant is null and exists (select 1 from public.guardian_links where user_id = _uid) then return; end if;
  insert into public.access_events(user_id, tenant_id, kind, day)
    values (_uid, _tenant, 'acesso', _today)
    on conflict (user_id, day) where kind = 'acesso' do nothing;
  -- Limite diário evita que alguém infle a própria contagem.
  if _login and (select count(*) from public.access_events
                 where user_id = _uid and kind = 'login' and day = _today) < 50 then
    insert into public.access_events(user_id, tenant_id, kind, day) values (_uid, _tenant, 'login', _today);
  end if;
end $function$;