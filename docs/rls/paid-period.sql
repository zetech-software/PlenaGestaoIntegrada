-- Read-only regression: all rows must return passed=true on the actual Cloud database.
WITH today AS (SELECT (now() AT TIME ZONE 'America/Sao_Paulo')::date AS d),
cases(name, valid_until, requires_payment, expected) AS (
  SELECT 'paid through today remains accessible', d, true, true FROM today
  UNION ALL SELECT 'past due but prepaid future remains accessible', d + 1, true, true FROM today
  UNION ALL SELECT 'expired paid subscription denied', d - 1, true, false FROM today
  UNION ALL SELECT 'live subscription without paid period denied', NULL::date, true, false
  UNION ALL SELECT 'legacy setup without subscription preserved', NULL::date, false, true
  UNION ALL SELECT 'expired manual contract denied', d - 1, false, false FROM today
  UNION ALL SELECT 'valid trial preserved', d + 1, false, true FROM today
)
SELECT name, public.tenant_period_is_valid(valid_until, requires_payment) = expected AS passed
FROM cases;