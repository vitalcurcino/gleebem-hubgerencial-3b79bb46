-- Add value_type column to pdi_goals
ALTER TABLE public.pdi_goals 
ADD COLUMN value_type text NOT NULL DEFAULT 'number';

-- Add comment to document the allowed values
COMMENT ON COLUMN public.pdi_goals.value_type IS 'Type of value: number, currency, percentage';