-- Fix Security Definer Views by recreating them with SECURITY INVOKER
-- This ensures RLS policies are enforced based on the querying user

-- Drop existing views
DROP VIEW IF EXISTS public.cs_company_summary CASCADE;
DROP VIEW IF EXISTS public.rfv_matrix_cell_details_v1 CASCADE;
DROP VIEW IF EXISTS public.rfv_matrix_details_v1 CASCADE;
DROP VIEW IF EXISTS public.rfv_matrix_from_pipeline_v1 CASCADE;
DROP VIEW IF EXISTS public.rfv_matrix_segment_breakdown_v1 CASCADE;
DROP VIEW IF EXISTS public.rfv_matrix_v1 CASCADE;

-- Recreate cs_company_summary with SECURITY INVOKER
CREATE VIEW public.cs_company_summary
WITH (security_invoker=true)
AS
SELECT 
  c.customer_id AS company_id,
  c.empresa AS company_name,
  NULL::text AS cnpj,
  NULL::text AS email,
  NULL::text AS phone,
  MAX(cl.happened_at) AS last_contact_date,
  MAX(cl.cs_user_name) AS last_contact_by,
  COUNT(DISTINCT cl.id) FILTER (WHERE cl.month_key = to_char(CURRENT_DATE::timestamp with time zone, 'YYYY-MM')) AS contacts_this_month,
  (SELECT nps.nps_score FROM cs_nps_logs nps WHERE nps.company_id = c.customer_id ORDER BY nps.happened_at DESC LIMIT 1) AS last_nps,
  (SELECT nps.happened_at FROM cs_nps_logs nps WHERE nps.company_id = c.customer_id ORDER BY nps.happened_at DESC LIMIT 1) AS last_nps_date
FROM (
  SELECT DISTINCT customer_id, empresa 
  FROM rfms_analyses 
  WHERE generated_at = (SELECT MAX(generated_at) FROM rfms_analyses)
) c
LEFT JOIN cs_contact_logs cl ON cl.company_id = c.customer_id
GROUP BY c.customer_id, c.empresa;

-- Recreate rfv_matrix_cell_details_v1 with SECURITY INVOKER
CREATE VIEW public.rfv_matrix_cell_details_v1
WITH (security_invoker=true)
AS
WITH latest_batch AS (
  SELECT MAX(generated_at) AS g FROM rfms_analyses
),
normalized AS (
  SELECT
    CASE 
      WHEN COALESCE(a.r, 0) = 0 THEN 1
      WHEN a.r BETWEEN 1 AND 5 THEN a.r
      ELSE 1
    END AS r,
    CASE 
      WHEN COALESCE(a.f, a.frequency, 0) = 0 THEN 1
      WHEN a.f BETWEEN 1 AND 5 THEN a.f
      WHEN a.frequency BETWEEN 1 AND 5 THEN a.frequency
      ELSE 1
    END AS f,
    CASE 
      WHEN COALESCE(a.m::numeric, a.monetary, 0::numeric) = 0::numeric THEN 1::numeric
      WHEN a.m BETWEEN 1 AND 5 THEN a.m::numeric
      WHEN a.monetary BETWEEN 1::numeric AND 5::numeric THEN a.monetary
      ELSE 1::numeric
    END AS m,
    a.customer_id,
    a.segment
  FROM rfms_analyses a
  JOIN latest_batch lb ON a.generated_at = lb.g
  WHERE COALESCE(a.pagamento_status_mes, '') != 'SEM_COBRANCA'
),
fm_calculated AS (
  SELECT 
    r, f, m,
    ROUND((f::numeric + m) / 2.0) AS fm,
    customer_id,
    segment
  FROM normalized
)
SELECT r, fm, customer_id, f, m, segment
FROM fm_calculated;

-- Recreate rfv_matrix_details_v1 with SECURITY INVOKER
CREATE VIEW public.rfv_matrix_details_v1
WITH (security_invoker=true)
AS
WITH lb AS (
  SELECT MAX(generated_at) AS g FROM rfms_analyses
),
norm AS (
  SELECT 
    a.customer_id,
    a.segment,
    CASE 
      WHEN COALESCE(a.r, 0) BETWEEN 1 AND 5 THEN a.r
      WHEN COALESCE(a.r, 0) = 0 THEN 5
      WHEN a.recency_days <= 7 THEN 5
      WHEN a.recency_days <= 14 THEN 4
      WHEN a.recency_days <= 30 THEN 3
      WHEN a.recency_days <= 60 THEN 2
      ELSE 1
    END AS r_score,
    NULLIF(COALESCE(a.f, a.frequency), 0)::numeric AS f_raw,
    NULLIF(COALESCE(a.m::numeric, a.monetary, a.valor_pago_mes), 0::numeric) AS m_raw,
    a.generated_at
  FROM rfms_analyses a
  JOIN lb ON a.generated_at = lb.g
),
ranked AS (
  SELECT 
    customer_id, segment, r_score, f_raw, m_raw, generated_at,
    COALESCE(f_raw, 0::numeric) * COALESCE(m_raw, 0::numeric) AS fm_index,
    NTILE(5) OVER (ORDER BY COALESCE(f_raw, 0::numeric) * COALESCE(m_raw, 0::numeric)) AS fm_bucket
  FROM norm
)
SELECT 
  r_score AS r,
  fm_bucket AS fm,
  customer_id,
  COALESCE(f_raw, 0::numeric) AS f,
  COALESCE(m_raw, 0::numeric) AS m,
  segment
FROM ranked;

