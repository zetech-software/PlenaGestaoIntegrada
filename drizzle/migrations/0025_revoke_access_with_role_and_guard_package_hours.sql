CREATE OR REPLACE FUNCTION public.can_see_student(_student_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select public.tenant_is_active() and exists (
    select 1 from public.students s
    where s.id = _student_id and s.tenant_id = public.current_tenant_id()
      and (public.has_role(auth.uid(),'admin') or public.has_role(auth.uid(),'clinica')
           or (public.has_role(auth.uid(),'terapeuta')
               and exists (select 1 from public.student_assignments a
                           where a.user_id = auth.uid() and a.student_ref = _student_id
                             and a.tenant_id = public.current_tenant_id()))))
$function$;

DROP POLICY IF EXISTS "Ver alunos permitidos" ON public.students;
CREATE POLICY "Ver alunos permitidos" ON public.students FOR SELECT TO authenticated
USING (
  public.is_staff()
  OR (public.has_role(auth.uid(), 'terapeuta'::public.app_role)
      AND EXISTS (SELECT 1 FROM public.student_assignments a
                  WHERE a.user_id = auth.uid() AND a.student_ref = students.id
                    AND a.tenant_id = public.current_tenant_id()))
);

CREATE OR REPLACE FUNCTION public.guard_package_hours()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if new.package_hours is distinct from old.package_hours
     and auth.uid() is not null and not public.is_staff() then
    raise exception 'Somente a administração da clínica altera o pacote de horas'
      using errcode = '42501';
  end if;
  return new;
end $function$;

REVOKE EXECUTE ON FUNCTION public.guard_package_hours() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS students_guard_package_hours ON public.students;
CREATE TRIGGER students_guard_package_hours
BEFORE UPDATE OF package_hours ON public.students
FOR EACH ROW EXECUTE FUNCTION public.guard_package_hours();