
-- ============================================================
-- Rebuild rfms_enriched with full CTEs: adimplência, vidas, S score
-- ============================================================

DROP VIEW IF EXISTS rfv_matrix_from_pipeline_v1 CASCADE;
DROP VIEW IF EXISTS rfv_matrix_segment_breakdown_v1 CASCADE;
DROP VIEW IF EXISTS rfms_enriched CASCADE;

CREATE OR REPLACE VIEW rfms_enriched AS
WITH last_batch AS (
  SELECT max(generated_at) AS g FROM rfms_analyses
),
empresas_com_cobranca AS (
  SELECT DISTINCT normalize_company_name(cliente_nome) AS cliente_norm
  FROM revenue_by_client
  WHERE valor_total > 0
),
adimplencia AS (
  SELECT
    normalize_company_name(cliente_nome) AS cliente_norm,
    SUM(valor_pago)   AS total_pago,
    SUM(valor_total)  AS total_faturado,
    SUM(valor_pago) / NULLIF(SUM(valor_total), 0) AS taxa_pagamento,
    CASE WHEN SUM(valor_pago) / NULLIF(SUM(valor_total), 0) < 0.85 THEN true ELSE false END AS inadimplente
  FROM revenue_by_client
  WHERE mes_referencia >= to_char(now() - interval '3 months', 'YYYY-MM')
  GROUP BY normalize_company_name(cliente_nome)
),
vidas_atual AS (
  SELECT empresa, vidas_ativas
  FROM company_lives_monthly
  WHERE mes_referencia = (SELECT max(mes_referencia) FROM company_lives_monthly)
),
vidas_anterior AS (
  SELECT empresa, vidas_ativas
  FROM company_lives_monthly
  WHERE mes_referencia = (
    SELECT max(mes_referencia) FROM company_lives_monthly
    WHERE mes_referencia < (SELECT max(mes_referencia) FROM company_lives_monthly)
  )
),
vidas_tres_meses_atras AS (
  SELECT empresa, vidas_ativas
  FROM company_lives_monthly
  WHERE mes_referencia = (
    SELECT mes_referencia FROM (
      SELECT DISTINCT mes_referencia FROM company_lives_monthly ORDER BY mes_referencia DESC LIMIT 3
    ) sub ORDER BY mes_referencia ASC LIMIT 1
  )
),
vidas_comparativo AS (
  SELECT
    va.empresa,
    va.vidas_ativas AS vidas_atual,
    vp.vidas_ativas AS vidas_anterior,
    v3.vidas_ativas AS vidas_3m_atras,
    CASE WHEN vp.vidas_ativas IS NOT NULL AND vp.vidas_ativas > 0
         THEN round(((va.vidas_ativas - vp.vidas_ativas)::numeric / vp.vidas_ativas) * 100, 1)
         ELSE NULL END AS variacao_vidas,
    CASE WHEN vp.vidas_ativas IS NOT NULL AND va.vidas_ativas < vp.vidas_ativas THEN true ELSE false END AS perdendo_vidas,
    CASE WHEN v3.vidas_ativas IS NOT NULL AND v3.vidas_ativas > 0
              AND va.vidas_ativas < (v3.vidas_ativas * 0.85)
         THEN true ELSE false END AS perdendo_vidas_acumulado
  FROM vidas_atual va
  LEFT JOIN vidas_anterior vp ON normalize_company_name(vp.empresa) = normalize_company_name(va.empresa)
  LEFT JOIN vidas_tres_meses_atras v3 ON normalize_company_name(v3.empresa) = normalize_company_name(va.empresa)
)
SELECT
  a.id,
  a.customer_id,
  a.empresa,
  a.segment,
  a.r AS r_original,
  -- R corrigido por CS contact
  CASE
    WHEN cs.last_contact_date IS NULL THEN 1
    WHEN EXTRACT(day FROM now() - cs.last_contact_date) <= 7 THEN 5
    WHEN EXTRACT(day FROM now() - cs.last_contact_date) <= 30 THEN 4
    WHEN EXTRACT(day FROM now() - cs.last_contact_date) <= 60 THEN 3
    WHEN EXTRACT(day FROM now() - cs.last_contact_date) <= 90 THEN 2
    ELSE 1
  END AS r_corrigido,
  COALESCE(a.f, a.frequency, 1) AS f,
  COALESCE(mr.m_score, 1) AS m,
  -- M enriquecido: penaliza se perdendo vidas acumulado
  CASE
    WHEN vc.perdendo_vidas_acumulado = true AND COALESCE(mr.m_score, 1) > 1
    THEN COALESCE(mr.m_score, 1) - 1
    ELSE COALESCE(mr.m_score, 1)
  END AS m_enriquecido,
  -- S score baseado em sinistralidade
  CASE
    WHEN a.sinistralidade IS NULL THEN 3
    WHEN a.sinistralidade <= 70 THEN 5
    WHEN a.sinistralidade <= 85 THEN 4
    WHEN a.sinistralidade <= 100 THEN 3
    WHEN a.sinistralidade <= 120 THEN 2
    ELSE 1
  END AS s_score,
  -- RFM enriquecido string
  (CASE
    WHEN cs.last_contact_date IS NULL THEN 1
    WHEN EXTRACT(day FROM now() - cs.last_contact_date) <= 7 THEN 5
    WHEN EXTRACT(day FROM now() - cs.last_contact_date) <= 30 THEN 4
    WHEN EXTRACT(day FROM now() - cs.last_contact_date) <= 60 THEN 3
    WHEN EXTRACT(day FROM now() - cs.last_contact_date) <= 90 THEN 2
    ELSE 1
  END)::text || '-' ||
  COALESCE(a.f, a.frequency, 1)::text || '-' ||
  (CASE
    WHEN vc.perdendo_vidas_acumulado = true AND COALESCE(mr.m_score, 1) > 1
    THEN COALESCE(mr.m_score, 1) - 1
    ELSE COALESCE(mr.m_score, 1)
  END)::text AS rfm_enriquecido,
  -- Score total RFMS
  (CASE
    WHEN cs.last_contact_date IS NULL THEN 1
    WHEN EXTRACT(day FROM now() - cs.last_contact_date) <= 7 THEN 5
    WHEN EXTRACT(day FROM now() - cs.last_contact_date) <= 30 THEN 4
    WHEN EXTRACT(day FROM now() - cs.last_contact_date) <= 60 THEN 3
    WHEN EXTRACT(day FROM now() - cs.last_contact_date) <= 90 THEN 2
    ELSE 1
  END) +
  COALESCE(a.f, 3) +
  (CASE
    WHEN vc.perdendo_vidas_acumulado = true AND COALESCE(mr.m_score, 1) > 1
    THEN COALESCE(mr.m_score, 1) - 1
    ELSE COALESCE(mr.m_score, 1)
  END) +
  (CASE
    WHEN a.sinistralidade IS NULL THEN 3
    WHEN a.sinistralidade <= 70 THEN 5
    WHEN a.sinistralidade <= 85 THEN 4
    WHEN a.sinistralidade <= 100 THEN 3
    WHEN a.sinistralidade <= 120 THEN 2
    ELSE 1
  END) AS rfms_score_total,
  -- Campos financeiros
  ad.taxa_pagamento,
  COALESCE(ad.inadimplente, false) AS inadimplente,
  COALESCE(vc.perdendo_vidas, false) AS perdendo_vidas,
  vc.variacao_vidas,
  COALESCE(vc.perdendo_vidas_acumulado, false) AS perdendo_vidas_acumulado,
  -- Campos originais preservados
  mr.media_mensal AS receita_bruta_mensal,
  a.sinistralidade,
  a.vidas_ativas AS vidas,
  a.valor_total_mes AS ticket,
  a.generated_at,
  a.recency_days,
  a.recency_dias,
  cs.last_contact_date,
  CASE WHEN cs.last_contact_date IS NULL THEN NULL
       ELSE EXTRACT(day FROM now() - cs.last_contact_date)::int END AS dias_sem_contato,
  cs.contacts_this_month AS contact_this_month,
  CASE WHEN a.segment = ANY(ARRAY['Inativo','Perdido','Cancelado']) THEN true ELSE false END AS churned
