-- Add site column to outbound_prospects
ALTER TABLE public.outbound_prospects
ADD COLUMN IF NOT EXISTS site text;