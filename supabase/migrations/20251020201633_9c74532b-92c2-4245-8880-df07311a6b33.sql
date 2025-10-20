-- Criar tabelas para Relatórios de Saúde Corporativo

-- Tabela principal de relatórios
CREATE TABLE IF NOT EXISTS public.health_reports (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  empresa TEXT NOT NULL,
  periodo_inicio DATE NOT NULL,
  periodo_fim DATE NOT NULL,
  total_consultas INTEGER NOT NULL DEFAULT 0,
  total_usuarios INTEGER,
  media_espera_min NUMERIC(10,2),
  csat NUMERIC(10,2),
  especialidade_principal TEXT,
  economia_total_brl NUMERIC(12,2),
  gerado_em TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  source TEXT DEFAULT 'gleebem',
  raw JSONB,
  CONSTRAINT health_reports_unique_periodo UNIQUE (empresa, periodo_inicio, periodo_fim)
);

-- Índices para melhor performance
CREATE INDEX IF NOT EXISTS idx_health_reports_empresa ON public.health_reports(empresa);
CREATE INDEX IF NOT EXISTS idx_health_reports_periodo ON public.health_reports(periodo_inicio, periodo_fim);
CREATE INDEX IF NOT EXISTS idx_health_reports_gerado_em ON public.health_reports(gerado_em DESC);

-- Tabela de diagnósticos
CREATE TABLE IF NOT EXISTS public.health_report_diagnoses (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  report_id UUID NOT NULL REFERENCES public.health_reports(id) ON DELETE CASCADE,
  rank INTEGER,
  code TEXT,
  name TEXT
);

CREATE INDEX IF NOT EXISTS idx_health_report_diagnoses_report ON public.health_report_diagnoses(report_id);

-- Tabela de economia por especialidade
CREATE TABLE IF NOT EXISTS public.health_report_economy (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  report_id UUID NOT NULL REFERENCES public.health_reports(id) ON DELETE CASCADE,
  especialidade TEXT,
  n_consultas INTEGER,
  valor_medio_brl NUMERIC(12,2),
  valor_total_brl NUMERIC(12,2)
);

CREATE INDEX IF NOT EXISTS idx_health_report_economy_report ON public.health_report_economy(report_id);

-- RLS: Desabilitar para relatórios públicos (sem autenticação)
ALTER TABLE public.health_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.health_report_diagnoses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.health_report_economy ENABLE ROW LEVEL SECURITY;

-- Políticas públicas de leitura (página pública)
CREATE POLICY "Permitir leitura pública de relatórios"
  ON public.health_reports FOR SELECT
  USING (true);

CREATE POLICY "Permitir leitura pública de diagnósticos"
  ON public.health_report_diagnoses FOR SELECT
  USING (true);

CREATE POLICY "Permitir leitura pública de economia"
  ON public.health_report_economy FOR SELECT
  USING (true);