
-- 1. Create function to normalize company names for matching
CREATE OR REPLACE FUNCTION public.normalize_company_name(name text)
RETURNS text
LANGUAGE sql
IMMUTABLE
SET search_path = public
AS $$
  SELECT upper(trim(
    translate(
      COALESCE(name, ''),
      'áàâãäéèêëíìîïóòôõöúùûüçñÁÀÂÃÄÉÈÊËÍÌÎÏÓÒÔÕÖÚÙÛÜÇÑ',
      'aaaaaeeeeiiiioooooouuuucnAAAAAEEEEIIIIOOOOOUUUUCN'
    )
  ));
$$;

-- 2. Create view to calculate M score from revenue_by_client
CREATE OR REPLACE VIEW public.rfms_monetary_from_revenue AS
WITH meses_recentes AS (
  SELECT DISTINCT mes_referencia 
  FROM revenue_by_client 
  WHERE COALESCE(valor_pago, 0) > 0
  ORDER BY mes_referencia DESC 
  LIMIT 6
),
media_cliente AS (
  SELECT 
    cliente_nome,
    normalize_company_name(cliente_nome) as cliente_nome_norm,
    AVG(COALESCE(valor_pago, 0)) as media_mensal,
    SUM(COALESCE(valor_pago, 0)) as total_pago,
    COUNT(DISTINCT mes_referencia) as meses_com_pagamento
  FROM revenue_by_client
  WHERE mes_referencia IN (SELECT mes_referencia FROM meses_recentes)
    AND COALESCE(valor_pago, 0) > 0
  GROUP BY cliente_nome
),
percentis AS (
  SELECT 
    percentile_cont(0.2) WITHIN GROUP (ORDER BY media_mensal) as p20,
    percentile_cont(0.4) WITHIN GROUP (ORDER BY media_mensal) as p40,
    percentile_cont(0.6) WITHIN GROUP (ORDER BY media_mensal) as p60,
    percentile_cont(0.8) WITHIN GROUP (ORDER BY media_mensal) as p80
  FROM media_cliente
)
SELECT 
  mc.cliente_nome,
  mc.cliente_nome_norm,
  mc.media_mensal,
  mc.total_pago,
  mc.meses_com_pagamento,
  CASE
    WHEN mc.media_mensal >= p.p80 THEN 5  -- Top 20%
    WHEN mc.media_mensal >= p.p60 THEN 4  -- 60-80%
    WHEN mc.media_mensal >= p.p40 THEN 3  -- 40-60%
    WHEN mc.media_mensal >= p.p20 THEN 2  -- 20-40%
    ELSE 1                                 -- Bottom 20%
  END as m_score
FROM media_cliente mc
CROSS JOIN percentis p;

-- 3. Update rfms_enriched view to use M from revenue
DROP VIEW IF EXISTS public.rfms_enriched;
CREATE OR REPLACE VIEW public.rfms_enriched AS
WITH last_batch AS (
  SELECT max(generated_at) AS g FROM rfms_analyses
)
SELECT 
  a.id,
  a.customer_id,
  a.empresa,
  a.segment,
  a.r AS r_original,
  -- R calculated from cs_company_summary.last_contact_date
  CASE
    WHEN cs.last_contact_date IS NULL THEN 1
    WHEN EXTRACT(day FROM now() - cs.last_contact_date) <= 7 THEN 5
    WHEN EXTRACT(day FROM now() - cs.last_contact_date) <= 30 THEN 4
    WHEN EXTRACT(day FROM now() - cs.last_contact_date) <= 60 THEN 3
    WHEN EXTRACT(day FROM now() - cs.last_contact_date) <= 90 THEN 2
    ELSE 1
  END AS r_corrigido,
  -- F from webhook (frequency of usage)
  COALESCE(a.f, a.frequency, 1) AS f,
  -- M calculated from revenue_by_client
  COALESCE(mr.m_score, 1) AS m,
  -- Original monetary value from revenue
  mr.media_mensal AS receita_bruta_mensal,
  a.sinistralidade,
  a.vidas_ativas AS vidas,
  a.valor_total_mes AS ticket,
  a.generated_at,
  a.recency_days,
  a.recency_dias,
  cs.last_contact_date,
  CASE 
    WHEN cs.last_contact_date IS NULL THEN NULL
    ELSE EXTRACT(day FROM now() - cs.last_contact_date)::int 
  END AS dias_sem_contato,
  cs.contacts_this_month AS contact_this_month,
  CASE 
    WHEN a.segment IN ('Alto Risco', 'Inativo', 'Perdido') THEN true
    ELSE false
  END AS churned