FROM rfms_analyses a
JOIN last_batch lb ON a.generated_at = lb.g
LEFT JOIN cs_company_summary cs
  ON normalize_company_name(cs.company_name) = normalize_company_name(COALESCE(a.empresa, a.customer_id))
LEFT JOIN rfms_monetary_from_revenue mr
  ON mr.cliente_nome_norm = normalize_company_name(COALESCE(a.empresa, a.customer_id))
LEFT JOIN empresas_com_cobranca ec
  ON ec.cliente_norm = normalize_company_name(COALESCE(a.empresa, a.customer_id))
LEFT JOIN adimplencia ad
  ON ad.cliente_norm = normalize_company_name(COALESCE(a.empresa, a.customer_id))
LEFT JOIN vidas_comparativo vc
  ON normalize_company_name(vc.empresa) = normalize_company_name(COALESCE(a.empresa, a.customer_id))
WHERE ec.cliente_norm IS NOT NULL
   OR COALESCE(a.pagamento_status_mes, '') != 'SEM_COBRANCA';

-- ============================================================
-- Recreate rfv_matrix_from_pipeline_v1
-- ============================================================
CREATE OR REPLACE VIEW rfv_matrix_from_pipeline_v1 AS
WITH excluded AS (
  SELECT customer_id FROM rfms_health_exclusions
),
base AS (
  SELECT customer_id, r_corrigido AS r, f, m_enriquecido AS m, generated_at
  FROM rfms_enriched
  WHERE customer_id NOT IN (SELECT customer_id FROM excluded)
),
matrix AS (
  SELECT r, ceil((f + m)::numeric / 2.0)::int AS fm, count(*) AS total, generated_at
  FROM base
  WHERE r BETWEEN 1 AND 5 AND f BETWEEN 1 AND 5 AND m BETWEEN 1 AND 5
  GROUP BY r, ceil((f + m)::numeric / 2.0)::int, generated_at
),
grand_total AS (
  SELECT sum(total) AS gt FROM matrix
)
SELECT m.r, m.fm, m.total,
       round(m.total::numeric * 100.0 / NULLIF(gt.gt, 0), 1) AS pct,
       m.generated_at
