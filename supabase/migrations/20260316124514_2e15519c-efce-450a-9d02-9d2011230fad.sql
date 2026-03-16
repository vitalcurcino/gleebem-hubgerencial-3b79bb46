
CREATE TABLE public.quality_indicator_targets (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  indicator_id uuid NOT NULL REFERENCES public.quality_indicators(id) ON DELETE CASCADE,
  period_reference text NOT NULL,
  target_value numeric NOT NULL DEFAULT 0,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  UNIQUE(indicator_id, period_reference)
);

ALTER TABLE public.quality_indicator_targets ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage quality_indicator_targets"
  ON public.quality_indicator_targets FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Colaboradores can manage quality_indicator_targets"
  ON public.quality_indicator_targets FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'colaborador'::app_role));

CREATE POLICY "Users can view targets for their indicators"
  ON public.quality_indicator_targets FOR SELECT TO authenticated
  USING (
    indicator_id IN (
      SELECT id FROM public.quality_indicators WHERE owner_id = auth.uid()
    )
  );
