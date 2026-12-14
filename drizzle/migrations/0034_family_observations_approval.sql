ALTER TABLE public.record_entries ADD COLUMN family_observations boolean NOT NULL DEFAULT false;
COMMENT ON COLUMN public.record_entries.family_observations IS 'Clínica aprovou mostrar as observações desta sessão no Portal da Família.';

CREATE OR REPLACE FUNCTION public.guard_family_observations()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
begin
  if tg_op = 'INSERT' then
    -- Toda sessão nasce sem aprovação; a liberação é um ato separado da clínica.
    if auth.uid() is not null then new.family_observations := false; end if;
    return new;
  end if;
  if new.family_observations is distinct from old.family_observations
     and auth.uid() is not null and not public.is_staff() then
    raise exception 'Somente a administração da clínica libera observações para a família'
      using errcode = '42501';
  end if;
  -- Texto alterado depois da aprovação precisa ser aprovado de novo.
  if new.observations is distinct from old.observations then
    new.family_observations := false;
  end if;
  if btrim(new.observations) = '' then new.family_observations := false; end if;
  return new;
end $$;
CREATE TRIGGER record_entries_guard_family_observations
  BEFORE INSERT OR UPDATE ON public.record_entries
  FOR EACH ROW EXECUTE FUNCTION public.guard_family_observations();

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
          'activities', r.activities,
          'observations', case when r.family_observations then r.observations else '' end, 'evolution', r.evolution,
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
