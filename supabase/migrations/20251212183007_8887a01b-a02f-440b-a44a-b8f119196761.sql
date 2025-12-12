-- Adicionar colunas para distinguir valores atrasados vs em aberto por cliente
ALTER TABLE public.revenue_by_client 
ADD COLUMN IF NOT EXISTS valor_atrasado numeric DEFAULT 0,
ADD COLUMN IF NOT EXISTS valor_em_aberto numeric DEFAULT 0;