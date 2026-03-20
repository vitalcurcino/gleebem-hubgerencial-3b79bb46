CREATE TABLE IF NOT EXISTS public.quality_area_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  area_id UUID NOT NULL REFERENCES public.quality_areas(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_quality_area_categories_area_id
  ON public.quality_area_categories (area_id);

CREATE UNIQUE INDEX IF NOT EXISTS uq_quality_area_categories_area_name
  ON public.quality_area_categories (area_id, lower(name));

ALTER TABLE public.quality_area_categories ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'quality_area_categories'
      AND policyname = 'Authenticated users can view quality_area_categories'
  ) THEN
    CREATE POLICY "Authenticated users can view quality_area_categories"
      ON public.quality_area_categories
      FOR SELECT
      TO authenticated
      USING (true);
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'quality_area_categories'
      AND policyname = 'Admins can manage quality_area_categories'
  ) THEN
    CREATE POLICY "Admins can manage quality_area_categories"
      ON public.quality_area_categories
      FOR ALL
      TO authenticated
      USING (public.has_role(auth.uid(), 'admin'::app_role))
      WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'quality_area_categories'
      AND policyname = 'Colaboradores can manage quality_area_categories'
  ) THEN
    CREATE POLICY "Colaboradores can manage quality_area_categories"
      ON public.quality_area_categories
      FOR ALL
      TO authenticated
      USING (public.has_role(auth.uid(), 'colaborador'::app_role))
      WITH CHECK (public.has_role(auth.uid(), 'colaborador'::app_role));
  END IF;
END $$;