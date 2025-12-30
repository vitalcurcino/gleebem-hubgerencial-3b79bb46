-- Add bonus value column to pdi_goals
ALTER TABLE public.pdi_goals 
ADD COLUMN bonus_value numeric DEFAULT 0;