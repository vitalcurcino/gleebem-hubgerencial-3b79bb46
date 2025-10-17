-- VIEW: rfv_matrix_v1
-- Regra: usa o LOTE mais recente; trata R=0 como "muito recente" (R=5);
-- FM = ntile(5) do produto (frequency * monetary) como proxy de valor.

create or replace view rfv_matrix_v1 as
with latest_batch as (
  select max(generated_at) as generated_at
  from rfms_analyses
),
base as (
  select
    a.customer_id,
    a.segment,
    a.generated_at,
    -- 1) Recência (score 1–5)
    case
      when coalesce(a.r,0) between 1 and 5 then a.r                         -- já veio bucketizado
      when coalesce(a.r,0) = 0 then 5                                       -- R=0 => mais recente
      when a.recency_days is null then null
      when a.recency_days <= 7  then 5
      when a.recency_days <= 14 then 4
      when a.recency_days <= 30 then 3
      when a.recency_days <= 60 then 2
      else 1
    end as r_score,
    -- 2) F e M "brutos"
    nullif(coalesce(a.f, a.frequency), 0)::numeric as f_raw,
    nullif(coalesce(a.m, a.monetary, a.valor_pago_mes), 0)::numeric as m_raw
  from rfms_analyses a
  join latest_batch lb on a.generated_at = lb.generated_at
),
fm_ranked as (
  select
    *,
    -- índice FM (se não houver valor, cai pra 0)
    coalesce(f_raw,0) * coalesce(m_raw,0) as fm_index
  from base
),
fm_bucketed as (
  select
    customer_id,
    segment,
    r_score,
    case 
      when fm_index is null then 1
      else ntile(5) over (order by fm_index nulls last)
    end as fm_bucket
  from fm_ranked
)
select
  r_score as r,                       -- 1..5
  fm_bucket as fm,                    -- 1..5
  count(*) as total,
  round(100.0 * count(*) / sum(count(*)) over (), 1) as pct
from fm_bucketed
where r_score between 1 and 5
group by r_score, fm_bucket
order by r_score, fm_bucket;