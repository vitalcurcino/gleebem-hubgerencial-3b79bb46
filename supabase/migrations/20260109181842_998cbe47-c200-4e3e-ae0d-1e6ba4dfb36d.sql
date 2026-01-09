-- Criar tabela de reuniões
CREATE TABLE public.meetings (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  scheduled_at TIMESTAMP WITH TIME ZONE NOT NULL,
  status TEXT NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'completed', 'canceled', 'no_show')),
  lead_name TEXT,
  owner_name TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Index para consultas por data
CREATE INDEX idx_meetings_scheduled_at ON public.meetings(scheduled_at);
CREATE INDEX idx_meetings_status ON public.meetings(status);

-- Habilitar RLS
ALTER TABLE public.meetings ENABLE ROW LEVEL SECURITY;

-- Política de leitura pública (dashboard TV não tem auth)
CREATE POLICY "Todos podem ver reuniões"
ON public.meetings
FOR SELECT
USING (true);

-- Política de insert para admins
CREATE POLICY "Admins podem inserir reuniões"
ON public.meetings
FOR INSERT
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

-- Política de update para admins
CREATE POLICY "Admins podem atualizar reuniões"
ON public.meetings
FOR UPDATE
USING (has_role(auth.uid(), 'admin'::app_role));

-- Política de delete para admins
CREATE POLICY "Admins podem deletar reuniões"
ON public.meetings
FOR DELETE
USING (has_role(auth.uid(), 'admin'::app_role));

-- Habilitar realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.meetings;