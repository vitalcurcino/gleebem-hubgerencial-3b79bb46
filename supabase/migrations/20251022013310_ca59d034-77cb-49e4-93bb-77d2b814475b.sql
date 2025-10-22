-- Tabela de fila para processar relatórios de saúde
CREATE TABLE IF NOT EXISTS public.health_reports_queue (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  payload JSONB NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'completed', 'failed')),
  error_message TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  processed_at TIMESTAMPTZ
);

-- Índice para buscar pendentes rapidamente
CREATE INDEX IF NOT EXISTS idx_health_reports_queue_status ON public.health_reports_queue(status, created_at);

-- RLS: não precisa pois é interno
ALTER TABLE public.health_reports_queue ENABLE ROW LEVEL SECURITY;

-- Política: apenas serviço pode acessar
CREATE POLICY "Service role full access" ON public.health_reports_queue
  FOR ALL
  USING (auth.role() = 'service_role');