#!/usr/bin/env bash
# Regressões de persistência em transações revertidas; não altera dados existentes.
set -euo pipefail
: "${PSQL:=psql}"
$PSQL -X -q -v ON_ERROR_STOP=1 <<'SQL'
begin;
set local role authenticated;
select set_config('request.jwt.claim.sub','99804d1c-a43d-4811-b4fe-3ad864b5fdcc',true);
do $$ declare s uuid; a uuid; joint uuid; denied boolean; begin
 insert into public.students(name,birth_date,package_hours,allergies) values ('Teste transacional fictício','2017-04-12',12,'Amendoim') returning id into s;
 if not exists (select 1 from public.students where id=s and package_hours=12 and allergies='Amendoim') then raise exception 'Aluno recém-criado não pode ser relido'; end if;
 insert into public.sessions(student_id,therapist_id,second_therapist_id,date,start,duration,type) values(s,'99804d1c-a43d-4811-b4fe-3ad864b5fdcc','8c2cc9c5-f055-4c84-bdf9-cd90123a501f','2098-04-12','10:00',45,'Sessão conjunta — dois profissionais') returning id into joint;
 if (select count(*) from public.session_reservations where session_id=joint)<>2 then raise exception 'Sessão conjunta não reservou ambos'; end if;
 denied:=false;
 begin insert into public.sessions(student_id,therapist_id,date,start,duration,type) values('00000000-0000-4000-8000-100000000004','8c2cc9c5-f055-4c84-bdf9-cd90123a501f','2098-04-12','10:15',45,'Individual'); exception when exclusion_violation then denied:=true; end;
 if not denied then raise exception 'Conflito do segundo profissional permitido'; end if;
 denied:=false;
 begin insert into public.sessions(student_id,therapist_id,date,start,duration,type) values(s,'a9c9e0b6-945d-4969-be50-24b2b4302763','2098-04-13','10:00',45,'Individual'); exception when others then denied:=true; end;
 if not denied then raise exception 'Profissional de outra clínica permitido'; end if;
 insert into public.schedule_blocks(therapist_id,start_date,end_date,reason) values('99804d1c-a43d-4811-b4fe-3ad864b5fdcc','2098-05-01','2098-05-02','Teste fictício');
 denied:=false;
 begin insert into public.sessions(student_id,therapist_id,date,start,duration,type) values(s,'99804d1c-a43d-4811-b4fe-3ad864b5fdcc','2098-05-01','10:00',45,'Individual'); exception when others then denied:=true; end;
 if not denied then raise exception 'Trava de agenda ignorada'; end if;
 insert into public.record_entries(student_id,date,specialty,objectives,observations) values(s,current_date,'Psicologia','Objetivo fictício','');
 insert into public.anamneses(student_id,specialty,main_complaint) values(s,'Psicologia','Queixa fictícia de validação');
 if not public.can_access_student_file('00000000-0000-4000-8000-00000000a001/'||s||'/arquivo.pdf') then raise exception 'Arquivo do próprio aluno negado'; end if;
 if public.can_access_student_file('822ed0e0-a4fa-4657-8a16-ddcfc7a27492/'||s||'/arquivo.pdf') then raise exception 'Arquivo de outra clínica permitido'; end if;
 if public.can_access_student_file('../invalido/arquivo.pdf') then raise exception 'Caminho inválido permitido'; end if;
 raise notice 'PASS: cadastro, saúde, pacote, prontuário, anamnese, reservas conjuntas, conflito, trava e arquivos';
end $$;
select set_config('request.jwt.claim.sub','8c2cc9c5-f055-4c84-bdf9-cd90123a501f',true);
do $$ begin
 if not exists(select 1 from public.students where id='00000000-0000-4000-8000-100000000001') then raise exception 'Terapeuta não vê aluno vinculado'; end if;
 if exists(select 1 from public.students where id='00000000-0000-4000-8000-100000000002') then raise exception 'Terapeuta vê aluno sem vínculo'; end if;
 if public.can_access_student_file('00000000-0000-4000-8000-00000000a001/00000000-0000-4000-8000-100000000002/arquivo.pdf') then raise exception 'Terapeuta vê arquivo sem vínculo'; end if;
 raise notice 'PASS: terapeuta limitado aos alunos e arquivos vinculados'; end $$;
select set_config('request.jwt.claim.sub','a9c9e0b6-945d-4969-be50-24b2b4302763',true);
do $$ begin
 if exists(select 1 from public.students where tenant_id='00000000-0000-4000-8000-00000000a001') then raise exception 'Clínica independente vê dados da piloto'; end if;
 if exists(select 1 from public.sessions where tenant_id='00000000-0000-4000-8000-00000000a001') then raise exception 'Clínica independente vê agenda da piloto'; end if;
 if exists(select 1 from public.record_entries where tenant_id='00000000-0000-4000-8000-00000000a001') then raise exception 'Clínica independente vê prontuário da piloto'; end if;
 raise notice 'PASS: isolamento entre clínicas'; end $$;
select set_config('request.jwt.claim.sub','308f6959-0c5a-4531-a9b7-034070151293',true);
do $$ begin if exists(select 1 from public.students) then raise exception 'Operador vê alunos'; end if; raise notice 'PASS: operador não recebe dados clínicos'; end $$;
rollback;
SQL
