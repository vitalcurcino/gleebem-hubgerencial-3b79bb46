
-- Add owner_id column to quality_indicators, referencing profiles
ALTER TABLE public.quality_indicators 
  ADD COLUMN owner_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL;

-- Update existing indicators: try to match owner_email to profiles.email
UPDATE public.quality_indicators qi
SET owner_id = p.id
FROM public.profiles p
WHERE qi.owner_email IS NOT NULL 
  AND lower(qi.owner_email) = lower(p.email)
  AND qi.owner_id IS NULL;

-- Drop the old permissive SELECT policy for authenticated users
DROP POLICY IF EXISTS "Authenticated users can view quality_indicators" ON public.quality_indicators;

-- New SELECT policy: admins/colaboradores see all, others see only their own
CREATE POLICY "Users can view own quality_indicators"
  ON public.quality_indicators FOR SELECT
  TO authenticated
  USING (
    has_role(auth.uid(), 'admin'::app_role)
    OR has_role(auth.uid(), 'colaborador'::app_role)
    OR owner_id = auth.uid()
  );

-- Also update quality_entries: users should only see entries for indicators they can see
DROP POLICY IF EXISTS "Authenticated users can view quality_entries" ON public.quality_entries;

CREATE POLICY "Users can view quality_entries for their indicators"
  ON public.quality_entries FOR SELECT
  TO authenticated
  USING (
    has_role(auth.uid(), 'admin'::app_role)
    OR has_role(auth.uid(), 'colaborador'::app_role)
    OR indicator_id IN (
      SELECT id FROM public.quality_indicators WHERE owner_id = auth.uid()
    )
  );
