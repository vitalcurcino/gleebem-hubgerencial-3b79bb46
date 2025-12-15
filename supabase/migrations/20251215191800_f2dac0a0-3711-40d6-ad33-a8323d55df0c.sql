-- Table for manual vidas ativas overrides for specific clients
CREATE TABLE public.margin_vidas_overrides (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  cliente_nome TEXT NOT NULL,
  vidas_ativas INTEGER NOT NULL DEFAULT 0,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(cliente_nome)
);

-- Enable RLS
ALTER TABLE public.margin_vidas_overrides ENABLE ROW LEVEL SECURITY;

-- Only admins can manage
CREATE POLICY "Admins can manage margin_vidas_overrides"
  ON public.margin_vidas_overrides
  FOR ALL
  USING (has_role(auth.uid(), 'admin'::app_role));

-- Insert initial clients that need manual override
INSERT INTO public.margin_vidas_overrides (cliente_nome, vidas_ativas, notes) VALUES
  ('Banese', 0, 'Dados diferentes - configurar manualmente'),
  ('Minas Telecom - Clientes: MINAS TELECOMUNICACOES', 0, 'Dados diferentes - configurar manualmente'),
  ('Minas Telecom - Clientes: MINAS INFO', 0, 'Dados diferentes - configurar manualmente'),
  ('Top Conta', 0, 'Dados diferentes - configurar manualmente');