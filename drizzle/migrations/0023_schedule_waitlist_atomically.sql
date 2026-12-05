CREATE OR REPLACE FUNCTION public.schedule_waitlist_entry(_entry_id uuid, _sessions jsonb)
RETURNS SETOF public.sessions LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
DECLARE entry public.waitlist_entries%ROWTYPE;
BEGIN
  SELECT * INTO entry FROM public.waitlist_entries WHERE id = _entry_id FOR UPDATE;
  IF NOT FOUND OR entry.status <> 'Aguardando' THEN RAISE EXCEPTION 'Solicitação indisponível'; END IF;
  IF _sessions IS NULL OR jsonb_typeof(_sessions) <> 'array' OR jsonb_array_length(_sessions) < 1 OR jsonb_array_length(_sessions) > 12 THEN RAISE EXCEPTION 'Atendimentos inválidos'; END IF;
  IF EXISTS (SELECT 1 FROM jsonb_array_elements(_sessions) s WHERE (s->>'student_id')::uuid IS DISTINCT FROM entry.student_id) THEN RAISE EXCEPTION 'Aluno diferente da solicitação'; END IF;
  RETURN QUERY SELECT * FROM public.create_session_series(_sessions);
  UPDATE public.waitlist_entries SET status = 'Agendado' WHERE id = _entry_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Não foi possível concluir a espera'; END IF;
END $$;
REVOKE EXECUTE ON FUNCTION public.schedule_waitlist_entry(uuid,jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.schedule_waitlist_entry(uuid,jsonb) TO authenticated;