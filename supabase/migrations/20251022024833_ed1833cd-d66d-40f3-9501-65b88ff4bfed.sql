-- Filtrar empresas com pagamento_status_mes = 'SEM_COBRANCA' das views e funções RFV

-- 1. Atualizar rfv_matrix_from_pipeline_v1
CREATE OR REPLACE VIEW rfv_matrix_from_pipeline_v1 AS
WITH latest_batch AS (
  SELECT max(generated_at) AS g FROM rfms_analyses
),
normalized AS (
  SELECT
    CASE 
      WHEN coalesce(r, 0) = 0 THEN 1
      WHEN r BETWEEN 1 AND 5 THEN r
      ELSE 1
    END AS r,
    CASE
      WHEN coalesce(f, frequency, 0) = 0 THEN 1
      WHEN f BETWEEN 1 AND 5 THEN f
      WHEN frequency BETWEEN 1 AND 5 THEN frequency
      ELSE 1
    END AS f,
    CASE
      WHEN coalesce(m, monetary, 0) = 0 THEN 1
      WHEN m BETWEEN 1 AND 5 THEN m
      WHEN monetary BETWEEN 1 AND 5 THEN monetary
      ELSE 1
    END AS m,
    customer_id,
    segment
  FROM rfms_analyses a
  JOIN latest_batch lb ON a.generated_at = lb.g
  WHERE COALESCE(a.pagamento_status_mes, '') != 'SEM_COBRANCA'
),
fm_calculated AS (
  SELECT
    r,
    f,
    m,
    round((f + m) / 2.0) AS fm,
    customer_id,
    segment
  FROM normalized
)
SELECT
  r,
  fm,
  count(*) AS total,
  round(100.0 * count(*) / sum(count(*)) OVER (), 1) AS pct
FROM fm_calculated
GROUP BY r, fm;

-- 2. Atualizar rfv_matrix_cell_details_v1
CREATE OR REPLACE VIEW rfv_matrix_cell_details_v1 AS
WITH latest_batch AS (
  SELECT max(generated_at) AS g FROM rfms_analyses
),
normalized AS (
  SELECT
    CASE 
      WHEN coalesce(r, 0) = 0 THEN 1
      WHEN r BETWEEN 1 AND 5 THEN r
      ELSE 1
    END AS r,
    CASE
      WHEN coalesce(f, frequency, 0) = 0 THEN 1
      WHEN f BETWEEN 1 AND 5 THEN f
      WHEN frequency BETWEEN 1 AND 5 THEN frequency
      ELSE 1
    END AS f,
    CASE
      WHEN coalesce(m, monetary, 0) = 0 THEN 1
      WHEN m BETWEEN 1 AND 5 THEN m
      WHEN monetary BETWEEN 1 AND 5 THEN monetary
      ELSE 1
    END AS m,
    customer_id,
    segment
  FROM rfms_analyses a
  JOIN latest_batch lb ON a.generated_at = lb.g
  WHERE COALESCE(a.pagamento_status_mes, '') != 'SEM_COBRANCA'
),
fm_calculated AS (
  SELECT
    r,
    f,
    m,
    round((f + m) / 2.0) AS fm,
    customer_id,
    segment
  FROM normalized
)
SELECT
  r,
  fm,
  customer_id,
  f,
  m,
  segment
FROM fm_calculated;

-- 3. Atualizar rfv_matrix_segment_breakdown_v1
CREATE OR REPLACE VIEW rfv_matrix_segment_breakdown_v1 AS
WITH last_batch AS (SELECT max(generated_at) g FROM rfms_analyses),
norm AS (
  SELECT
    CASE 
      WHEN coalesce(r, 0) = 0 THEN 1
      WHEN r BETWEEN 1 AND 5 THEN r
      WHEN recency_days = 0 THEN 1
      WHEN recency_days BETWEEN 1 AND 5 THEN recency_days
      ELSE 1
    END AS r,
    CASE 
      WHEN coalesce(f, frequency, 0) = 0 THEN 1
      WHEN f BETWEEN 1 AND 5 THEN f
      WHEN frequency BETWEEN 1 AND 5 THEN frequency
      ELSE 1
    END AS f,
    CASE 
      WHEN coalesce(m, monetary, 0) = 0 THEN 1
      WHEN m BETWEEN 1 AND 5 THEN m
      WHEN monetary BETWEEN 1 AND 5 THEN monetary
      ELSE 1
    END AS m,
    segment
  FROM rfms_analyses a 
  JOIN last_batch lb ON a.generated_at = lb.g
  WHERE COALESCE(a.pagamento_status_mes, '') != 'SEM_COBRANCA'
)
SELECT
  r,
  ceil((f + m)/2.0)::int AS fm,
  segment,
  count(*) AS qtd
FROM norm
WHERE r BETWEEN 1 AND 5 AND f BETWEEN 1 AND 5 AND m BETWEEN 1 AND 5
GROUP BY r, ceil((f+m)/2.0), segment
ORDER BY r, fm, qtd DESC;

-- 4. Atualizar função rfv_cell_clients
CREATE OR REPLACE FUNCTION rfv_cell_clients(
  _r int,
  _fm int,
  _search text DEFAULT NULL,
  _segments text[] DEFAULT NULL,
  _sort text DEFAULT 'm_desc',
  _lim int DEFAULT 25,
  _off int DEFAULT 0
)
RETURNS TABLE (
  customer_id text,
  name text,
  segment text,
  r int,
  f int,
  m int,
  valor_total numeric,
  ultimo_evento timestamp with time zone
)
LANGUAGE sql
AS $$
WITH last_batch AS (SELECT max(generated_at) g FROM rfms_analyses),
norm AS (
  SELECT
    a.customer_id::text,
    coalesce(a.empresa, a.customer_id) AS name,
    a.segment,
    CASE 
      WHEN coalesce(a.r, 0) = 0 THEN 1
      WHEN a.r BETWEEN 1 AND 5 THEN a.r
      WHEN a.recency_days = 0 THEN 1
      WHEN a.recency_days BETWEEN 1 AND 5 THEN a.recency_days
      ELSE 1
    END AS r,
    CASE 
      WHEN coalesce(a.f, a.frequency, 0) = 0 THEN 1
      WHEN a.f BETWEEN 1 AND 5 THEN a.f
      WHEN a.frequency BETWEEN 1 AND 5 THEN a.frequency
      ELSE 1
    END AS f,
    CASE 
      WHEN coalesce(a.m, a.monetary, 0) = 0 THEN 1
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