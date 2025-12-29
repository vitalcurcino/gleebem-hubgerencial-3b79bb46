-- Add direction column to pdi_goals table
ALTER TABLE public.pdi_goals 
ADD COLUMN direction text NOT NULL DEFAULT 'higher_is_better' 
CHECK (direction IN ('higher_is_better', 'lower_is_better'));