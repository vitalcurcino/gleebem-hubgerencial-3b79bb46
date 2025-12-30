-- Add goal_type column to differentiate individual vs weighted goals
ALTER TABLE public.pdi_goals 
ADD COLUMN goal_type text NOT NULL DEFAULT 'individual';

-- Add comment for documentation
COMMENT ON COLUMN public.pdi_goals.goal_type IS 'Type of goal: individual (absolute value) or weighted (part of 100% sum)';