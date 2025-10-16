-- Migration: RFMS Schema and Unique Index
-- Ensures rfms_analyses table exists with all columns and unique constraint

-- 0) Extensão para gen_random_uuid (idempotente)
create extension if not exists "pgcrypto";

-- 1) Garante a tabela (idempotente)
create table if not exists public.rfms_analyses (
  id uuid primary key default gen_random_uuid(),
  source text,
  generated_at timestamptz not null,
  customer_id text not null,
  recency_days int,
  frequency int,
  monetary numeric,
  score text,
  segment text,
  score_total int,
  prioridade text,
  recomendacao text,
  raw jsonb
);

-- 2) Garante colunas (caso a tabela já exista mas faltem campos)
do $$
begin
  alter table public.rfms_analyses
    add column if not exists source text,
    add column if not exists generated_at timestamptz,
    add column if not exists customer_id text,
    add column if not exists recency_days int,
    add column if not exists frequency int,
    add column if not exists monetary numeric,
    add column if not exists score text,
    add column if not exists segment text,
    add column if not exists score_total int,
    add column if not exists prioridade text,
    add column if not exists recomendacao text,
    add column if not exists raw jsonb;
exception
  when others then
    -- Ignora erros se colunas já existem
    null;
end $$;

-- 3) Checa duplicatas que impediriam o índice único
do $$
begin
  if exists (
    select 1
    from (
      select customer_id, generated_at, count(*) as c
      from public.rfms_analyses
      group by 1,2
      having count(*) > 1
    ) d
  ) then
    raise exception 'Não foi possível criar o índice único (customer_id, generated_at): existem duplicatas na tabela rfms_analyses. Deduplique antes e rode a migration novamente.';
  end if;
end $$;

-- 4) Cria o índice único exigido pelo upsert (idempotente)
do $$
begin
  if not exists (
    select 1
    from pg_indexes
    where schemaname = 'public'
      and indexname  = 'ux_rfms_customer_generated'
  ) then
    execute 'create unique index ux_rfms_customer_generated on public.rfms_analyses (customer_id, generated_at)';
  end if;
end $$;

-- 5) Índice auxiliar por data (opcional, melhora ORDER BY generated_at DESC)
create index if not exists ix_rfms_generated_at_desc
on public.rfms_analyses (generated_at desc);