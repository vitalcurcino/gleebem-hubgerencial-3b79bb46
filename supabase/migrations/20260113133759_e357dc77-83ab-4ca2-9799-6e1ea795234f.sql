-- Tabela para armazenar empresas excluídas do cálculo de saúde RFMS
CREATE TABLE public.rfms_health_exclusions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  customer_id TEXT NOT NULL UNIQUE,
  empresa TEXT,
  reason TEXT,
  excluded_by TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Comentário na tabela
COMMENT ON TABLE public.rfms_health_exclusions IS 'Empresas que devem ser excluídas do cálculo de saúde no widget RFMS';

-- Enable RLS
ALTER TABLE public.rfms_health_exclusions ENABLE ROW LEVEL SECURITY;

-- Policies: apenas admins e colaboradores podem gerenciar
CREATE POLICY "Colaboradores podem ver exclusões" 
  ON public.rfms_health_exclusions 
  FOR SELECT 
  USING (public.is_colaborador(auth.uid()));

CREATE POLICY "Colaboradores podem criar exclusões" 
  ON public.rfms_health_exclusions 
  FOR INSERT 
  WITH CHECK (public.is_colaborador(auth.uid()));

CREATE POLICY "Colaboradores podem deletar exclusões" 
  ON public.rfms_health_exclusions 
  FOR DELETE 
  USING (public.is_colaborador(auth.uid()));