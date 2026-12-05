ALTER TABLE public.sessions ADD COLUMN attendance_note text NOT NULL DEFAULT '' CHECK (char_length(attendance_note) <= 1000);
CREATE TABLE public.session_attendance_events (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 tenant_id uuid NOT NULL DEFAULT public.current_tenant_id() REFERENCES public.tenants(id),
 student_id uuid NOT NULL REFERENCES public.students(id) ON DELETE RESTRICT,
 session_id uuid NOT NULL REFERENCES public.sessions(id) ON DELETE RESTRICT,
 session_date date NOT NULL, session_start time NOT NULL, duration integer NOT NULL,
 previous_status text NOT NULL, status text NOT NULL,
 note text NOT NULL DEFAULT '' CHECK(char_length(note)<=1000),
 recorded_by uuid, recorded_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.session_attendance_events TO authenticated;
GRANT ALL ON public.session_attendance_events TO service_role;
ALTER TABLE public.session_attendance_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY attendance_read ON public.session_attendance_events FOR SELECT TO authenticated USING (tenant_id=public.current_tenant_id() AND public.tenant_is_active() AND public.can_see_student(student_id));
CREATE INDEX attendance_student_date ON public.session_attendance_events(student_id, recorded_at DESC);
CREATE FUNCTION public.record_session_attendance() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF NEW.status IS NOT DISTINCT FROM OLD.status THEN RETURN NEW; END IF;
 IF NEW.status IN ('Realizado','Faltou') OR OLD.status IN ('Realizado','Faltou') THEN
  INSERT INTO public.session_attendance_events(tenant_id,student_id,session_id,session_date,session_start,duration,previous_status,status,note,recorded_by)
  VALUES(NEW.tenant_id,NEW.student_id,NEW.id,NEW.date,NEW.start,NEW.duration,OLD.status,NEW.status,NEW.attendance_note,auth.uid());
 END IF;
 RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.record_session_attendance() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER sessions_attendance_history AFTER UPDATE OF status ON public.sessions FOR EACH ROW EXECUTE FUNCTION public.record_session_attendance();
CREATE FUNCTION public.check_in_session(_session_id uuid, _status text, _note text DEFAULT '') RETURNS void LANGUAGE plpgsql SECURITY INVOKER SET search_path=public AS $$
BEGIN
 IF _status NOT IN ('Pendente','Confirmado','Realizado','Faltou','Cancelado') OR _status IS NULL THEN RAISE EXCEPTION 'Situação inválida'; END IF;
 IF char_length(coalesce(_note,''))>1000 THEN RAISE EXCEPTION 'Observação muito longa'; END IF;
 UPDATE public.sessions SET status=_status,attendance_note=trim(coalesce(_note,'')) WHERE id=_session_id;
 IF NOT FOUND THEN RAISE EXCEPTION 'Atendimento indisponível'; END IF;
END $$;
REVOKE EXECUTE ON FUNCTION public.check_in_session(uuid,text,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.check_in_session(uuid,text,text) TO authenticated;
COMMENT ON TABLE public.session_attendance_events IS 'Ocorrências administrativas no prontuário; não representam avaliação clínica. Saldo deriva do status atual da sessão, não destes eventos.';