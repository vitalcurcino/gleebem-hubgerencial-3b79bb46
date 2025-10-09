-- Criar tabela de serviços
CREATE TABLE IF NOT EXISTS public.services (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  description TEXT,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Habilitar RLS
ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;

-- Políticas RLS para services
CREATE POLICY "Todos podem ver serviços ativos"
ON public.services
FOR SELECT
TO authenticated
USING (is_active = TRUE OR public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins podem inserir serviços"
ON public.services
FOR INSERT
TO authenticated
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins podem atualizar serviços"
ON public.services
FOR UPDATE
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins podem deletar serviços"
ON public.services
FOR DELETE
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

-- Criar tabela de serviços contratados por empresa
CREATE TABLE IF NOT EXISTS public.company_services (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  service_id UUID NOT NULL REFERENCES public.services(id) ON DELETE CASCADE,
  contracted_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE (company_id, service_id)
);

-- Habilitar RLS
ALTER TABLE public.company_services ENABLE ROW LEVEL SECURITY;

-- Políticas RLS para company_services
CREATE POLICY "Usuários podem ver serviços de sua empresa"
ON public.company_services
FOR SELECT
TO authenticated
USING (
  company_id IN (
    SELECT id FROM public.companies WHERE user_id = auth.uid()
  )
);

CREATE POLICY "Admins podem ver todos os serviços contratados"
ON public.company_services
FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins podem inserir serviços contratados"
ON public.company_services
FOR INSERT
TO authenticated
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins podem deletar serviços contratados"
ON public.company_services
FOR DELETE
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

-- Trigger para atualizar updated_at em services
CREATE OR REPLACE FUNCTION public.update_services_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

CREATE TRIGGER update_services_timestamp
BEFORE UPDATE ON public.services
FOR EACH ROW
EXECUTE FUNCTION public.update_services_updated_at();

-- Inserir serviços padrão
INSERT INTO public.services (name, description) VALUES
  ('Telemedicina Básica', 'Consultas online com médicos clínicos gerais'),
  ('Telemedicina Intermediária', 'Consultas online com especialistas'),
  ('Telemedicina Premium', 'Consultas prioritárias e atendimento 24/7'),
  ('Psicologia Online', 'Sessões de psicologia por videochamada'),
  ('Nutrição Online', 'Consultas com nutricionistas'),
  ('Fisioterapia Online', 'Sessões de fisioterapia guiadas'),
  ('Plano Completo', 'Acesso completo a todos os serviços de telemedicina')
ON CONFLICT (name) DO NOTHING;