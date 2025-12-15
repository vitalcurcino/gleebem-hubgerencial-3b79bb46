-- Table for partners/intermediaries
CREATE TABLE public.margin_partners (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  notes TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(name)
);

-- Table for partner commissions per client
CREATE TABLE public.margin_partner_commissions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  partner_id UUID NOT NULL REFERENCES public.margin_partners(id) ON DELETE CASCADE,
  cliente_nome TEXT NOT NULL,
  commission_percentage NUMERIC NOT NULL DEFAULT 0,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(partner_id, cliente_nome)
);

-- Enable RLS
ALTER TABLE public.margin_partners ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.margin_partner_commissions ENABLE ROW LEVEL SECURITY;

-- Only admins can manage
CREATE POLICY "Admins can manage margin_partners"
  ON public.margin_partners
  FOR ALL
  USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can manage margin_partner_commissions"
  ON public.margin_partner_commissions
  FOR ALL
  USING (has_role(auth.uid(), 'admin'::app_role));