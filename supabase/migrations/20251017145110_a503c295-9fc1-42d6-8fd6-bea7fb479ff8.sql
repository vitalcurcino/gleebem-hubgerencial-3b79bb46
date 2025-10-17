-- rfv_matrix_details_v1: retorna clientes por (r,fm) no batch mais recente
create or replace view rfv_matrix_details_v1 as
with lb as (select max(generated_at) g from rfms_analyses),
norm as (
  select
    a.customer_id, a.segment,
    case
      when coalesce(a.r,0) between 1 and 5 then a.r
      when coalesce(a.r,0) = 0 then 5
      when a.recency_days <= 7  then 5
      when a.recency_days <= 14 then 4
      when a.recency_days <= 30 then 3
      when a.recency_days <= 60 then 2
      else 1
    end as r_score,
    nullif(coalesce(a.f, a.frequency), 0)::numeric as f_raw,
    nullif(coalesce(a.m, a.monetary, a.valor_pago_mes), 0)::numeric as m_raw,
    a.generated_at
  from rfms_analyses a join lb on a.generated_at = lb.g
),
ranked as (
  select *,
         coalesce(f_raw,0)*coalesce(m_raw,0) as fm_index,
         ntile(5) over (order by coalesce(f_raw,0)*coalesce(m_raw,0) nulls last) as fm_bucket
  from norm
)
select r_score as r, fm_bucket as fm,
       customer_id,
       coalesce(f_raw,0) as f, coalesce(m_raw,0) as m, segment
from ranked
where r_score between 1 and 5;