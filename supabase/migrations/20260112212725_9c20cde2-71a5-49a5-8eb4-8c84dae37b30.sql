-- Remover registros com empresa_key vazia ou duplicada
DELETE FROM public.v3_lives_by_company 
WHERE empresa_key = '' OR empresa_key IS NULL;

-- Agora adicionar a constraint unique
ALTER TABLE public.v3_lives_by_company
  ADD CONSTRAINT v3_lives_by_company_empresa_key_summary_unique 
  UNIQUE (empresa_key, summary_id);