FROM rfms_analyses a
JOIN last_batch lb ON a.generated_at = lb.g
LEFT JOIN cs_company_summary cs ON normalize_company_name(cs.company_name) = normalize_company_name(COALESCE(a.empresa, a.customer_id))
LEFT JOIN rfms_monetary_from_revenue mr ON normalize_company_name(mr.cliente_nome) = normalize_company_name(COALESCE(a.empresa, a.customer_id))
WHERE COALESCE(a.pagamento_status_mes, '') != 'SEM_COBRANCA';

-- 4. Update rfv_cell_clients function to use M from revenue
CREATE OR REPLACE FUNCTION public.rfv_cell_clients(
  _r integer, 
  _fm integer, 
  _search text DEFAULT NULL::text, 
  _segments text[] DEFAULT NULL::text[], 
  _sort text DEFAULT 'm_desc'::text, 
  _lim integer DEFAULT 25, 
  _off integer DEFAULT 0
)
RETURNS TABLE(
  customer_id text, 
  name text, 
  segment text, 
  r integer, 
  f integer, 
  m integer, 
  valor_total numeric, 
  ultimo_evento timestamp with time zone
)
LANGUAGE sql
SET search_path = public
AS $function$
WITH last_batch AS (SELECT max(generated_at) g FROM rfms_analyses),
norm AS (
  SELECT
    a.customer_id::text,
    coalesce(a.empresa, a.customer_id) AS name,
    a.segment,
    -- R calculated from cs_contact_logs via cs_company_summary
    CASE
      WHEN cs.last_contact_date IS NULL THEN 1
      WHEN EXTRACT(day FROM now() - cs.last_contact_date) <= 7 THEN 5
      WHEN EXTRACT(day FROM now() - cs.last_contact_date) <= 30 THEN 4
      WHEN EXTRACT(day FROM now() - cs.last_contact_date) <= 60 THEN 3
      WHEN EXTRACT(day FROM now() - cs.last_contact_date) <= 90 THEN 2
      ELSE 1
    END AS r,
    -- F from webhook
    CASE 
      WHEN coalesce(a.f, a.frequency, 0) = 0 THEN 1
      WHEN a.f BETWEEN 1 AND 5 THEN a.f
      WHEN a.frequency BETWEEN 1 AND 5 THEN a.frequency
      ELSE 1
    END AS f,
    -- M calculated from revenue_by_client
    COALESCE(mr.m_score, 1) AS m,
    COALESCE(mr.media_mensal, a.valor_total_mes) AS valor_total,
    a.generated_at AS ultimo_evento
  FROM rfms_analyses a 
  JOIN last_batch lb ON a.generated_at = lb.g
  LEFT JOIN cs_company_summary cs ON normalize_company_name(cs.company_name) = normalize_company_name(COALESCE(a.empresa, a.customer_id))
  LEFT JOIN rfms_monetary_from_revenue mr ON normalize_company_name(mr.cliente_nome) = normalize_company_name(COALESCE(a.empresa, a.customer_id))
  WHERE COALESCE(a.pagamento_status_mes, '') != 'SEM_COBRANCA'
),
cells AS (
  SELECT *,
         ceil((f+m)/2.0)::int AS fm
  FROM norm
  WHERE r BETWEEN 1 AND 5 AND f BETWEEN 1 AND 5 AND m BETWEEN 1 AND 5
),
filtered AS (
  SELECT * FROM cells
  WHERE r = _r AND fm = _fm
    AND (_search IS NULL OR lower(name) LIKE lower('%'||_search||'%'))
    AND (_segments IS NULL OR segment = ANY(_segments))
)
SELECT customer_id, name, segment, r, f, m, valor_total, ultimo_evento
FROM filtered
ORDER BY
  CASE WHEN _sort = 'm_desc' THEN m END DESC NULLS LAST,
  CASE WHEN _sort = 'f_desc' THEN f END DESC NULLS LAST,
  CASE WHEN _sort = 'valor_desc' THEN valor_total END DESC NULLS LAST,
  CASE WHEN _sort = 'name_asc' THEN name END ASC NULLS LAST
