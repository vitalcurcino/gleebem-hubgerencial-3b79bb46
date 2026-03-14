
-- Non-conformities table
CREATE TABLE public.quality_nonconformities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  entry_id uuid REFERENCES public.quality_entries(id) ON DELETE SET NULL,
  indicator_id uuid REFERENCES public.quality_indicators(id) ON DELETE SET NULL,
  title text NOT NULL,
  description text,
  area text,
  severity text NOT NULL DEFAULT 'media',
  status text NOT NULL DEFAULT 'aberta',
  responsible text,
  root_cause text,
  action_plan jsonb DEFAULT '[]'::jsonb,
  evidence_paths jsonb DEFAULT '[]'::jsonb,
  detected_at date NOT NULL DEFAULT CURRENT_DATE,
  closed_at timestamptz,
  created_by uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.quality_nonconformities ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage quality_nonconformities"
  ON public.quality_nonconformities FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Colaboradores can manage quality_nonconformities"
  ON public.quality_nonconformities FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'colaborador'::app_role));

CREATE POLICY "Users can view own quality_nonconformities"
  ON public.quality_nonconformities FOR SELECT TO authenticated
  USING (created_by = auth.uid());

CREATE POLICY "Users can insert own quality_nonconformities"
  ON public.quality_nonconformities FOR INSERT TO authenticated
  WITH CHECK (created_by = auth.uid());

-- Trigger for updated_at
CREATE TRIGGER set_quality_nc_updated_at
  BEFORE UPDATE ON public.quality_nonconformities
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Storage bucket for NC evidence
INSERT INTO storage.buckets (id, name, public) VALUES ('nc-evidence', 'nc-evidence', false);

-- Storage policies
CREATE POLICY "Authenticated users can upload NC evidence"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'nc-evidence');

CREATE POLICY "Authenticated users can view NC evidence"
  ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'nc-evidence');
