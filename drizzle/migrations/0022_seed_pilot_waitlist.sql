INSERT INTO public.waitlist_entries (id, student_id, specialty, period, notes, status, created_on, tenant_id)
SELECT v.id::uuid, v.student_id::uuid, v.specialty, v.period, v.notes, 'Aguardando', v.created_on::date, '00000000-0000-4000-8000-00000000a001'::uuid
FROM (VALUES
 ('00000000-0000-4000-8000-500000000001','00000000-0000-4000-8000-100000000006','Fonoaudiologia','Tarde','Retorno após pausa.','2026-11-02'),
 ('00000000-0000-4000-8000-500000000002','00000000-0000-4000-8000-100000000003','Psicologia','Manhã','','2026-11-09')
) AS v(id, student_id, specialty, period, notes, created_on)
WHERE EXISTS (SELECT 1 FROM public.students s WHERE s.id = v.student_id::uuid AND s.tenant_id = '00000000-0000-4000-8000-00000000a001')
ON CONFLICT DO NOTHING;