-- Criar tabela de participantes de eventos
CREATE TABLE public.event_attendees (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID NOT NULL REFERENCES public.company_events(id) ON DELETE CASCADE,
  profile_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  email TEXT NOT NULL,
  name TEXT,
  invite_sent_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Índice para performance
CREATE INDEX idx_event_attendees_event_id ON public.event_attendees(event_id);

-- Habilitar RLS
ALTER TABLE public.event_attendees ENABLE ROW LEVEL SECURITY;

-- Políticas RLS para admins e colaboradores
CREATE POLICY "Admins e colaboradores podem ver participantes"
  ON public.event_attendees FOR SELECT
  USING (has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'colaborador'));

CREATE POLICY "Admins e colaboradores podem inserir participantes"
  ON public.event_attendees FOR INSERT
  WITH CHECK (has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'colaborador'));

CREATE POLICY "Admins e colaboradores podem atualizar participantes"
  ON public.event_attendees FOR UPDATE
  USING (has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'colaborador'));

CREATE POLICY "Admins e colaboradores podem deletar participantes"
  ON public.event_attendees FOR DELETE
  USING (has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'colaborador'));