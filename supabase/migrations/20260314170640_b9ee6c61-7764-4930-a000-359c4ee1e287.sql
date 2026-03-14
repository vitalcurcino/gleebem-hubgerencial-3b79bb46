
-- Junction table for multiple managers per quality area
CREATE TABLE public.quality_area_managers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  area_id uuid NOT NULL REFERENCES public.quality_areas(id) ON DELETE CASCADE,
  manager_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(area_id, manager_id)
);

ALTER TABLE public.quality_area_managers ENABLE ROW LEVEL SECURITY;

-- Migrate existing manager_id data
INSERT INTO public.quality_area_managers (area_id, manager_id)
SELECT id, manager_id FROM public.quality_areas WHERE manager_id IS NOT NULL;

-- RLS policies
CREATE POLICY "Admins can manage quality_area_managers"
  ON public.quality_area_managers FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Colaboradores can manage quality_area_managers"
  ON public.quality_area_managers FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'colaborador'::app_role));

CREATE POLICY "Authenticated users can view quality_area_managers"
  ON public.quality_area_managers FOR SELECT TO authenticated
  USING (true);
