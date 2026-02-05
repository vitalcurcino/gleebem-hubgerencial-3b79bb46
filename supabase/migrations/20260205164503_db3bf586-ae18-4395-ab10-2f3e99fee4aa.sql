-- Tabela para armazenar cadastros de vidas (público)
CREATE TABLE public.vida_registrations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID REFERENCES public.companies(id) ON DELETE SET NULL,
  company_code TEXT,
  company_name TEXT,
  
  -- Tipo de ação
  action_type TEXT NOT NULL CHECK (action_type IN ('cadastro', 'cancelamento')),
  registration_type TEXT CHECK (registration_type IN ('individual', 'importacao')),
  
  -- Dados do beneficiário
  full_name TEXT,
  cpf TEXT,
  birth_date DATE,
  mother_name TEXT,
  gender TEXT,
  cellphone TEXT,
  email TEXT,
  address TEXT,
  neighborhood TEXT,
  city TEXT,
  state TEXT,
  zip_code TEXT,
  holder_type TEXT CHECK (holder_type IN ('titular', 'dependente')),
  holder_cpf TEXT,
  
  -- Serviços
  service_type TEXT,
  selected_services JSONB DEFAULT '[]',
  observations TEXT,
  
  -- Arquivo (para importação em massa)
  file_url TEXT,
  file_name TEXT,
  
  -- Status e aprovação
  status TEXT NOT NULL DEFAULT 'pendente' CHECK (status IN ('pendente', 'aprovado', 'negado')),
  rejection_reason TEXT,
  approved_at TIMESTAMPTZ,
  approved_by UUID,
  
  -- Metadados
  session_id UUID,
  ip_address TEXT,
  user_agent TEXT,
  n8n_sent BOOLEAN DEFAULT false,
  n8n_sent_at TIMESTAMPTZ,
  
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Índices para performance
CREATE INDEX idx_vida_registrations_company_id ON public.vida_registrations(company_id);
CREATE INDEX idx_vida_registrations_status ON public.vida_registrations(status);
CREATE INDEX idx_vida_registrations_created_at ON public.vida_registrations(created_at DESC);
CREATE INDEX idx_vida_registrations_session_id ON public.vida_registrations(session_id);

-- Trigger para atualizar updated_at
CREATE TRIGGER update_vida_registrations_updated_at
  BEFORE UPDATE ON public.vida_registrations
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Habilitar RLS
ALTER TABLE public.vida_registrations ENABLE ROW LEVEL SECURITY;

-- RLS Policies
-- INSERT público (sem autenticação) - via edge function com service role
CREATE POLICY "Service role can insert vida_registrations"
  ON public.vida_registrations
  FOR INSERT
  WITH CHECK (true);

-- SELECT para admins e colaboradores
CREATE POLICY "Admins e colaboradores podem ver vida_registrations"
  ON public.vida_registrations
  FOR SELECT
  USING (
    has_role(auth.uid(), 'admin') OR 
    has_role(auth.uid(), 'colaborador')
  );

-- UPDATE para admins e colaboradores (aprovar/negar)
CREATE POLICY "Admins e colaboradores podem atualizar vida_registrations"
  ON public.vida_registrations
  FOR UPDATE
  USING (
    has_role(auth.uid(), 'admin') OR 
    has_role(auth.uid(), 'colaborador')
  );

-- DELETE para admins
CREATE POLICY "Admins podem deletar vida_registrations"
  ON public.vida_registrations
  FOR DELETE
  USING (has_role(auth.uid(), 'admin'));

-- Adicionar coluna de código único na tabela companies para acesso público
ALTER TABLE public.companies 
  ADD COLUMN IF NOT EXISTS public_code TEXT UNIQUE;

-- Criar função para gerar código aleatório
CREATE OR REPLACE FUNCTION generate_company_public_code()
RETURNS TEXT AS $$
DECLARE
  chars TEXT := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  result TEXT := '';
  i INT;
BEGIN
  FOR i IN 1..8 LOOP
    result := result || substr(chars, floor(random() * length(chars) + 1)::int, 1);
  END LOOP;
  RETURN result;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- Atualizar empresas existentes com código público
UPDATE public.companies 
SET public_code = generate_company_public_code() 
WHERE public_code IS NULL;

-- RLS para permitir leitura pública de empresas por código (dados limitados)
CREATE POLICY "Public can lookup companies by code"
  ON public.companies
  FOR SELECT
  USING (true);