-- Recreate rfv_matrix_from_pipeline_v1 with SECURITY INVOKER
CREATE VIEW public.rfv_matrix_from_pipeline_v1
WITH (security_invoker=true)
AS
WITH last_batch AS (
  SELECT MAX(generated_at) g FROM rfms_analyses
),
norm AS (
  SELECT 
    a.customer_id::text,
    COALESCE(a.empresa, a.customer_id) AS name,
    a.segment,
    CASE 
      WHEN COALESCE(a.r, 0) = 0 THEN 1
      WHEN a.r BETWEEN 1 AND 5 THEN a.r
      WHEN a.recency_days = 0 THEN 1
      WHEN a.recency_days BETWEEN 1 AND 5 THEN a.recency_days
      ELSE 1
    END AS r,
    CASE 
      WHEN COALESCE(a.f, a.frequency, 0) = 0 THEN 1
      WHEN a.f BETWEEN 1 AND 5 THEN a.f
      WHEN a.frequency BETWEEN 1 AND 5 THEN a.frequency
      ELSE 1
    END AS f,
    CASE 
      WHEN COALESCE(a.m, a.monetary, 0) = 0 THEN 1
      WHEN a.m BETWEEN 1 AND 5 THEN a.m
      WHEN a.monetary BETWEEN 1 AND 5 THEN a.monetary
      ELSE 1
    END AS m,
    a.valor_total_mes AS valor_total,
    a.generated_at AS ultimo_evento
  FROM rfms_analyses a 
  JOIN last_batch lb ON a.generated_at = lb.g
  WHERE COALESCE(a.pagamento_status_mes, '') != 'SEM_COBRANCA'
),
cells AS (
  SELECT *, CEIL((f + m) / 2.0)::int AS fm
  FROM norm
  WHERE r BETWEEN 1 AND 5 AND f BETWEEN 1 AND 5 AND m BETWEEN 1 AND 5
)
SELECT r, fm, COUNT(*) AS total, ROUND(100.0 * COUNT(*) / SUM(COUNT(*)) OVER(), 2) AS pct
FROM cells
GROUP BY r, fm;

-- Recreate rfv_matrix_segment_breakdown_v1 with SECURITY INVOKER
CREATE VIEW public.rfv_matrix_segment_breakdown_v1
WITH (security_invoker=true)
AS
WITH last_batch AS (
  SELECT MAX(generated_at) g FROM rfms_analyses
),
norm AS (
  SELECT 
    CASE 
      WHEN COALESCE(a.r, 0) = 0 THEN 1
      WHEN a.r BETWEEN 1 AND 5 THEN a.r
      ELSE 1
    END AS r,
    CASE 
      WHEN COALESCE(a.f, a.frequency, 0) = 0 THEN 1
      WHEN a.f BETWEEN 1 AND 5 THEN a.f
      WHEN a.frequency BETWEEN 1 AND 5 THEN a.frequency
      ELSE 1
    END AS f,
    CASE 
      WHEN COALESCE(a.m, a.monetary, 0) = 0 THEN 1
      WHEN a.m BETWEEN 1 AND 5 THEN a.m
      WHEN a.monetary BETWEEN 1 AND 5 THEN a.monetary
      ELSE 1
    END AS m,
    a.segment
  FROM rfms_analyses a 
  JOIN last_batch lb ON a.generated_at = lb.g
  WHERE COALESCE(a.pagamento_status_mes, '') != 'SEM_COBRANCA'
),
cells AS (
  SELECT r, CEIL((f + m) / 2.0)::int AS fm, segment
  FROM norm
  WHERE r BETWEEN 1 AND 5 AND f BETWEEN 1 AND 5 AND m BETWEEN 1 AND 5
)
SELECT r, fm, segment, COUNT(*) AS qtd
FROM cells
GROUP BY r, fm, segment;

-- Recreate rfv_matrix_v1 with SECURITY INVOKER
CREATE VIEW public.rfv_matrix_v1
WITH (security_invoker=true)
AS
WITH last_batch AS (
  SELECT MAX(generated_at) g FROM rfms_analyses
),
norm AS (
  SELECT 
    CASE 
      WHEN COALESCE(a.r, 0) = 0 THEN 1
      WHEN a.r BETWEEN 1 AND 5 THEN a.r
      ELSE 1
    END AS r,
    CASE 
      WHEN COALESCE(a.f, a.frequency, 0) = 0 THEN 1
      WHEN a.f BETWEEN 1 AND 5 THEN a.f
      WHEN a.frequency BETWEEN 1 AND 5 THEN a.frequency
      ELSE 1
    END AS f,
    CASE 
      WHEN COALESCE(a.m, a.monetary, 0) = 0 THEN 1
      WHEN a.m BETWEEN 1 AND 5 THEN a.m
      WHEN a.monetary BETWEEN 1 AND 5 THEN a.monetary
      ELSE 1
    END AS m
  FROM rfms_analyses a 
  JOIN last_batch lb ON a.generated_at = lb.g
  WHERE COALESCE(a.pagamento_status_mes, '') != 'SEM_COBRANCA'
),
cells AS (
  SELECT r, CEIL((f + m) / 2.0)::int AS fm
  FROM norm
  WHERE r BETWEEN 1 AND 5 AND f BETWEEN 1 AND 5 AND m BETWEEN 1 AND 5
)
SELECT r, fm, COUNT(*) AS total, ROUND(100.0 * COUNT(*) / SUM(COUNT(*)) OVER(), 2) AS pct
FROM cells
GROUP BY r, fm;