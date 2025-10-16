-- Criar tabela rfms_analyses
CREATE TABLE public.rfms_analyses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  source text,
  generated_at timestamptz DEFAULT now(),
  customer_id text,
  recency_days integer,
  frequency integer,
  monetary numeric,
  score text,
  segment text,
  score_total integer,
  prioridade text,
  recomendacao text,
  raw jsonb
);

-- Habilitar RLS
ALTER TABLE public.rfms_analyses ENABLE ROW LEVEL SECURITY;

-- Política: apenas usuários autenticados podem ler
CREATE POLICY "Authenticated users can read rfms_analyses"
ON public.rfms_analyses
FOR SELECT
TO authenticated
USING (true);

-- Índices para performance
CREATE INDEX idx_rfms_analyses_generated_at ON public.rfms_analyses(generated_at DESC);
CREATE INDEX idx_rfms_analyses_segment ON public.rfms_analyses(segment);
CREATE INDEX idx_rfms_analyses_customer_id ON public.rfms_analyses(customer_id);