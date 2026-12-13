-- Plano e metas gravados juntos (as regras de acesso de quem chama continuam valendo)
create or replace function public.create_intervention_plan(_plan jsonb, _goals jsonb)
returns uuid language plpgsql set search_path = public as $$
declare _id uuid;
begin
  if jsonb_typeof(_goals) <> 'array' or jsonb_array_length(_goals) = 0 or jsonb_array_length(_goals) > 8 then
    raise exception 'O plano deve ter de 1 a 8 metas';
  end if;
  insert into public.intervention_plans (student_id, kind, title, specialty, start_date, review_date, status, summary)
  values ((_plan->>'student_id')::uuid, _plan->>'kind', _plan->>'title', _plan->>'specialty',
          (_plan->>'start_date')::date, (_plan->>'review_date')::date,
          coalesce(_plan->>'status', 'Rascunho'), coalesce(_plan->>'summary', ''))
  returning id into _id;
  insert into public.plan_goals (plan_id, description, strategy, deadline, position)
  select _id, g.value->>'description', coalesce(g.value->>'strategy', ''), (g.value->>'deadline')::date, (g.ordinality - 1)::int
  from jsonb_array_elements(_goals) with ordinality as g(value, ordinality);
  return _id;
end $$;
revoke execute on function public.create_intervention_plan(jsonb, jsonb) from public, anon;
grant execute on function public.create_intervention_plan(jsonb, jsonb) to authenticated, service_role;

-- Cobrança: só "Em aberto" muda, e só a situação/baixa
create or replace function public.guard_charge_update() returns trigger
language plpgsql set search_path = public as $$
begin
  if old.status <> 'Em aberto' then
    raise exception 'Só cobranças em aberto podem ser alteradas';
  end if;
  if (new.id, new.student_id, new.tenant_id, new.description, new.amount_cents, new.due_date, new.created_at)
     is distinct from (old.id, old.student_id, old.tenant_id, old.description, old.amount_cents, old.due_date, old.created_at) then
    raise exception 'Aluno, descrição, valor e vencimento não podem ser alterados';
  end if;
  return new;
end $$;
create trigger charges_guard_update before update on public.charges
  for each row execute function public.guard_charge_update();

-- Dados fictícios da Clínica Piloto
insert into public.intervention_plans (id, student_id, kind, title, specialty, start_date, review_date, status, summary, tenant_id)
select v.id::uuid, v.student_id::uuid, v.kind, v.title, v.specialty, v.start_date::date, v.review_date::date, v.status, v.summary,
       '00000000-0000-4000-8000-00000000a001'::uuid
from (values
 ('00000000-0000-4000-8000-600000000001','00000000-0000-4000-8000-100000000001','PTI','Atenção sustentada e leitura','Neuropsicopedagogia','2026-08-17','2026-12-18','Ativo','Plano fictício para ampliar a atenção em tarefas de leitura.'),
 ('00000000-0000-4000-8000-600000000002','00000000-0000-4000-8000-100000000001','PEI','Adaptações em sala de aula','Psicopedagogia','2026-09-01','2026-12-11','Ativo','Combinados fictícios com a escola para apoiar a rotina de estudos.'),
 ('00000000-0000-4000-8000-600000000003','00000000-0000-4000-8000-100000000002','PTI','Consciência fonológica','Fonoaudiologia','2026-09-14','2026-12-14','Ativo','Plano fictício de trabalho com rimas e sons iniciais.'),
 ('00000000-0000-4000-8000-600000000004','00000000-0000-4000-8000-100000000005','PEI','Rotina de estudos','Psicopedagogia','2026-07-06','2026-11-13','Concluído','Plano fictício concluído, com metas de organização do material.')
) as v(id, student_id, kind, title, specialty, start_date, review_date, status, summary)
where exists (select 1 from public.students s where s.id = v.student_id::uuid and s.tenant_id = '00000000-0000-4000-8000-00000000a001')
on conflict do nothing;

insert into public.plan_goals (id, plan_id, description, strategy, deadline, progress, position)
select v.id::uuid, v.plan_id::uuid, v.description, v.strategy, v.deadline::date, v.progress, v.position
from (values
 ('00000000-0000-4000-8000-610000000001','00000000-0000-4000-8000-600000000001','Sustentar a atenção em leitura por 15 minutos.','Marcador visual e pausas programadas.','2026-12-04',70,0),
 ('00000000-0000-4000-8000-610000000002','00000000-0000-4000-8000-600000000001','Concluir atividades escritas no tempo combinado.','Divisão da tarefa em etapas curtas.','2026-12-18',40,1),
 ('00000000-0000-4000-8000-610000000003','00000000-0000-4000-8000-600000000002','Receber instruções escritas e orais em cada atividade.','Alinhar com a professora o uso de roteiros curtos.','2026-11-27',55,0),
 ('00000000-0000-4000-8000-610000000004','00000000-0000-4000-8000-600000000003','Identificar 9 de 10 rimas com apoio visual.','Jogos de rima com figuras.','2026-12-11',60,0),
 ('00000000-0000-4000-8000-610000000005','00000000-0000-4000-8000-600000000003','Separar palavras em sílabas sem apoio.','Palmas e blocos de montar.','2026-12-14',20,1),
 ('00000000-0000-4000-8000-610000000006','00000000-0000-4000-8000-600000000004','Organizar o material antes das aulas.','Lista de conferência na mochila.','2026-11-06',100,0)
) as v(id, plan_id, description, strategy, deadline, progress, position)
where exists (select 1 from public.intervention_plans p where p.id = v.plan_id::uuid)
on conflict do nothing;

insert into public.charges (id, student_id, description, amount_cents, due_date, status, paid_on, method, tenant_id)
select v.id::uuid, v.student_id::uuid, v.description, v.amount_cents, v.due_date::date, v.status, v.paid_on::date, v.method,
       '00000000-0000-4000-8000-00000000a001'::uuid
from (values
 ('00000000-0000-4000-8000-700000000001','00000000-0000-4000-8000-100000000001','Mensalidade de novembro',48000,'2026-11-10','Pago','2026-11-09','PIX'),
 ('00000000-0000-4000-8000-700000000002','00000000-0000-4000-8000-100000000002','Mensalidade de novembro',48000,'2026-11-10','Em aberto',null,null),
 ('00000000-0000-4000-8000-700000000003','00000000-0000-4000-8000-100000000005','Mensalidade de novembro',42000,'2026-11-15','Em aberto',null,null),
 ('00000000-0000-4000-8000-700000000004','00000000-0000-4000-8000-100000000007','Mensalidade de novembro',48000,'2026-11-25','Em aberto',null,null),
 ('00000000-0000-4000-8000-700000000005','00000000-0000-4000-8000-100000000008','Avaliação inicial',90000,'2026-11-05','Pago','2026-11-05','Cartão'),
 ('00000000-0000-4000-8000-700000000006','00000000-0000-4000-8000-100000000004','Mensalidade de outubro',48000,'2026-10-10','Cancelado',null,null)
) as v(id, student_id, description, amount_cents, due_date, status, paid_on, method)
where exists (select 1 from public.students s where s.id = v.student_id::uuid and s.tenant_id = '00000000-0000-4000-8000-00000000a001')
on conflict do nothing;