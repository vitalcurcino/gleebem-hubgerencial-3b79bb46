-- Add servicos column to store service-specific vidas for manual overrides
ALTER TABLE public.margin_vidas_overrides 
ADD COLUMN IF NOT EXISTS servicos jsonb DEFAULT '{}'::jsonb;

-- Add comment to explain the column
COMMENT ON COLUMN public.margin_vidas_overrides.servicos IS 'JSON object mapping service keys to number of lives, e.g. {"CHECKUP": 100, "ODONTO": 50}';