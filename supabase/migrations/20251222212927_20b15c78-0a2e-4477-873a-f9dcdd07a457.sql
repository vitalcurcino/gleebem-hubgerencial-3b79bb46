-- Adicionar coluna data_pagamento na tabela revenue_by_client
ALTER TABLE public.revenue_by_client 
ADD COLUMN IF NOT EXISTS data_pagamento TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS mes_pagamento TEXT;

-- Criar índice para consultas de "Recebido Anterior"
CREATE INDEX IF NOT EXISTS idx_revenue_by_client_mes_pagamento ON public.revenue_by_client(mes_pagamento);

-- Adicionar colunas de atrasado e em aberto se não existirem
ALTER TABLE public.revenue_by_client 
ADD COLUMN IF NOT EXISTS valor_atrasado NUMERIC DEFAULT 0,
ADD COLUMN IF NOT EXISTS valor_em_aberto NUMERIC DEFAULT 0;