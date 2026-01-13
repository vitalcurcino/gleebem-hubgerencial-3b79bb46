-- Atualizar função rfv_cell_clients para excluir empresas da tabela rfms_health_exclusions
CREATE OR REPLACE FUNCTION public.rfv_cell_clients(_r integer, _fm integer, _search text DEFAULT NULL::text, _segments text[] DEFAULT NULL::text[], _sort text DEFAULT 'm_desc'::text, _lim integer DEFAULT 25, _off integer DEFAULT 0)
 RETURNS TABLE(customer_id text, name text, segment text, r integer, f integer, m integer, valor_total numeric, ultimo_evento timestamp with time zone)
 LANGUAGE sql
 SET search_path TO 'public'
AS $function$
WITH last_batch AS (SELECT max(generated_at) g FROM rfms_analyses),
excluded AS (SELECT customer_id FROM rfms_health_exclusions),
norm AS (
  SELECT
    a.customer_id::text,
    coalesce(a.empresa, a.customer_id) AS name,
    a.segment,
    CASE
      WHEN cs.last_contact_date IS NULL THEN 1
      WHEN EXTRACT(day FROM now() - cs.last_contact_date) <= 7 THEN 5
      WHEN EXTRACT(day FROM now() - cs.last_contact_date) <= 30 THEN 4
      WHEN EXTRACT(day FROM now() - cs.last_contact_date) <= 60 THEN 3
      WHEN EXTRACT(day FROM now() - cs.last_contact_date) <= 90 THEN 2
      ELSE 1
    END AS r,
    CASE 
      WHEN coalesce(a.f, a.frequency, 0) = 0 THEN 1
      WHEN a.f BETWEEN 1 AND 5 THEN a.f
      WHEN a.frequency BETWEEN 1 AND 5 THEN a.frequency
      ELSE 1
    END AS f,
    COALESCE(mr.m_score, 1) AS m,
    COALESCE(mr.media_mensal, a.valor_total_mes) AS valor_total,
    a.generated_at AS ultimo_evento
  FROM rfms_analyses a 
  JOIN last_batch lb ON a.generated_at = lb.g
  LEFT JOIN cs_company_summary cs ON normalize_company_name(cs.company_name) = normalize_company_name(COALESCE(a.empresa, a.customer_id))
  LEFT JOIN rfms_monetary_from_revenue mr ON mr.cliente_nome_norm = normalize_company_name(COALESCE(a.empresa, a.customer_id))
  WHERE COALESCE(a.pagamento_status_mes, '') != 'SEM_COBRANCA'
    AND a.customer_id NOT IN (SELECT customer_id FROM excluded)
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

-- Atualizar view rfv_matrix_from_pipeline_v1 para excluir empresas
DROP VIEW IF EXISTS rfv_matrix_from_pipeline_v1;
CREATE VIEW rfv_matrix_from_pipeline_v1 AS
WITH last_batch AS (
  SELECT max(generated_at) AS g FROM rfms_analyses
),
excluded AS (
  SELECT customer_id FROM rfms_health_exclusions
),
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
  LEFT JOIN rfms_monetary_from_revenue mr ON mr.cliente_nome_norm = normalize_company_name(COALESCE(a.empresa, a.customer_id))
  WHERE COALESCE(a.pagamento_status_mes, '') <> 'SEM_COBRANCA'
    AND a.customer_id NOT IN (SELECT customer_id FROM excluded)
),
matrix AS (
  SELECT 
    r,
    ceil((f + m) / 2.0)::integer AS fm,
    count(*) AS total,
    generated_at
  FROM enriched
  WHERE r >= 1 AND r <= 5 AND f >= 1 AND f <= 5 AND m >= 1 AND m <= 5
  GROUP BY r, ceil((f + m) / 2.0)::integer, generated_at
),
grand_total AS (
  SELECT sum(total) AS gt FROM matrix
)
SELECT 
  m.r,
  m.fm,
  m.total,
  round(m.total * 100.0 / NULLIF(gt.gt, 0), 1) AS pct,
  m.generated_at
FROM matrix m
CROSS JOIN grand_total gt;

-- Atualizar view rfv_matrix_segment_breakdown_v1 para excluir empresas
DROP VIEW IF EXISTS rfv_matrix_segment_breakdown_v1;
CREATE VIEW rfv_matrix_segment_breakdown_v1 AS
WITH last_batch AS (
  SELECT max(generated_at) AS g FROM rfms_analyses
),
excluded AS (
  SELECT customer_id FROM rfms_health_exclusions
),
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
  LEFT JOIN rfms_monetary_from_revenue mr ON mr.cliente_nome_norm = normalize_company_name(COALESCE(a.empresa, a.customer_id))
  WHERE COALESCE(a.pagamento_status_mes, '') <> 'SEM_COBRANCA'
    AND a.customer_id NOT IN (SELECT customer_id FROM excluded)
)
SELECT 
  r,
  ceil((f + m) / 2.0)::integer AS fm,
  segment,
  count(*) AS qtd,
  generated_at
FROM enriched
WHERE r >= 1 AND r <= 5 AND f >= 1 AND f <= 5 AND m >= 1 AND m <= 5
GROUP BY r, ceil((f + m) / 2.0)::integer, segment, generated_at;