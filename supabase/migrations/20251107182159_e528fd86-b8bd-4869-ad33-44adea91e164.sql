-- Recriar view sem SECURITY DEFINER para resolver issue de segurança
DROP VIEW IF EXISTS public.cs_company_summary;

CREATE OR REPLACE VIEW public.cs_company_summary 
WITH (security_invoker = true)
AS
WITH latest_contact AS (
  SELECT DISTINCT ON (company_id)
    company_id,
    cs_user_name,
    happened_at AS last_contact_date
  FROM public.cs_contact_logs
  ORDER BY company_id, happened_at DESC
),
monthly_contacts AS (
  SELECT 
    company_id,
    COUNT(*) AS contacts_this_month
  FROM public.cs_contact_logs
  WHERE month_key = to_char(now(), 'YYYY-MM')
  GROUP BY company_id
),
latest_nps AS (
  SELECT DISTINCT ON (company_id)
    company_id,
    nps_score,
    happened_at AS last_nps_date
  FROM public.cs_nps_logs
  ORDER BY company_id, happened_at DESC
)
SELECT 
  c.id AS company_id,
  c.name AS company_name,
  c.cnpj,
  c.email,
  c.phone,
  lc.last_contact_date,
  lc.cs_user_name AS last_contact_by,
  COALESCE(mc.contacts_this_month, 0) AS contacts_this_month,
  ln.nps_score AS last_nps,
  ln.last_nps_date
FROM public.companies c
LEFT JOIN latest_contact lc ON c.id = lc.company_id
LEFT JOIN monthly_contacts mc ON c.id = mc.company_id
LEFT JOIN latest_nps ln ON c.id = ln.company_id;