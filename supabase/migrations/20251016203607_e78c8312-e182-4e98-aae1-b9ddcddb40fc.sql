-- Campos de negócio (top-level)
ALTER TABLE public.rfms_analyses
  ADD COLUMN IF NOT EXISTS empresa text,
  ADD COLUMN IF NOT EXISTS status text,
  ADD COLUMN IF NOT EXISTS motivo text,
  ADD COLUMN IF NOT EXISTS prioridade_int int,
  ADD COLUMN IF NOT EXISTS recomendacao text,

-- RFM e variações
  ADD COLUMN IF NOT EXISTS r int,
  ADD COLUMN IF NOT EXISTS f int,
  ADD COLUMN IF NOT EXISTS m int,
  ADD COLUMN IF NOT EXISTS rfm text,
  ADD COLUMN IF NOT EXISTS recency_dias int,    -- alias p/ recencyDays se vier assim

-- Métricas operacionais/comerciais
  ADD COLUMN IF NOT EXISTS freq30d int,
  ADD COLUMN IF NOT EXISTS sinistralidade30 numeric,
  ADD COLUMN IF NOT EXISTS csat_medio numeric,
  ADD COLUMN IF NOT EXISTS tempo_medio_espera_s int,
  ADD COLUMN IF NOT EXISTS especialidade_principal text,
  ADD COLUMN IF NOT EXISTS vidas_ativas int,

-- Financeiro / cobrança
  ADD COLUMN IF NOT EXISTS mes_referencia text,            -- se preferir, mude p/ date
  ADD COLUMN IF NOT EXISTS pagamento_status_mes text,
  ADD COLUMN IF NOT EXISTS valor_total_mes numeric,
  ADD COLUMN IF NOT EXISTS valor_pago_mes numeric,
  ADD COLUMN IF NOT EXISTS valor_em_aberto_mes numeric,
  ADD COLUMN IF NOT EXISTS faturas_mes int,
  ADD COLUMN IF NOT EXISTS faturas_pagas_mes int,
  ADD COLUMN IF NOT EXISTS pagante boolean,
  ADD COLUMN IF NOT EXISTS needs_ids boolean;