-- Add new fields for goal configuration
ALTER TABLE public.pdi_goals 
ADD COLUMN IF NOT EXISTS bonus_type TEXT NOT NULL DEFAULT 'tabela' CHECK (bonus_type IN ('tabela', 'cheio')),
ADD COLUMN IF NOT EXISTS goal_order INTEGER DEFAULT 1,
ADD COLUMN IF NOT EXISTS counts_for_flag BOOLEAN NOT NULL DEFAULT false;