-- Tabela para armazenar snapshots de configuração de margem por mês
CREATE TABLE public.margin_monthly_snapshots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  mes_referencia TEXT NOT NULL UNIQUE,
  tax_percentage NUMERIC NOT NULL DEFAULT 0,
  supplier_costs JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by UUID REFERENCES auth.users(id),
  notes TEXT
);

-- Enable RLS
ALTER TABLE public.margin_monthly_snapshots ENABLE ROW LEVEL SECURITY;

-- Policy: Only admins can manage snapshots
CREATE POLICY "Admins can manage margin_monthly_snapshots"
ON public.margin_monthly_snapshots
FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role));

-- Create trigger for automatic timestamp updates
CREATE TRIGGER update_margin_monthly_snapshots_updated_at
BEFORE UPDATE ON public.margin_monthly_snapshots
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();