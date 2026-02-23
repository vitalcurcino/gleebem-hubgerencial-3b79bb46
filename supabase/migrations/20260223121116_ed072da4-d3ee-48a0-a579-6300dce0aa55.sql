
ALTER TABLE public.pdi_goals 
ADD COLUMN custom_bonus_tiers jsonb DEFAULT NULL;

COMMENT ON COLUMN public.pdi_goals.custom_bonus_tiers IS 'Custom bonus tiers JSON array. When null, uses default table. Format: [{"min":0,"max":70,"bonusPct":0},{"min":71,"max":85,"bonusPct":50},...]';
