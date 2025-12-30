-- View materializada para RFMS enriquecido com dados internos
-- Cruza rfms_analyses com revenue_by_client e company_lives_monthly

CREATE OR REPLACE VIEW public.rfms_enriched AS
WITH 
-- Último lote de análises RFMS
last_batch AS (
  SELECT MAX(generated_at) AS g FROM rfms_analyses
),
-- Dados de adimplência (últimos 3 meses)
adimplencia AS (
  SELECT 
    UPPER(TRIM(cliente_nome)) AS empresa_norm,
    SUM(valor_total) AS total_faturado,
    SUM(valor_pago) AS total_pago,
    SUM(COALESCE(valor_atrasado, 0)) AS total_atrasado,
    CASE 
      WHEN SUM(valor_total) > 0 THEN 
        ROUND((SUM(valor_pago) / NULLIF(SUM(valor_total), 0)) * 100, 2)
      ELSE 100
    END AS taxa_pagamento,
    CASE 
      WHEN SUM(COALESCE(valor_atrasado, 0)) > 0 OR 
           (SUM(valor_total) > 0 AND SUM(valor_pago) / NULLIF(SUM(valor_total), 0) < 0.7)
      THEN true
      ELSE false
    END AS inadimplente
  FROM revenue_by_client
  WHERE mes_referencia >= TO_CHAR(NOW() - INTERVAL '3 months', 'YYYY-MM')
  GROUP BY UPPER(TRIM(cliente_nome))
),
-- Dados de vidas (comparativo mês atual vs 3 meses atrás)
vidas_atual AS (
  SELECT 
    UPPER(TRIM(empresa)) AS empresa_norm,
    vidas_ativas,
    mes_referencia
  FROM company_lives_monthly
  WHERE mes_referencia = (SELECT MAX(mes_referencia) FROM company_lives_monthly)
),
vidas_anterior AS (
  SELECT 
    UPPER(TRIM(empresa)) AS empresa_norm,
    vidas_ativas,
    mes_referencia
  FROM company_lives_monthly
  WHERE mes_referencia = (
    SELECT MAX(mes_referencia) 
    FROM company_lives_monthly 
    WHERE mes_referencia < (SELECT MAX(mes_referencia) FROM company_lives_monthly)
  )
),
vidas_comparativo AS (
  SELECT 
    va.empresa_norm,
    va.vidas_ativas AS vidas_atual,
    COALESCE(vant.vidas_ativas, va.vidas_ativas) AS vidas_anterior,
    CASE 
      WHEN COALESCE(vant.vidas_ativas, 0) > 0 THEN
        ROUND(((va.vidas_ativas::numeric - COALESCE(vant.vidas_ativas, va.vidas_ativas)::numeric) / 
               NULLIF(COALESCE(vant.vidas_ativas, va.vidas_ativas)::numeric, 0)) * 100, 2)
      ELSE 0
    END AS variacao_percentual,
    CASE 
      WHEN COALESCE(vant.vidas_ativas, 0) > 0 AND
           va.vidas_ativas < vant.vidas_ativas * 0.9
      THEN true
      ELSE false
    END AS perdendo_vidas
  FROM vidas_atual va
  LEFT JOIN vidas_anterior vant ON va.empresa_norm = vant.empresa_norm
),
-- Dados de último contato CS
cs_contato AS (
  SELECT 
    UPPER(TRIM(company_name)) AS empresa_norm,
    last_contact_date,
    EXTRACT(DAY FROM NOW() - last_contact_date)::int AS dias_sem_contato
  FROM cs_company_summary
  WHERE last_contact_date IS NOT NULL
)
SELECT 
  a.id,
  a.customer_id,
  COALESCE(a.empresa, a.customer_id) AS empresa,
  a.generated_at,
  a.source,
  a.segment,
  a.status,
  a.motivo,
  a.recomendacao,
  
  -- R original e corrigido
  a.r AS r_original,
  a.recency_days,
  COALESCE(cs.dias_sem_contato, a.recency_dias, a.recency_days) AS dias_calculado,
  CASE 
    WHEN COALESCE(cs.dias_sem_contato, a.recency_dias, a.recency_days, 999) <= 7 THEN 5
    WHEN COALESCE(cs.dias_sem_contato, a.recency_dias, a.recency_days, 999) <= 30 THEN 4
    WHEN COALESCE(cs.dias_sem_contato, a.recency_dias, a.recency_days, 999) <= 60 THEN 3
    WHEN COALESCE(cs.dias_sem_contato, a.recency_dias, a.recency_days, 999) <= 90 THEN 2
    ELSE 1
  END AS r_corrigido,
  
  -- F mantém original
  a.f,
  a.frequency,
  a.freq30d,
  
  -- M original e enriquecido
  a.m AS m_original,
  a.monetary,
  a.valor_total_mes,
  GREATEST(1, 
    COALESCE(a.m, 3) 
    - CASE WHEN COALESCE(ad.inadimplente, false) THEN 1 ELSE 0 END
    - CASE WHEN COALESCE(vc.perdendo_vidas, false) THEN 1 ELSE 0 END
  ) AS m_enriquecido,
  
  -- Dados de adimplência
  ad.taxa_pagamento,
  ad.total_atrasado,
  COALESCE(ad.inadimplente, false) AS inadimplente,
  
  -- Dados de vidas
  vc.vidas_atual,
  vc.vidas_anterior,
  vc.variacao_percentual AS variacao_vidas,
  COALESCE(vc.perdendo_vidas, false) AS perdendo_vidas,
  
  -- S mantém original
  a.sinistralidade,
  a.sinistralidade30,
  
  -- Score RFM recalculado
  CONCAT(
    CASE 
      WHEN COALESCE(cs.dias_sem_contato, a.recency_dias, a.recency_days, 999) <= 7 THEN '5'
      WHEN COALESCE(cs.dias_sem_contato, a.recency_dias, a.recency_days, 999) <= 30 THEN '4'
      WHEN COALESCE(cs.dias_sem_contato, a.recency_dias, a.recency_days, 999) <= 60 THEN '3'
      WHEN COALESCE(cs.dias_sem_contato, a.recency_dias, a.recency_days, 999) <= 90 THEN '2'
      ELSE '1'
    END,
    COALESCE(a.f::text, '3'),
    GREATEST(1, 
      COALESCE(a.m, 3) 
      - CASE WHEN COALESCE(ad.inadimplente, false) THEN 1 ELSE 0 END
      - CASE WHEN COALESCE(vc.perdendo_vidas, false) THEN 1 ELSE 0 END
    )::text
  ) AS rfm_enriquecido,
  
  -- Outros campos úteis
  a.csat_medio,
  a.tempo_medio_espera_s,
  a.vidas_ativas AS vidas_webhook,
  a.pagamento_status_mes,
  a.raw
  
FROM rfms_analyses a
JOIN last_batch lb ON a.generated_at = lb.g
LEFT JOIN adimplencia ad ON UPPER(TRIM(COALESCE(a.empresa, a.customer_id))) = ad.empresa_norm
LEFT JOIN vidas_comparativo vc ON UPPER(TRIM(COALESCE(a.empresa, a.customer_id))) = vc.empresa_norm
LEFT JOIN cs_contato cs ON UPPER(TRIM(COALESCE(a.empresa, a.customer_id))) = cs.empresa_norm
WHERE COALESCE(a.pagamento_status_mes, '') != 'SEM_COBRANCA';

-- Política RLS para a view
ALTER VIEW public.rfms_enriched OWNER TO postgres;

COMMENT ON VIEW public.rfms_enriched IS 'RFMS enriquecido com dados de adimplência e vidas. R corrigido usando recency real ou último contato CS. M enriquecido com penalidades: -1 se inadimplente, -1 se perdendo vidas.';