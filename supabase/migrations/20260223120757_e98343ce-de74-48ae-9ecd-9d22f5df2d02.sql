
-- Add column for goals that only count after reaching 100%
ALTER TABLE public.pdi_goals
ADD COLUMN only_counts_after_100 boolean NOT NULL DEFAULT false;

COMMENT ON COLUMN public.pdi_goals.only_counts_after_100 IS 'Se verdadeiro, a bonificação só é calculada após atingir 100% da meta';
