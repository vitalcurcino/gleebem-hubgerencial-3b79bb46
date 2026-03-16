CREATE TABLE public.quality_indicator_targets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  indicator_id uuid NOT NULL REFERENCES public.quality_indicators(id) ON DELETE CASCADE,
  period_reference text NOT NULL,
  target_value numeric NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (indicator_id, period_reference)
);

ALTER TABLE public.quality_indicator_targets ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can view quality_indicator_targets"
  ON public.quality_indicator_targets FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "Admins can manage quality_indicator_targets"
  ON public.quality_indicator_targets FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Colaboradores can manage quality_indicator_targets"
  ON public.quality_indicator_targets FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'colaborador'::app_role));

CREATE TRIGGER set_quality_indicator_targets_updated_at
  BEFORE UPDATE ON public.quality_indicator_targets
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
