
CREATE TABLE public.quality_entry_deletions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  entry_id uuid NOT NULL,
  indicator_id uuid NOT NULL,
  indicator_title text NOT NULL,
  period_reference text NOT NULL,
  actual_value numeric NOT NULL,
  observation text,
  original_status text NOT NULL,
  deleted_by uuid NOT NULL,
  deleted_by_email text,
  reason text NOT NULL,
  deleted_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.quality_entry_deletions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage quality_entry_deletions"
  ON public.quality_entry_deletions
  FOR ALL
  TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Colaboradores can view quality_entry_deletions"
  ON public.quality_entry_deletions
  FOR SELECT
  TO authenticated
  USING (has_role(auth.uid(), 'colaborador'::app_role));
