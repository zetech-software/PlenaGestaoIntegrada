ALTER TABLE public.students ADD COLUMN photo_path text, ADD COLUMN emergency_name text NOT NULL DEFAULT '', ADD COLUMN emergency_phone text NOT NULL DEFAULT '', ADD COLUMN allergies text NOT NULL DEFAULT '', ADD COLUMN food_intolerances text NOT NULL DEFAULT '', ADD COLUMN seizure_history text NOT NULL DEFAULT '', ADD COLUMN health_notes text NOT NULL DEFAULT '', ADD COLUMN package_hours numeric;
ALTER TABLE public.students ADD CONSTRAINT students_care_limits CHECK (length(emergency_name)<=120 AND length(emergency_phone)<=30 AND length(allergies)<=500 AND length(food_intolerances)<=500 AND length(seizure_history)<=500 AND length(health_notes)<=1000), ADD CONSTRAINT students_package_hours CHECK (package_hours IS NULL OR (package_hours>0 AND package_hours<=500));
ALTER TABLE public.sessions ADD COLUMN second_therapist_id uuid REFERENCES public.profiles(id) ON DELETE RESTRICT;
ALTER TABLE public.sessions ADD CONSTRAINT sessions_distinct_therapists CHECK (second_therapist_id IS NULL OR second_therapist_id<>therapist_id), ADD CONSTRAINT sessions_joint_required CHECK (type<>'Sessão conjunta — dois profissionais' OR second_therapist_id IS NOT NULL), ADD CONSTRAINT sessions_double_duration CHECK (type<>'Sessão dupla — mesmo aluno' OR duration=90);
CREATE TABLE public.schedule_blocks (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), tenant_id uuid NOT NULL DEFAULT public.current_tenant_id() REFERENCES public.tenants(id) ON DELETE RESTRICT, therapist_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT, start_date date NOT NULL, end_date date NOT NULL, reason text NOT NULL DEFAULT '', created_at timestamptz NOT NULL DEFAULT now(), CHECK (end_date>=start_date), CHECK (length(reason)<=500));
GRANT SELECT,INSERT,DELETE ON public.schedule_blocks TO authenticated; GRANT ALL ON public.schedule_blocks TO service_role;
ALTER TABLE public.schedule_blocks ENABLE ROW LEVEL SECURITY;
CREATE POLICY blocks_tenant ON public.schedule_blocks AS RESTRICTIVE FOR ALL TO authenticated USING (tenant_id=public.current_tenant_id() AND public.tenant_is_active()) WITH CHECK (tenant_id=public.current_tenant_id() AND public.tenant_is_active());
CREATE POLICY blocks_read ON public.schedule_blocks FOR SELECT TO authenticated USING (public.tenant_is_active());
CREATE POLICY blocks_create ON public.schedule_blocks FOR INSERT TO authenticated WITH CHECK (public.is_staff() OR therapist_id=auth.uid());
CREATE POLICY blocks_delete ON public.schedule_blocks FOR DELETE TO authenticated USING (public.is_staff() OR therapist_id=auth.uid());
CREATE TABLE public.student_attachments (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), tenant_id uuid NOT NULL DEFAULT public.current_tenant_id() REFERENCES public.tenants(id) ON DELETE RESTRICT, student_id uuid NOT NULL REFERENCES public.students(id) ON DELETE RESTRICT, origin text NOT NULL CHECK (origin IN ('prontuario','anamnese')), name text NOT NULL CHECK (length(name)<=255), description text NOT NULL DEFAULT '' CHECK (length(description)<=120), size integer NOT NULL CHECK(size>0 AND size<=10485760), storage_path text NOT NULL UNIQUE, added_on date NOT NULL DEFAULT current_date, created_at timestamptz NOT NULL DEFAULT now(), CHECK (storage_path LIKE tenant_id::text||'/'||student_id::text||'/%'));
GRANT SELECT,INSERT,DELETE ON public.student_attachments TO authenticated; GRANT ALL ON public.student_attachments TO service_role;
ALTER TABLE public.student_attachments ENABLE ROW LEVEL SECURITY;
CREATE POLICY attachments_tenant ON public.student_attachments AS RESTRICTIVE FOR ALL TO authenticated USING (tenant_id=public.current_tenant_id() AND public.tenant_is_active()) WITH CHECK (tenant_id=public.current_tenant_id() AND public.tenant_is_active());
CREATE POLICY attachments_student ON public.student_attachments FOR ALL TO authenticated USING (public.can_see_student(student_id)) WITH CHECK (public.can_see_student(student_id));
CREATE TABLE public.session_reservations (session_id uuid NOT NULL REFERENCES public.sessions(id) ON DELETE CASCADE, therapist_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT, tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE RESTRICT, occupied tsrange NOT NULL, PRIMARY KEY(session_id,therapist_id), EXCLUDE USING gist (therapist_id WITH =, occupied WITH &&));
GRANT SELECT ON public.session_reservations TO authenticated; GRANT ALL ON public.session_reservations TO service_role;
ALTER TABLE public.session_reservations ENABLE ROW LEVEL SECURITY;
CREATE POLICY reservations_read ON public.session_reservations FOR SELECT TO authenticated USING (tenant_id=public.current_tenant_id() AND public.tenant_is_active() AND EXISTS (SELECT 1 FROM public.sessions s WHERE s.id=session_id));
CREATE OR REPLACE FUNCTION public.sync_session_reservations() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 PERFORM 1 FROM public.tenants WHERE id=new.tenant_id FOR UPDATE;
 IF NOT EXISTS (SELECT 1 FROM public.students WHERE id=new.student_id AND tenant_id=new.tenant_id) OR NOT EXISTS (SELECT 1 FROM public.profiles WHERE id=new.therapist_id AND tenant_id=new.tenant_id) OR (new.second_therapist_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.profiles WHERE id=new.second_therapist_id AND tenant_id=new.tenant_id)) THEN RAISE EXCEPTION 'Aluno e profissionais devem pertencer à mesma clínica'; END IF;
 IF new.status<>'Cancelado' AND EXISTS (SELECT 1 FROM public.schedule_blocks b WHERE b.tenant_id=new.tenant_id AND b.therapist_id IN (new.therapist_id,new.second_therapist_id) AND new.date BETWEEN b.start_date AND b.end_date) THEN RAISE EXCEPTION 'Agenda travada para este profissional neste período'; END IF;
 DELETE FROM public.session_reservations WHERE session_id=new.id;
 IF new.status<>'Cancelado' THEN
 INSERT INTO public.session_reservations(session_id,therapist_id,tenant_id,occupied) SELECT new.id,t,new.tenant_id,tsrange(new.date+new.start,new.date+new.start+make_interval(mins=>new.duration),'[)') FROM unnest(ARRAY[new.therapist_id,new.second_therapist_id]) t WHERE t IS NOT NULL;
 END IF;
 RETURN new;
