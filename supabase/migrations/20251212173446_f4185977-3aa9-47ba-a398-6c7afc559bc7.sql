-- Tabela para armazenar resumos mensais de receita
CREATE TABLE public.revenue_monthly_summary (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  mes_referencia TEXT NOT NULL UNIQUE,
  
  -- Totais gerais
  valor_total_em_aberto NUMERIC DEFAULT 0,
  valor_total_recebido NUMERIC DEFAULT 0,
  valor_total_vencido NUMERIC DEFAULT 0,
  valor_total_geral NUMERIC DEFAULT 0,
  
  -- Metadata
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Tabela para armazenar dados por status
CREATE TABLE public.revenue_by_status (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  mes_referencia TEXT NOT NULL,
  status TEXT NOT NULL,
  valor_total NUMERIC DEFAULT 0,
  valor_pago NUMERIC DEFAULT 0,
  valor_nao_pago NUMERIC DEFAULT 0,
  quantidade INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(mes_referencia, status)
);

-- Tabela para armazenar dados por cliente
CREATE TABLE public.revenue_by_client (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  mes_referencia TEXT NOT NULL,
  cliente_nome TEXT NOT NULL,
  valor_total NUMERIC DEFAULT 0,
  valor_pago NUMERIC DEFAULT 0,
  valor_nao_pago NUMERIC DEFAULT 0,
  quantidade INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(mes_referencia, cliente_nome)
);

-- Enable RLS
ALTER TABLE public.revenue_monthly_summary ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.revenue_by_status ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.revenue_by_client ENABLE ROW LEVEL SECURITY;

-- Policies for admins only
CREATE POLICY "Admins can view revenue_monthly_summary"
ON public.revenue_monthly_summary FOR SELECT
USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can view revenue_by_status"
ON public.revenue_by_status FOR SELECT
USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can view revenue_by_client"
ON public.revenue_by_client FOR SELECT
USING (has_role(auth.uid(), 'admin'::app_role));

-- Service role insert policies
CREATE POLICY "Service role insert revenue_monthly_summary"
ON public.revenue_monthly_summary FOR INSERT WITH CHECK (true);

CREATE POLICY "Service role insert revenue_by_status"
ON public.revenue_by_status FOR INSERT WITH CHECK (true);

CREATE POLICY "Service role insert revenue_by_client"
ON public.revenue_by_client FOR INSERT WITH CHECK (true);

-- Indexes
CREATE INDEX idx_revenue_monthly_summary_mes ON public.revenue_monthly_summary(mes_referencia);
CREATE INDEX idx_revenue_by_status_mes ON public.revenue_by_status(mes_referencia);
CREATE INDEX idx_revenue_by_client_mes ON public.revenue_by_client(mes_referencia);

-- Trigger for updated_at
CREATE TRIGGER update_revenue_monthly_summary_updated_at
BEFORE UPDATE ON public.revenue_monthly_summary
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();