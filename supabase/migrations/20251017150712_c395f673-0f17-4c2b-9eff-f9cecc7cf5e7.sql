-- B) Distribuição por segment por célula
create or replace view rfv_matrix_segment_breakdown_v1 as
with last_batch as (select max(generated_at) g from rfms_analyses),
norm as (
  select
    case 
      when coalesce(r, 0) = 0 then 1
      when r between 1 and 5 then r
      when recency_days = 0 then 1
      when recency_days between 1 and 5 then recency_days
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
    segment
  from rfms_analyses a join last_batch lb on a.generated_at = lb.g
)
select
  r,
  ceil((f + m)/2.0)::int as fm,
  segment,
  count(*) as qtd
from norm
where r between 1 and 5 and f between 1 and 5 and m between 1 and 5
group by r, ceil((f+m)/2.0), segment
order by r, fm, qtd desc;

-- C) Clientes da célula — paginação + busca + filtro segment
create or replace function rfv_cell_clients(
  _r int,
  _fm int,
  _search text default null,
  _segments text[] default null,
  _sort text default 'm_desc',
  _lim int default 25,
  _off int default 0
)
returns table (
  customer_id text,
  name text,
  segment text,
  r int,
  f int,
  m int,
  valor_total numeric,
  ultimo_evento timestamp with time zone
)
language sql
as $$
with last_batch as (select max(generated_at) g from rfms_analyses),
norm as (
  select
    a.customer_id::text,
    coalesce(a.empresa, a.customer_id) as name,
    a.segment,
    case 
      when coalesce(a.r, 0) = 0 then 1
      when a.r between 1 and 5 then a.r
      when a.recency_days = 0 then 1
      when a.recency_days between 1 and 5 then a.recency_days
      else 1
    end as r,
    case 
      when coalesce(a.f, a.frequency, 0) = 0 then 1
      when a.f between 1 and 5 then a.f
      when a.frequency between 1 and 5 then a.frequency
      else 1
    end as f,
    case 
      when coalesce(a.m, a.monetary, 0) = 0 then 1
      when a.m between 1 and 5 then a.m
      when a.monetary between 1 and 5 then a.monetary
      else 1
    end as m,
    a.valor_total_mes as valor_total,
    a.generated_at as ultimo_evento
  from rfms_analyses a join last_batch lb on a.generated_at = lb.g
),
cells as (
  select *,
         ceil((f+m)/2.0)::int as fm
  from norm
  where r between 1 and 5 and f between 1 and 5 and m between 1 and 5
),
filtered as (
  select * from cells
  where r = _r and fm = _fm
    and (_search is null or lower(name) like lower('%'||_search||'%'))
    and (_segments is null or segment = any(_segments))
)
select customer_id, name, segment, r, f, m, valor_total, ultimo_evento
from filtered
order by
  case when _sort = 'm_desc' then m end desc nulls last,
  case when _sort = 'f_desc' then f end desc nulls last,
  case when _sort = 'valor_desc' then valor_total end desc nulls last,
  case when _sort = 'name_asc' then name end asc nulls last
limit _lim offset _off;
$$;