END $$;
REVOKE EXECUTE ON FUNCTION public.sync_session_reservations() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER sessions_reservations AFTER INSERT OR UPDATE ON public.sessions FOR EACH ROW EXECUTE FUNCTION public.sync_session_reservations();
INSERT INTO public.session_reservations(session_id,therapist_id,tenant_id,occupied) SELECT id,therapist_id,tenant_id,tsrange(date+start,date+start+make_interval(mins=>duration),'[)') FROM public.sessions WHERE status<>'Cancelado';
CREATE OR REPLACE FUNCTION public.validate_schedule_block() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN
 PERFORM 1 FROM public.tenants WHERE id=new.tenant_id FOR UPDATE;
 IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id=new.therapist_id AND tenant_id=new.tenant_id) THEN RAISE EXCEPTION 'Profissional de outra clínica'; END IF;
 IF EXISTS (SELECT 1 FROM public.sessions WHERE tenant_id=new.tenant_id AND status<>'Cancelado' AND date BETWEEN new.start_date AND new.end_date AND (therapist_id=new.therapist_id OR second_therapist_id=new.therapist_id)) THEN RAISE EXCEPTION 'Há atendimentos neste período; cancele ou reagende antes de travar'; END IF;
 RETURN new; END $$;
REVOKE EXECUTE ON FUNCTION public.validate_schedule_block() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER schedule_blocks_validate BEFORE INSERT ON public.schedule_blocks FOR EACH ROW EXECUTE FUNCTION public.validate_schedule_block();
CREATE OR REPLACE FUNCTION public.create_session_series(_sessions jsonb) RETURNS SETOF public.sessions LANGUAGE plpgsql SET search_path=public AS $$ BEGIN
 IF jsonb_typeof(_sessions)<>'array' OR jsonb_array_length(_sessions)=0 OR jsonb_array_length(_sessions)>12 THEN RAISE EXCEPTION 'A série deve ter de 1 a 12 sessões'; END IF;
 RETURN QUERY INSERT INTO public.sessions(student_id,therapist_id,second_therapist_id,date,start,duration,type) SELECT (s->>'student_id')::uuid,(s->>'therapist_id')::uuid,nullif(s->>'second_therapist_id','')::uuid,(s->>'date')::date,(s->>'start')::time,(s->>'duration')::int,coalesce(s->>'type','') FROM jsonb_array_elements(_sessions) s RETURNING *;
END $$;
REVOKE EXECUTE ON FUNCTION public.create_session_series(jsonb) FROM PUBLIC,anon; GRANT EXECUTE ON FUNCTION public.create_session_series(jsonb) TO authenticated,service_role;
CREATE OR REPLACE FUNCTION public.can_access_student_file(_path text) RETURNS boolean LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$ DECLARE parts text[]:=string_to_array(_path,'/'); sid uuid; tid uuid; BEGIN
 IF array_length(parts,1)<>3 THEN RETURN false; END IF;
 BEGIN tid:=parts[1]::uuid; sid:=parts[2]::uuid; EXCEPTION WHEN invalid_text_representation THEN RETURN false; END;
 RETURN tid=public.current_tenant_id() AND public.can_see_student(sid); END $$;
REVOKE EXECUTE ON FUNCTION public.can_access_student_file(text) FROM PUBLIC,anon; GRANT EXECUTE ON FUNCTION public.can_access_student_file(text) TO authenticated,service_role;
ALTER TABLE public.students ADD CONSTRAINT student_photo_scope CHECK(photo_path IS NULL OR photo_path LIKE tenant_id::text||'/'||id::text||'/%');
CREATE POLICY clinical_files_read ON storage.objects FOR SELECT TO authenticated USING (bucket_id IN ('student-photos','student-attachments') AND public.can_access_student_file(name));
CREATE POLICY clinical_files_insert ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id IN ('student-photos','student-attachments') AND public.can_access_student_file(name));
CREATE POLICY clinical_files_delete ON storage.objects FOR DELETE TO authenticated USING (bucket_id IN ('student-photos','student-attachments') AND public.can_access_student_file(name));
CREATE INDEX schedule_blocks_tenant_therapist ON public.schedule_blocks(tenant_id,therapist_id,start_date,end_date);
CREATE INDEX student_attachments_student ON public.student_attachments(student_id);
COMMENT ON COLUMN public.students.package_hours IS 'Horas contratadas; saldo derivado das sessões realizadas para evitar débitos duplicados.';