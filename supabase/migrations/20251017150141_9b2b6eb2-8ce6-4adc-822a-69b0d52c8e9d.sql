-- rfv_matrix_from_pipeline_v1: matriz de R x FM usando valores já calculados
create or replace view rfv_matrix_from_pipeline_v1 as
with latest_batch as (
  select max(generated_at) as g from rfms_analyses
),
normalized as (
  select
    -- Normalizar R=0, F=0, M=0 para 1 (só para exibição)
    case 
      when coalesce(r, 0) = 0 then 1
      when r between 1 and 5 then r
      else 1
    end as r,
    case
      when coalesce(f, frequency, 0) = 0 then 1
      when f between 1 and 5 then f
      when frequency between 1 and 5 then frequency
      else 1
    end as f,
    case
      when coalesce(m, monetary, 0) = 0 then 1
      when m between 1 and 5 then m
      when monetary between 1 and 5 then monetary
      else 1
    end as m,
    customer_id,
    segment
  from rfms_analyses a
  join latest_batch lb on a.generated_at = lb.g
),
fm_calculated as (
  select
    r,
    f,
    m,
    -- Calcular FM como média de F e M
    round((f + m) / 2.0) as fm,
    customer_id,
    segment
  from normalized
)
select
  r,
  fm,
  count(*) as total,
  round(100.0 * count(*) / sum(count(*)) over (), 1) as pct
from fm_calculated
group by r, fm;

-- rfv_matrix_cell_details_v1: detalhes dos clientes em uma célula (r, fm)
create or replace view rfv_matrix_cell_details_v1 as
with latest_batch as (
  select max(generated_at) as g from rfms_analyses
),
normalized as (
  select
    case 
      when coalesce(r, 0) = 0 then 1
      when r between 1 and 5 then r
      else 1
    end as r,
    case
      when coalesce(f, frequency, 0) = 0 then 1
      when f between 1 and 5 then f
      when frequency between 1 and 5 then frequency
      else 1
    end as f,
    case
      when coalesce(m, monetary, 0) = 0 then 1
      when m between 1 and 5 then m
      when monetary between 1 and 5 then monetary
      else 1
    end as m,
    customer_id,
    segment
  from rfms_analyses a
  join latest_batch lb on a.generated_at = lb.g
),
fm_calculated as (
  select
    r,
    f,
    m,
    round((f + m) / 2.0) as fm,
    customer_id,
    segment
  from normalized
)
select
  r,
  fm,
  customer_id,
  f,
  m,
  segment
from fm_calculated;