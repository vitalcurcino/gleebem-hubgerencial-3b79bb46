
-- Step 1: Add 'partner' role to the app_role enum
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'partner';

-- Step 2: Create partner_users table (extended profile for partners)
CREATE TABLE public.partner_users (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL,
  name text,
  company_name text,
  phone text,
  is_active boolean NOT NULL DEFAULT true,
  created_by uuid REFERENCES auth.users(id),
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.partner_users ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins e colaboradores podem ver parceiros"
  ON public.partner_users FOR SELECT
  USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'colaborador'::app_role));

CREATE POLICY "Admins podem gerenciar parceiros"
  ON public.partner_users FOR ALL
  USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Parceiro pode ver seu próprio perfil"
  ON public.partner_users FOR SELECT
  USING (user_id = auth.uid());

CREATE POLICY "Parceiro pode atualizar seu próprio perfil"
  ON public.partner_users FOR UPDATE
  USING (user_id = auth.uid());

CREATE TRIGGER update_partner_users_updated_at
  BEFORE UPDATE ON public.partner_users
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Step 3: Create partner_companies table
CREATE TABLE public.partner_companies (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  partner_user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  cnpj text,
  contact_name text,
  contact_email text,
  contact_phone text,
  services jsonb DEFAULT '[]'::jsonb,
  notes text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.partner_companies ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Parceiro pode ver suas próprias empresas"
  ON public.partner_companies FOR SELECT
  USING (partner_user_id = auth.uid());

CREATE POLICY "Parceiro pode inserir empresas"
  ON public.partner_companies FOR INSERT
  WITH CHECK (partner_user_id = auth.uid());

CREATE POLICY "Parceiro pode atualizar suas empresas"
  ON public.partner_companies FOR UPDATE
  USING (partner_user_id = auth.uid());

CREATE POLICY "Parceiro pode deletar suas empresas"
  ON public.partner_companies FOR DELETE
  USING (partner_user_id = auth.uid());

CREATE POLICY "Admins e colaboradores podem ver todas empresas de parceiros"
  ON public.partner_companies FOR SELECT
  USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'colaborador'::app_role));

CREATE POLICY "Admins podem gerenciar todas empresas de parceiros"
  ON public.partner_companies FOR ALL
  USING (has_role(auth.uid(), 'admin'::app_role));

CREATE TRIGGER update_partner_companies_updated_at
  BEFORE UPDATE ON public.partner_companies
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Step 4: Create partner_forms table
CREATE TABLE public.partner_forms (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  partner_user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  partner_company_id uuid REFERENCES public.partner_companies(id) ON DELETE CASCADE,
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  welcome_message text DEFAULT 'Olá! Vamos cadastrar seus benefícios?',
  default_action_type text DEFAULT 'cadastro',
  show_services_selection boolean DEFAULT true,
  preset_services jsonb DEFAULT '[]'::jsonb,
  allow_multiple_registrations boolean DEFAULT true,
  is_active boolean DEFAULT true,
  expires_at timestamp with time zone,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.partner_forms ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public pode ver formulários de parceiros ativos"
  ON public.partner_forms FOR SELECT
  USING (is_active = true AND (expires_at IS NULL OR expires_at > now()));

CREATE POLICY "Parceiro pode gerenciar seus formulários"
  ON public.partner_forms FOR ALL
  USING (partner_user_id = auth.uid());

CREATE POLICY "Admins e colaboradores podem ver todos formulários de parceiros"
  ON public.partner_forms FOR SELECT
  USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'colaborador'::app_role));

CREATE POLICY "Admins podem gerenciar todos formulários de parceiros"
  ON public.partner_forms FOR ALL
  USING (has_role(auth.uid(), 'admin'::app_role));

CREATE TRIGGER update_partner_forms_updated_at
  BEFORE UPDATE ON public.partner_forms
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Step 5: Add partner tracking columns to vida_registrations
ALTER TABLE public.vida_registrations
  ADD COLUMN IF NOT EXISTS partner_user_id uuid REFERENCES auth.users(id),
  ADD COLUMN IF NOT EXISTS partner_company_id uuid REFERENCES public.partner_companies(id),
  ADD COLUMN IF NOT EXISTS partner_form_id uuid REFERENCES public.partner_forms(id),
  ADD COLUMN IF NOT EXISTS source text DEFAULT 'direct';

-- Update RLS on vida_registrations to allow partners to see their own registrations
CREATE POLICY "Parceiros podem ver seus próprios cadastros"
  ON public.vida_registrations FOR SELECT
  USING (partner_user_id = auth.uid());

-- Step 6: Create a function to generate unique partner form slugs
CREATE OR REPLACE FUNCTION public.generate_partner_form_slug()
RETURNS text
LANGUAGE plpgsql
SET search_path = 'public'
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
