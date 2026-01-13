
-- Update rfv_cell_clients function to calculate R from cs_contact_logs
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
    -- R calculated EXCLUSIVELY from cs_contact_logs via cs_company_summary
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
  LEFT JOIN cs_company_summary cs ON upper(trim(cs.company_name)) = upper(trim(COALESCE(a.empresa, a.customer_id)))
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