LIMIT _lim OFFSET _off;
$function$;

-- 5. Update matrix views to use new M from revenue
DROP VIEW IF EXISTS public.rfv_matrix_from_pipeline_v1;
CREATE OR REPLACE VIEW public.rfv_matrix_from_pipeline_v1 AS
WITH last_batch AS (SELECT max(generated_at) g FROM rfms_analyses),
enriched AS (
  SELECT
    a.customer_id,
    CASE
      WHEN cs.last_contact_date IS NULL THEN 1
      WHEN EXTRACT(day FROM now() - cs.last_contact_date) <= 7 THEN 5
      WHEN EXTRACT(day FROM now() - cs.last_contact_date) <= 30 THEN 4
      WHEN EXTRACT(day FROM now() - cs.last_contact_date) <= 60 THEN 3
      WHEN EXTRACT(day FROM now() - cs.last_contact_date) <= 90 THEN 2
      ELSE 1
    END AS r,
    COALESCE(a.f, a.frequency, 1) AS f,
    COALESCE(mr.m_score, 1) AS m,
    lb.g AS generated_at
  FROM rfms_analyses a 
  JOIN last_batch lb ON a.generated_at = lb.g
  LEFT JOIN cs_company_summary cs ON normalize_company_name(cs.company_name) = normalize_company_name(COALESCE(a.empresa, a.customer_id))
  LEFT JOIN rfms_monetary_from_revenue mr ON normalize_company_name(mr.cliente_nome) = normalize_company_name(COALESCE(a.empresa, a.customer_id))
  WHERE COALESCE(a.pagamento_status_mes, '') != 'SEM_COBRANCA'
),
matrix AS (
  SELECT
    r,
    ceil((f + m) / 2.0)::int AS fm,
    COUNT(*) AS total,
    generated_at
  FROM enriched
  WHERE r BETWEEN 1 AND 5 AND f BETWEEN 1 AND 5 AND m BETWEEN 1 AND 5
  GROUP BY r, ceil((f + m) / 2.0)::int, generated_at
),
grand_total AS (
  SELECT SUM(total) AS gt FROM matrix
)
SELECT 
  m.r,
  m.fm,
  m.total,
  ROUND(m.total * 100.0 / NULLIF(gt.gt, 0), 1) AS pct,
  m.generated_at
FROM matrix m
CROSS JOIN grand_total gt;

DROP VIEW IF EXISTS public.rfv_matrix_segment_breakdown_v1;
CREATE OR REPLACE VIEW public.rfv_matrix_segment_breakdown_v1 AS
WITH last_batch AS (SELECT max(generated_at) g FROM rfms_analyses),
enriched AS (
  SELECT
    a.customer_id,
    a.segment,
    CASE
      WHEN cs.last_contact_date IS NULL THEN 1
      WHEN EXTRACT(day FROM now() - cs.last_contact_date) <= 7 THEN 5
      WHEN EXTRACT(day FROM now() - cs.last_contact_date) <= 30 THEN 4
      WHEN EXTRACT(day FROM now() - cs.last_contact_date) <= 60 THEN 3
      WHEN EXTRACT(day FROM now() - cs.last_contact_date) <= 90 THEN 2
      ELSE 1
    END AS r,
    COALESCE(a.f, a.frequency, 1) AS f,
    COALESCE(mr.m_score, 1) AS m,
    lb.g AS generated_at
  FROM rfms_analyses a 
  JOIN last_batch lb ON a.generated_at = lb.g
  LEFT JOIN cs_company_summary cs ON normalize_company_name(cs.company_name) = normalize_company_name(COALESCE(a.empresa, a.customer_id))
  LEFT JOIN rfms_monetary_from_revenue mr ON normalize_company_name(mr.cliente_nome) = normalize_company_name(COALESCE(a.empresa, a.customer_id))
  WHERE COALESCE(a.pagamento_status_mes, '') != 'SEM_COBRANCA'
)
SELECT
  r,
  ceil((f + m) / 2.0)::int AS fm,
  segment,
  COUNT(*) AS qtd,
  MAX(generated_at) AS generated_at
FROM enriched
WHERE r BETWEEN 1 AND 5 AND f BETWEEN 1 AND 5 AND m BETWEEN 1 AND 5
GROUP BY r, ceil((f + m) / 2.0)::int, segment;
