-- Tabela de usuários autorizados a ver módulo de margem
CREATE TABLE public.margin_authorized_users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL UNIQUE,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Tabela de custos por fornecedor (custo por vida)
CREATE TABLE public.margin_supplier_costs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  supplier_name text NOT NULL UNIQUE,
  cost_per_life numeric NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Tabela de configuração de imposto
CREATE TABLE public.margin_tax_config (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tax_percentage numeric NOT NULL DEFAULT 0,
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.margin_authorized_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.margin_supplier_costs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.margin_tax_config ENABLE ROW LEVEL SECURITY;

-- Policies para margin_authorized_users
CREATE POLICY "Admins can view margin_authorized_users"
ON public.margin_authorized_users FOR SELECT
USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can insert margin_authorized_users"
ON public.margin_authorized_users FOR INSERT
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can delete margin_authorized_users"
ON public.margin_authorized_users FOR DELETE
USING (has_role(auth.uid(), 'admin'::app_role));

-- Policies para margin_supplier_costs
CREATE POLICY "Admins can view margin_supplier_costs"
ON public.margin_supplier_costs FOR SELECT
USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can manage margin_supplier_costs"
ON public.margin_supplier_costs FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role));

-- Policies para margin_tax_config
CREATE POLICY "Admins can view margin_tax_config"
ON public.margin_tax_config FOR SELECT
USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can manage margin_tax_config"
ON public.margin_tax_config FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role));

-- Inserir fornecedores padrão
INSERT INTO public.margin_supplier_costs (supplier_name, cost_per_life) VALUES
('DOC24', 0),
('Odontosystem', 0),
('Einstein', 0),
('Checkup', 0),
('Sulamérica', 0);

-- Inserir config de imposto padrão
INSERT INTO public.margin_tax_config (tax_percentage) VALUES (0);

-- Trigger para updated_at
CREATE TRIGGER update_margin_supplier_costs_updated_at
BEFORE UPDATE ON public.margin_supplier_costs
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER update_margin_tax_config_updated_at
BEFORE UPDATE ON public.margin_tax_config
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();