
ALTER TABLE public.pdi_goals 
ADD COLUMN blocked_by_goal_id uuid DEFAULT NULL REFERENCES public.pdi_goals(id) ON DELETE SET NULL;

COMMENT ON COLUMN public.pdi_goals.blocked_by_goal_id 
IS 'If set, bonus for this goal is only paid when the referenced goal reaches 100%';
