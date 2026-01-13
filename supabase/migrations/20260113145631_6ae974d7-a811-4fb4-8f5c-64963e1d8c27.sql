
-- Fix view to return expected field names (total instead of count, and add pct)
DROP VIEW IF EXISTS rfv_matrix_from_pipeline_v1;

CREATE VIEW rfv_matrix_from_pipeline_v1 AS
WITH matrix_counts AS (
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
    a.generated_at
  FROM rfms_analyses a
  LEFT JOIN cs_company_summary cs ON upper(trim(cs.company_name)) = upper(trim(COALESCE(a.empresa, a.customer_id)))
  WHERE a.generated_at = (SELECT MAX(generated_at) FROM rfms_analyses)
),
total_count AS (
  SELECT COUNT(*)::numeric AS total FROM matrix_counts
)
SELECT
  mc.r,
  mc.fm,
  COUNT(*)::integer AS total,
  ROUND((COUNT(*)::numeric / NULLIF(tc.total, 0)) * 100, 1) AS pct,
  mc.generated_at
FROM matrix_counts mc
CROSS JOIN total_count tc
GROUP BY mc.r, mc.fm, mc.generated_at, tc.total;

-- Also fix rfv_matrix_segment_breakdown_v1 to use correct field names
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
  COUNT(*)::integer AS qtd,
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
