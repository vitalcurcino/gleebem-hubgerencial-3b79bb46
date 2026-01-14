
-- Atualizar rfv_matrix_from_pipeline_v1 para usar o mesmo critério de rfms_enriched
-- (incluir empresas com valor_total > 0 em revenue_by_client)

DROP VIEW IF EXISTS rfv_matrix_from_pipeline_v1;

CREATE OR REPLACE VIEW rfv_matrix_from_pipeline_v1 AS
WITH last_batch AS (
  SELECT max(generated_at) AS g FROM rfms_analyses
),
excluded AS (
  SELECT customer_id FROM rfms_health_exclusions
),
empresas_com_cobranca AS (
  SELECT DISTINCT normalize_company_name(cliente_nome) AS cliente_norm
  FROM revenue_by_client
  WHERE valor_total > 0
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
  LEFT JOIN cs_company_summary cs 
    ON normalize_company_name(cs.company_name) = normalize_company_name(COALESCE(a.empresa, a.customer_id))
  LEFT JOIN rfms_monetary_from_revenue mr 
    ON mr.cliente_nome_norm = normalize_company_name(COALESCE(a.empresa, a.customer_id))
  LEFT JOIN empresas_com_cobranca ec 
    ON ec.cliente_norm = normalize_company_name(COALESCE(a.empresa, a.customer_id))
  WHERE (ec.cliente_norm IS NOT NULL OR COALESCE(a.pagamento_status_mes, '') != 'SEM_COBRANCA')
    AND a.customer_id NOT IN (SELECT customer_id FROM excluded)
),
matrix AS (
  SELECT 
    r,
    ceil((f + m)::numeric / 2.0)::integer AS fm,
    count(*) AS total,
    generated_at
  FROM enriched
  WHERE r BETWEEN 1 AND 5 AND f BETWEEN 1 AND 5 AND m BETWEEN 1 AND 5
  GROUP BY r, ceil((f + m)::numeric / 2.0)::integer, generated_at
),
grand_total AS (
  SELECT sum(total) AS gt FROM matrix
)
SELECT 
  m.r,
  m.fm,
  m.total,
  round(m.total::numeric * 100.0 / NULLIF(gt.gt, 0), 1) AS pct,
  m.generated_at
FROM matrix m
CROSS JOIN grand_total gt;


-- Atualizar rfv_matrix_segment_breakdown_v1 com o mesmo critério
DROP VIEW IF EXISTS rfv_matrix_segment_breakdown_v1;

CREATE OR REPLACE VIEW rfv_matrix_segment_breakdown_v1 AS
WITH last_batch AS (
  SELECT max(generated_at) AS g FROM rfms_analyses
),
excluded AS (
  SELECT customer_id FROM rfms_health_exclusions
),
empresas_com_cobranca AS (
  SELECT DISTINCT normalize_company_name(cliente_nome) AS cliente_norm
  FROM revenue_by_client
  WHERE valor_total > 0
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
  LEFT JOIN cs_company_summary cs 
    ON normalize_company_name(cs.company_name) = normalize_company_name(COALESCE(a.empresa, a.customer_id))
  LEFT JOIN rfms_monetary_from_revenue mr 
    ON mr.cliente_nome_norm = normalize_company_name(COALESCE(a.empresa, a.customer_id))
  LEFT JOIN empresas_com_cobranca ec 
    ON ec.cliente_norm = normalize_company_name(COALESCE(a.empresa, a.customer_id))
  WHERE (ec.cliente_norm IS NOT NULL OR COALESCE(a.pagamento_status_mes, '') != 'SEM_COBRANCA')
    AND a.customer_id NOT IN (SELECT customer_id FROM excluded)
)
SELECT 
  r,
  ceil((f + m)::numeric / 2.0)::integer AS fm,
  segment,
  count(*) AS qtd,
  generated_at
FROM enriched
WHERE r BETWEEN 1 AND 5 AND f BETWEEN 1 AND 5 AND m BETWEEN 1 AND 5
GROUP BY r, ceil((f + m)::numeric / 2.0)::integer, segment, generated_at;


-- Atualizar a função rfv_cell_clients com o mesmo critério
CREATE OR REPLACE FUNCTION rfv_cell_clients(
  _r int, 
  _fm int, 
  _search text DEFAULT NULL, 
  _segments text[] DEFAULT NULL, 
  _sort text DEFAULT 'm_desc', 
  _lim int DEFAULT 20, 
  _off int DEFAULT 0
)
RETURNS TABLE(
  customer_id text, 
  name text, 
  segment text, 
  r int, 
  f int, 
  m int, 
  valor_total numeric, 
  ultimo_evento timestamptz
)
LANGUAGE sql STABLE AS $$
WITH last_batch AS (SELECT max(generated_at) g FROM rfms_analyses),
excluded AS (SELECT customer_id FROM rfms_health_exclusions),
empresas_com_cobranca AS (
  SELECT DISTINCT normalize_company_name(cliente_nome) AS cliente_norm
  FROM revenue_by_client
  WHERE valor_total > 0
),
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
  LEFT JOIN cs_company_summary cs 
    ON normalize_company_name(cs.company_name) = normalize_company_name(COALESCE(a.empresa, a.customer_id))
  LEFT JOIN rfms_monetary_from_revenue mr 
    ON mr.cliente_nome_norm = normalize_company_name(COALESCE(a.empresa, a.customer_id))
  LEFT JOIN empresas_com_cobranca ec 
    ON ec.cliente_norm = normalize_company_name(COALESCE(a.empresa, a.customer_id))
  WHERE (ec.cliente_norm IS NOT NULL OR COALESCE(a.pagamento_status_mes, '') != 'SEM_COBRANCA')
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
$$;
