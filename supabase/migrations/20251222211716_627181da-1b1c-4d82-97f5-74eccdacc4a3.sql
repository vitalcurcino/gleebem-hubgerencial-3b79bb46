-- Adicionar coluna data_pagamento para faturas pagas
ALTER TABLE public.revenue_entries 
ADD COLUMN IF NOT EXISTS data_pagamento timestamp with time zone;

-- Adicionar coluna mes_pagamento para facilitar queries por mês de pagamento
ALTER TABLE public.revenue_entries 
ADD COLUMN IF NOT EXISTS mes_pagamento text;

-- Criar índice para buscar por mês de pagamento
CREATE INDEX IF NOT EXISTS idx_revenue_entries_mes_pagamento 
ON public.revenue_entries(mes_pagamento);