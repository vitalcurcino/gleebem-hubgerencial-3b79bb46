-- Primeiro dropar a view que depende das colunas
DROP VIEW IF EXISTS cs_company_summary;

-- Remover foreign keys se existirem
ALTER TABLE cs_contact_logs DROP CONSTRAINT IF EXISTS cs_contact_logs_company_id_fkey;
ALTER TABLE cs_nps_logs DROP CONSTRAINT IF EXISTS cs_nps_logs_company_id_fkey;

-- Alterar tipo da coluna company_id para TEXT
ALTER TABLE cs_contact_logs 
  ALTER COLUMN company_id TYPE TEXT USING company_id::TEXT;

ALTER TABLE cs_nps_logs 
  ALTER COLUMN company_id TYPE TEXT USING company_id::TEXT;

-- Recriar a view cs_company_summary
CREATE VIEW cs_company_summary AS
SELECT 
  c.customer_id as company_id,
  c.empresa as company_name,
  NULL::text as cnpj,
  NULL::text as email,
  NULL::text as phone,
  MAX(cl.happened_at) as last_contact_date,
  MAX(cl.cs_user_name) as last_contact_by,
  COUNT(DISTINCT cl.id) FILTER (WHERE cl.month_key = to_char(CURRENT_DATE, 'YYYY-MM')) as contacts_this_month,
  (
    SELECT nps.nps_score 
    FROM cs_nps_logs nps 
    WHERE nps.company_id = c.customer_id 
    ORDER BY nps.happened_at DESC 
    LIMIT 1
  ) as last_nps,
  (
    SELECT nps.happened_at 
    FROM cs_nps_logs nps 
    WHERE nps.company_id = c.customer_id 
    ORDER BY nps.happened_at DESC 
    LIMIT 1
  ) as last_nps_date
FROM (
  SELECT DISTINCT customer_id, empresa
  FROM rfms_analyses
  WHERE generated_at = (SELECT MAX(generated_at) FROM rfms_analyses)
) c
LEFT JOIN cs_contact_logs cl ON cl.company_id = c.customer_id
GROUP BY c.customer_id, c.empresa;