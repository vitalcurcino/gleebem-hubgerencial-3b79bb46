CREATE TABLE public.quality_area_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  area_id uuid NOT NULL REFERENCES public.quality_areas(id) ON DELETE CASCADE,
  name text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (area_id, name)
);

ALTER TABLE public.quality_area_categories ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage quality_area_categories"
  ON public.quality_area_categories FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Colaboradores can manage quality_area_categories"
  ON public.quality_area_categories FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'colaborador'::app_role));

CREATE POLICY "Authenticated users can view quality_area_categories"
  ON public.quality_area_categories FOR SELECT TO authenticated
  USING (true);

ALTER TABLE public.quality_indicators
  ADD COLUMN IF NOT EXISTS category text DEFAULT NULL;
