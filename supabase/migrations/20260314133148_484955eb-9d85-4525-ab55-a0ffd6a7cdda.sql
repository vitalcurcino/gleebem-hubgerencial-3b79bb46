ALTER TABLE public.quality_indicators
  ADD COLUMN IF NOT EXISTS tolerance_lower numeric DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS tolerance_upper numeric DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS area text DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS formula text DEFAULT NULL;