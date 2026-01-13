
-- Fix RFMS views to calculate R EXCLUSIVELY from cs_contact_logs
-- R must come from registered contacts, NOT from webhook data

-- 1. Recreate rfv_matrix_from_pipeline_v1 to use cs_company_summary.last_contact_date
DROP VIEW IF EXISTS rfv_matrix_from_pipeline_v1;

CREATE VIEW rfv_matrix_from_pipeline_v1 AS
SELECT
  -- R calculated EXCLUSIVELY from cs_contact_logs via cs_company_summary
  CASE
    WHEN cs.last_contact_date IS NULL THEN 1
    WHEN EXTRACT(day FROM now() - cs.last_contact_date) <= 7 THEN 5
    WHEN EXTRACT(day FROM now() - cs.last_contact_date) <= 30 THEN 4
    WHEN EXTRACT(day FROM now() - cs.last_contact_date) <= 60 THEN 3
    WHEN EXTRACT(day FROM now() - cs.last_contact_date) <= 90 THEN 2
    ELSE 1
  END AS r,
  -- FM is calculated as average of F and M from webhook (this is correct)
  CASE
    WHEN a.f BETWEEN 1 AND 5 AND a.m BETWEEN 1 AND 5 THEN ROUND((a.f + a.m)::numeric / 2)
    WHEN a.f BETWEEN 1 AND 5 THEN a.f
    WHEN a.m BETWEEN 1 AND 5 THEN a.m
    ELSE 3
  END AS fm,
  COUNT(*) AS count,
  a.generated_at
FROM rfms_analyses a
LEFT JOIN cs_company_summary cs ON upper(trim(cs.company_name)) = upper(trim(COALESCE(a.empresa, a.customer_id)))
WHERE a.generated_at = (SELECT MAX(generated_at) FROM rfms_analyses)
GROUP BY
  CASE
    WHEN cs.last_contact_date IS NULL THEN 1
    WHEN EXTRACT(day FROM now() - cs.last_contact_date) <= 7 THEN 5
    WHEN EXTRACT(day FROM now() - cs.last_contact_date) <= 30 THEN 4
    WHEN EXTRACT(day FROM now() - cs.last_contact_date) <= 60 THEN 3
    WHEN EXTRACT(day FROM now() - cs.last_contact_date) <= 90 THEN 2
    ELSE 1
  END,
  CASE
    WHEN a.f BETWEEN 1 AND 5 AND a.m BETWEEN 1 AND 5 THEN ROUND((a.f + a.m)::numeric / 2)
    WHEN a.f BETWEEN 1 AND 5 THEN a.f
    WHEN a.m BETWEEN 1 AND 5 THEN a.m
    ELSE 3
  END,
  a.generated_at;

-- 2. Recreate rfv_matrix_segment_breakdown_v1 to use cs_company_summary.last_contact_date
DROP VIEW IF EXISTS rfv_matrix_segment_breakdown_v1;

CREATE VIEW rfv_matrix_segment_breakdown_v1 AS
SELECT
  -- R calculated EXCLUSIVELY from cs_contact_logs via cs_company_summary
  CASE
    WHEN cs.last_contact_date IS NULL THEN 1
    WHEN EXTRACT(day FROM now() - cs.last_contact_date) <= 7 THEN 5
    WHEN EXTRACT(day FROM now() - cs.last_contact_date) <= 30 THEN 4
    WHEN EXTRACT(day FROM now() - cs.last_contact_date) <= 60 THEN 3
    WHEN EXTRACT(day FROM now() - cs.last_contact_date) <= 90 THEN 2
    ELSE 1
  END AS r,
  -- FM is calculated as average of F and M from webhook
  CASE
    WHEN a.f BETWEEN 1 AND 5 AND a.m BETWEEN 1 AND 5 THEN ROUND((a.f + a.m)::numeric / 2)
    WHEN a.f BETWEEN 1 AND 5 THEN a.f
    WHEN a.m BETWEEN 1 AND 5 THEN a.m
    ELSE 3
  END AS fm,
  a.segment,
  COUNT(*) AS count,
  a.generated_at
FROM rfms_analyses a
LEFT JOIN cs_company_summary cs ON upper(trim(cs.company_name)) = upper(trim(COALESCE(a.empresa, a.customer_id)))
WHERE a.generated_at = (SELECT MAX(generated_at) FROM rfms_analyses)
GROUP BY
  CASE
    WHEN cs.last_contact_date IS NULL THEN 1
    WHEN EXTRACT(day FROM now() - cs.last_contact_date) <= 7 THEN 5
    WHEN EXTRACT(day FROM now() - cs.last_contact_date) <= 30 THEN 4
    WHEN EXTRACT(day FROM now() - cs.last_contact_date) <= 60 THEN 3
    WHEN EXTRACT(day FROM now() - cs.last_contact_date) <= 90 THEN 2
    ELSE 1
  END,
  CASE
    WHEN a.f BETWEEN 1 AND 5 AND a.m BETWEEN 1 AND 5 THEN ROUND((a.f + a.m)::numeric / 2)
    WHEN a.f BETWEEN 1 AND 5 THEN a.f
    WHEN a.m BETWEEN 1 AND 5 THEN a.m
    ELSE 3
  END,
  a.segment,
  a.generated_at;

-- 3. Update rfms_enriched to also prioritize cs_contact_logs
DROP VIEW IF EXISTS rfms_enriched;

CREATE VIEW rfms_enriched AS
SELECT
  a.id,
  a.customer_id,
  a.empresa,
  a.r AS r_original,
  a.f,
  a.m,
  a.sinistralidade,
  a.segment,
  a.recency_dias,
  a.recency_days,
  a.generated_at,
  a.vidas_ativas AS vidas,
  a.valor_total_mes AS receita_bruta_mensal,
  a.valor_pago_mes AS ticket,
  COALESCE(a.status = 'churned', false) AS churned,
  cs.last_contact_date,
  cs.contacts_this_month AS contact_this_month,
  -- Calculate dias_sem_contato from cs_contact_logs
  CASE
    WHEN cs.last_contact_date IS NOT NULL THEN EXTRACT(day FROM now() - cs.last_contact_date)::integer
    ELSE NULL
  END AS dias_sem_contato,
  -- R calculated EXCLUSIVELY from cs_contact_logs
  CASE
    WHEN cs.last_contact_date IS NULL THEN 1
    WHEN EXTRACT(day FROM now() - cs.last_contact_date) <= 7 THEN 5
    WHEN EXTRACT(day FROM now() - cs.last_contact_date) <= 30 THEN 4
    WHEN EXTRACT(day FROM now() - cs.last_contact_date) <= 60 THEN 3
    WHEN EXTRACT(day FROM now() - cs.last_contact_date) <= 90 THEN 2
    ELSE 1
  END AS r_corrigido
FROM rfms_analyses a
LEFT JOIN cs_company_summary cs ON upper(trim(cs.company_name)) = upper(trim(COALESCE(a.empresa, a.customer_id)));
