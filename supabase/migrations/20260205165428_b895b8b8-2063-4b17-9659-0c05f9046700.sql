-- Tabela de formulários de cadastro (cada um com link único)
CREATE TABLE public.vida_forms (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Identificação
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  
  -- Empresa vinculada
  company_id UUID REFERENCES companies(id) ON DELETE CASCADE,
  company_name TEXT,
  
  -- Configurações do formulário
  welcome_message TEXT DEFAULT 'Olá! Vamos cadastrar seus benefícios?',
  allow_multiple_registrations BOOLEAN DEFAULT true,
  show_services_selection BOOLEAN DEFAULT true,
  default_action_type TEXT DEFAULT 'cadastro' CHECK (default_action_type IN ('cadastro', 'cancelamento', 'ambos')),
  
  -- Serviços pré-selecionados (se não mostrar seleção)
  preset_services JSONB DEFAULT '[]',
  
  -- Status
  is_active BOOLEAN DEFAULT true,
  expires_at TIMESTAMPTZ,
  
  -- Metadados
  created_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Índice para busca rápida por slug
CREATE UNIQUE INDEX idx_vida_forms_slug ON vida_forms(slug);

-- RLS
ALTER TABLE vida_forms ENABLE ROW LEVEL SECURITY;

-- Qualquer pessoa pode ler formulários ativos (público)
CREATE POLICY "Public can view active forms"
ON vida_forms FOR SELECT
USING (is_active = true AND (expires_at IS NULL OR expires_at > now()));

-- Admins e colaboradores podem gerenciar
CREATE POLICY "Staff can manage forms"
ON vida_forms FOR ALL
USING (has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'colaborador'));

-- Trigger para updated_at
CREATE TRIGGER update_vida_forms_updated_at
BEFORE UPDATE ON vida_forms
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

-- Função para gerar slug único
CREATE OR REPLACE FUNCTION generate_form_slug()
RETURNS TEXT
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  chars TEXT := 'abcdefghjkmnpqrstuvwxyz23456789';
  result TEXT := '';
  i INT;
BEGIN
  FOR i IN 1..8 LOOP
    result := result || substr(chars, floor(random() * length(chars) + 1)::int, 1);
  END LOOP;
  RETURN result;
END;
$$;