-- Atualizar a view rfms_enriched para ignorar o pagamento_status_mes incorreto
-- e usar os dados reais de revenue_by_client para determinar se há cobrança

CREATE OR REPLACE VIEW rfms_enriched AS
WITH last_batch AS (
  SELECT max(rfms_analyses.generated_at) AS g
  FROM rfms_analyses
),
-- Verificar se a empresa tem registros de cobrança na tabela de receita
empresas_com_cobranca AS (
  SELECT DISTINCT normalize_company_name(cliente_nome) AS cliente_norm
  FROM revenue_by_client
  WHERE valor_total > 0
)
SELECT 
  a.id,
  a.customer_id,
  a.empresa,
  a.segment,
  a.r AS r_original,
  CASE
    WHEN cs.last_contact_date IS NULL THEN 1
    WHEN EXTRACT(day FROM now() - cs.last_contact_date) <= 7::numeric THEN 5
    WHEN EXTRACT(day FROM now() - cs.last_contact_date) <= 30::numeric THEN 4
    WHEN EXTRACT(day FROM now() - cs.last_contact_date) <= 60::numeric THEN 3
    WHEN EXTRACT(day FROM now() - cs.last_contact_date) <= 90::numeric THEN 2
    ELSE 1
  END AS r_corrigido,
  COALESCE(a.f, a.frequency, 1) AS f,
  COALESCE(mr.m_score, 1) AS m,
  mr.media_mensal AS receita_bruta_mensal,
  a.sinistralidade,
  a.vidas_ativas AS vidas,
  a.valor_total_mes AS ticket,
  a.generated_at,
  a.recency_days,
  a.recency_dias,
  cs.last_contact_date,
  CASE
    WHEN cs.last_contact_date IS NULL THEN NULL::integer
    ELSE EXTRACT(day FROM now() - cs.last_contact_date)::integer
  END AS dias_sem_contato,
  cs.contacts_this_month AS contact_this_month,
  CASE
    WHEN a.segment = ANY (ARRAY['Inativo'::text, 'Perdido'::text, 'Cancelado'::text]) THEN true
    ELSE false
  END AS churned
FROM rfms_analyses a
JOIN last_batch lb ON a.generated_at = lb.g
LEFT JOIN cs_company_summary cs ON normalize_company_name(cs.company_name) = normalize_company_name(COALESCE(a.empresa, a.customer_id))
LEFT JOIN rfms_monetary_from_revenue mr ON mr.cliente_nome_norm = normalize_company_name(COALESCE(a.empresa, a.customer_id))
LEFT JOIN empresas_com_cobranca ec ON ec.cliente_norm = normalize_company_name(COALESCE(a.empresa, a.customer_id))
WHERE 
  -- Incluir se: tem cobrança real OU o campo pagamento_status_mes não diz SEM_COBRANCA
  ec.cliente_norm IS NOT NULL 
  OR COALESCE(a.pagamento_status_mes, '') <> 'SEM_COBRANCA';