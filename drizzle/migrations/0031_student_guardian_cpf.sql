CREATE OR REPLACE FUNCTION public.is_valid_cpf(_cpf text)
RETURNS boolean
LANGUAGE plpgsql
IMMUTABLE
SET search_path TO 'public'
AS $$
declare
  s1 integer := 0;
  s2 integer := 0;
  i integer;
begin
  if _cpf is null or _cpf !~ '^[0-9]{11}$' then return false; end if;
  if _cpf = repeat(substr(_cpf, 1, 1), 11) then return false; end if;
  for i in 1..9 loop
    s1 := s1 + substr(_cpf, i, 1)::integer * (11 - i);
  end loop;
  if ((s1 * 10) % 11) % 10 <> substr(_cpf, 10, 1)::integer then return false; end if;
  for i in 1..10 loop
    s2 := s2 + substr(_cpf, i, 1)::integer * (12 - i);
  end loop;
  return ((s2 * 10) % 11) % 10 = substr(_cpf, 11, 1)::integer;
end $$;

ALTER TABLE public.students ADD COLUMN guardian_cpf text NOT NULL DEFAULT '';
ALTER TABLE public.students ADD CONSTRAINT students_guardian_cpf_valid
  CHECK (guardian_cpf = '' OR public.is_valid_cpf(guardian_cpf));
COMMENT ON COLUMN public.students.guardian_cpf IS 'CPF do responsável, só números; vazio quando não informado.';