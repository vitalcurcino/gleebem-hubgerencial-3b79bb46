
-- Indicadores de qualidade
CREATE TABLE public.quality_indicators (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text,
  unit text NOT NULL DEFAULT '%',
  frequency text NOT NULL DEFAULT 'mensal',
  direction text NOT NULL DEFAULT 'higher_is_better',
  target_value numeric NOT NULL DEFAULT 0,
  owner_email text,
  is_active boolean NOT NULL DEFAULT true,
  created_by uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.quality_indicators ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can view quality_indicators"
  ON public.quality_indicators FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "Admins can manage quality_indicators"
  ON public.quality_indicators FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Colaboradores can manage quality_indicators"
  ON public.quality_indicators FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'colaborador'::app_role));

-- Lançamentos de resultados
CREATE TABLE public.quality_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  indicator_id uuid NOT NULL REFERENCES public.quality_indicators(id) ON DELETE CASCADE,
  period_reference text NOT NULL,
  actual_value numeric NOT NULL,
  observation text,
  status text NOT NULL DEFAULT 'pendente',
  approved_by uuid,
  approved_at timestamptz,
  created_by uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.quality_entries ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can view quality_entries"
  ON public.quality_entries FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can insert quality_entries"
  ON public.quality_entries FOR INSERT TO authenticated
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Admins can manage quality_entries"
  ON public.quality_entries FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Colaboradores can manage quality_entries"
  ON public.quality_entries FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'colaborador'::app_role));

CREATE TRIGGER set_quality_indicators_updated_at
  BEFORE UPDATE ON public.quality_indicators
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER set_quality_entries_updated_at
  BEFORE UPDATE ON public.quality_entries
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