FROM matrix m CROSS JOIN grand_total gt;

-- ============================================================
-- Recreate rfv_matrix_segment_breakdown_v1
-- ============================================================
CREATE OR REPLACE VIEW rfv_matrix_segment_breakdown_v1 AS
WITH excluded AS (
  SELECT customer_id FROM rfms_health_exclusions
),
base AS (
  SELECT customer_id, segment, r_corrigido AS r, f, m_enriquecido AS m, generated_at
  FROM rfms_enriched
  WHERE customer_id NOT IN (SELECT customer_id FROM excluded)
)
SELECT r, ceil((f + m)::numeric / 2.0)::int AS fm, segment, count(*) AS qtd, generated_at
FROM base
WHERE r BETWEEN 1 AND 5 AND f BETWEEN 1 AND 5 AND m BETWEEN 1 AND 5
GROUP BY r, ceil((f + m)::numeric / 2.0)::int, segment, generated_at;

-- ============================================================
-- Recreate rfv_cell_clients function using enriched scores
-- ============================================================
CREATE OR REPLACE FUNCTION rfv_cell_clients(
  _r int, _fm int,
  _search text DEFAULT NULL,
  _segments text[] DEFAULT NULL,
  _sort text DEFAULT 'm_desc',
  _lim int DEFAULT 20,
  _off int DEFAULT 0
)
RETURNS TABLE(
  customer_id text, name text, segment text,
  r int, f int, m int,
  valor_total numeric, ultimo_evento timestamptz
)
LANGUAGE sql STABLE AS $$
WITH excluded AS (SELECT customer_id FROM rfms_health_exclusions),
base AS (
  SELECT
    e.customer_id::text,
    COALESCE(a.empresa, e.customer_id) AS name,
    e.segment,
    e.r_corrigido AS r,
    e.f,
    e.m_enriquecido AS m,
    COALESCE(e.receita_bruta_mensal, e.ticket) AS valor_total,
    e.generated_at AS ultimo_evento
  FROM rfms_enriched e
  JOIN rfms_analyses a ON a.id = e.id
  WHERE e.customer_id NOT IN (SELECT customer_id FROM excluded)
),
cells AS (
  SELECT *, ceil((f+m)/2.0)::int AS fm FROM base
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
