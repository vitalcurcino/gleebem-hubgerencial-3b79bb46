
-- Create subscription_plans table
CREATE TABLE public.subscription_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  code text NOT NULL UNIQUE,
  description text,
  price_holder numeric NOT NULL DEFAULT 0,
  price_dependent numeric NOT NULL DEFAULT 0,
  max_dependents integer NOT NULL DEFAULT 0,
  max_consultations integer, -- null = unlimited
  benefits jsonb DEFAULT '[]'::jsonb,
  is_active boolean NOT NULL DEFAULT true,
  is_featured boolean NOT NULL DEFAULT false,
  display_order integer NOT NULL DEFAULT 0,
  highlight_color text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Updated_at trigger
CREATE TRIGGER set_updated_at
  BEFORE UPDATE ON public.subscription_plans
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- RLS
ALTER TABLE public.subscription_plans ENABLE ROW LEVEL SECURITY;

-- Public read
CREATE POLICY "Anyone can read plans"
  ON public.subscription_plans FOR SELECT
  TO anon, authenticated
  USING (true);

-- Admin write
CREATE POLICY "Admins can insert plans"
  ON public.subscription_plans FOR INSERT
  TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update plans"
  ON public.subscription_plans FOR UPDATE
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can delete plans"
  ON public.subscription_plans FOR DELETE
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

-- Seed 3 default plans
INSERT INTO public.subscription_plans (name, code, description, price_holder, price_dependent, max_dependents, max_consultations, benefits, is_active, is_featured, display_order)
VALUES
  ('Básico', 'basic', 'Plano ideal para quem busca atendimento básico de saúde.', 29.90, 19.90, 3, 2, '["Clínico Geral", "Receitas Digitais", "Atestados Digitais"]'::jsonb, true, false, 1),
  ('Intermediário', 'intermediate', 'Equilíbrio entre cobertura e custo-benefício.', 49.90, 29.90, 5, 4, '["Clínico Geral", "Especialistas", "Receitas Digitais", "Atestados Digitais", "Chat com Médico"]'::jsonb, true, true, 2),
  ('Premium', 'premium', 'Cobertura completa com consultas ilimitadas e todos os benefícios.', 79.90, 49.90, 5, NULL, '["Clínico Geral", "Especialistas", "Saúde Mental", "Receitas Digitais", "Atestados Digitais", "Chat com Médico", "Check-up Anual"]'::jsonb, true, false, 3);
