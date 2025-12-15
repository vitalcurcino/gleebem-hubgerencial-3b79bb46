-- Tabela para armazenar vidas ativas por empresa/mês
CREATE TABLE public.company_lives_monthly (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  mes_referencia TEXT NOT NULL,
  empresa TEXT NOT NULL,
  vidas_ativas INTEGER NOT NULL DEFAULT 0,
  servicos JSONB DEFAULT '{}',
  subgrupos JSONB DEFAULT '{}',
  cnpjs JSONB DEFAULT '{}',
  raw JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(mes_referencia, empresa)
);

-- Tabela para totais mensais
CREATE TABLE public.lives_monthly_summary (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  mes_referencia TEXT NOT NULL UNIQUE,
  total_vidas INTEGER NOT NULL DEFAULT 0,
  servicos_totais JSONB DEFAULT '{}',
  raw JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.company_lives_monthly ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lives_monthly_summary ENABLE ROW LEVEL SECURITY;

-- Policies for company_lives_monthly
CREATE POLICY "Admins can view company_lives_monthly"
  ON public.company_lives_monthly FOR SELECT
  USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Service role can insert company_lives_monthly"
  ON public.company_lives_monthly FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Service role can update company_lives_monthly"
  ON public.company_lives_monthly FOR UPDATE
  USING (true);

CREATE POLICY "Service role can delete company_lives_monthly"
  ON public.company_lives_monthly FOR DELETE
  USING (true);

-- Policies for lives_monthly_summary
CREATE POLICY "Admins can view lives_monthly_summary"
  ON public.lives_monthly_summary FOR SELECT
  USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Service role can insert lives_monthly_summary"
  ON public.lives_monthly_summary FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Service role can update lives_monthly_summary"
  ON public.lives_monthly_summary FOR UPDATE
  USING (true);

CREATE POLICY "Service role can delete lives_monthly_summary"
  ON public.lives_monthly_summary FOR DELETE
  USING (true);

-- Trigger for updated_at
CREATE TRIGGER update_company_lives_monthly_updated_at
  BEFORE UPDATE ON public.company_lives_monthly
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER update_lives_monthly_summary_updated_at
  BEFORE UPDATE ON public.lives_monthly_summary
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();