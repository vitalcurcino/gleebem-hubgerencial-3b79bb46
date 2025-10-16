-- Rename score column to sinistralidade and change type to numeric (percentage)
ALTER TABLE public.rfms_analyses 
  RENAME COLUMN score TO sinistralidade;

ALTER TABLE public.rfms_analyses 
  ALTER COLUMN sinistralidade TYPE numeric USING sinistralidade::numeric;

COMMENT ON COLUMN public.rfms_analyses.sinistralidade IS 'Sinistralidade em porcentagem';