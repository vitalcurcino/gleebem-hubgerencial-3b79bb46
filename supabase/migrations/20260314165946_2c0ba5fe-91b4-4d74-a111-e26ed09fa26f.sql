
-- Create quality_areas table to persist areas with their managers
CREATE TABLE public.quality_areas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  manager_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.quality_areas ENABLE ROW LEVEL SECURITY;

-- Admins and colaboradores can manage
CREATE POLICY "Admins can manage quality_areas"
  ON public.quality_areas FOR ALL
  TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Colaboradores can manage quality_areas"
  ON public.quality_areas FOR ALL
  TO authenticated
  USING (has_role(auth.uid(), 'colaborador'::app_role));

CREATE POLICY "Authenticated users can view quality_areas"
  ON public.quality_areas FOR SELECT
  TO authenticated
  USING (true);

-- Seed default areas
INSERT INTO public.quality_areas (name) VALUES
  ('Operações'), ('CS'), ('TI'), ('Atendimento'), ('RH'), ('Suporte'), ('Financeiro'), ('Qualidade');
