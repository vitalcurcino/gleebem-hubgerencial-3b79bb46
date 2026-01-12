-- Tabela para armazenar resumo do painel V3 (vidas)
CREATE TABLE public.v3_lives_summary (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  gerado_em TIMESTAMP WITH TIME ZONE NOT NULL,
  total_empresas INTEGER NOT NULL DEFAULT 0,
  total_contratadas INTEGER NOT NULL DEFAULT 0,
  total_potencial INTEGER NOT NULL DEFAULT 0,
  total_cadastradas INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Tabela para armazenar dados por empresa
CREATE TABLE public.v3_lives_by_company (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  summary_id UUID REFERENCES public.v3_lives_summary(id) ON DELETE CASCADE,
  empresa TEXT NOT NULL,
  empresa_key TEXT NOT NULL,
  vidas_contratadas INTEGER NOT NULL DEFAULT 0,
  potencial_vidas INTEGER NOT NULL DEFAULT 0,
  vidas_cadastradas INTEGER NOT NULL DEFAULT 0,
  gap_contratadas INTEGER NOT NULL DEFAULT 0,
  ocupacao_contratadas NUMERIC(5,4),
  ocupacao_potencial NUMERIC(5,4),
  observacao TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Índices para performance
CREATE INDEX idx_v3_lives_summary_gerado_em ON public.v3_lives_summary(gerado_em DESC);
CREATE INDEX idx_v3_lives_by_company_summary_id ON public.v3_lives_by_company(summary_id);
CREATE INDEX idx_v3_lives_by_company_empresa_key ON public.v3_lives_by_company(empresa_key);

-- Habilitar RLS
ALTER TABLE public.v3_lives_summary ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.v3_lives_by_company ENABLE ROW LEVEL SECURITY;

-- Políticas - todos usuários autenticados podem ler
CREATE POLICY "Authenticated users can read v3_lives_summary"
ON public.v3_lives_summary
FOR SELECT
USING (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can read v3_lives_by_company"
ON public.v3_lives_by_company
FOR SELECT
USING (auth.uid() IS NOT NULL);

-- Service role pode inserir (webhook)
CREATE POLICY "Service role can insert v3_lives_summary"
ON public.v3_lives_summary
FOR INSERT
WITH CHECK (true);

CREATE POLICY "Service role can insert v3_lives_by_company"
ON public.v3_lives_by_company
FOR INSERT
WITH CHECK (true);