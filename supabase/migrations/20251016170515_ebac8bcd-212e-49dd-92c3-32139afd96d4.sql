-- Add unique constraint for upsert operations on rfms_analyses
-- This allows the webhook to properly upsert based on customer_id and generated_at

ALTER TABLE public.rfms_analyses 
ADD CONSTRAINT ux_rfms_customer_generated UNIQUE (customer_id, generated_at);