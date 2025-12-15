-- Add new columns for company grouping normalization
ALTER TABLE public.company_lives_monthly
ADD COLUMN IF NOT EXISTS empresa_grupo TEXT,
ADD COLUMN IF NOT EXISTS cnpj_key TEXT;

-- Create index for efficient grouping queries
CREATE INDEX IF NOT EXISTS idx_company_lives_empresa_grupo ON public.company_lives_monthly(empresa_grupo, mes_referencia);
CREATE INDEX IF NOT EXISTS idx_company_lives_cnpj_key ON public.company_lives_monthly(cnpj_key, mes_referencia);

-- Update unique constraint to use cnpj_key for better grouping
-- First drop the old constraint
ALTER TABLE public.company_lives_monthly DROP CONSTRAINT IF EXISTS company_lives_monthly_mes_referencia_empresa_key;

-- Create new unique constraint based on mes_referencia and empresa (original name stays unique)
ALTER TABLE public.company_lives_monthly ADD CONSTRAINT company_lives_monthly_mes_empresa_key UNIQUE (mes_referencia, empresa);