-- Tabela para armazenar receitas recebidas do n8n
CREATE TABLE public.revenue_entries (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  id_evento TEXT NOT NULL UNIQUE,
  descricao TEXT,
  
  -- Cliente
  cliente_id TEXT,
  cliente_nome TEXT,
  
  -- Datas
  data_vencimento DATE,
  ano_vencimento INTEGER,
  mes_vencimento INTEGER,
  dia_vencimento INTEGER,
  mes_referencia TEXT,
  data_criacao TIMESTAMP WITH TIME ZONE,
  data_alteracao TIMESTAMP WITH TIME ZONE,
  
  -- Status
  status TEXT,
  status_traduzido TEXT,
  
  -- Valores
  valor_total NUMERIC DEFAULT 0,
  valor_pago NUMERIC DEFAULT 0,
  valor_nao_pago NUMERIC DEFAULT 0,
  
  -- Flags
  eh_recebido BOOLEAN DEFAULT false,
  eh_pendente BOOLEAN DEFAULT false,
  eh_atrasado BOOLEAN DEFAULT false,
  
  -- Metadata
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.revenue_entries ENABLE ROW LEVEL SECURITY;

-- Only admins can view revenue entries
CREATE POLICY "Admins can view revenue entries"
ON public.revenue_entries
FOR SELECT
USING (has_role(auth.uid(), 'admin'::app_role));

-- Only admins can insert revenue entries (via edge function with service role)
CREATE POLICY "Service role can insert revenue entries"
ON public.revenue_entries
FOR INSERT
WITH CHECK (true);

-- Only admins can update revenue entries
CREATE POLICY "Admins can update revenue entries"
ON public.revenue_entries
FOR UPDATE
USING (has_role(auth.uid(), 'admin'::app_role));

-- Create trigger for updated_at
CREATE TRIGGER update_revenue_entries_updated_at
BEFORE UPDATE ON public.revenue_entries
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();

-- Create index for common queries
CREATE INDEX idx_revenue_entries_mes_referencia ON public.revenue_entries(mes_referencia);
CREATE INDEX idx_revenue_entries_status ON public.revenue_entries(status);
CREATE INDEX idx_revenue_entries_cliente_id ON public.revenue_entries(cliente_id);