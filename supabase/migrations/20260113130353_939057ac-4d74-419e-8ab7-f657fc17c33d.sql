-- Corrigir precisão dos campos de ocupação para NUMERIC(10,4)
-- Permitir valores como 1.0000, 2.6000, etc.
ALTER TABLE public.v3_lives_by_company 
  ALTER COLUMN ocupacao_contratadas TYPE NUMERIC(10,4) USING ocupacao_contratadas::NUMERIC(10,4);

ALTER TABLE public.v3_lives_by_company 
  ALTER COLUMN ocupacao_potencial TYPE NUMERIC(10,4) USING ocupacao_potencial::NUMERIC(10,4);