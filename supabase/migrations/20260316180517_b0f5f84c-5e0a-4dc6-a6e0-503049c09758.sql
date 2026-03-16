
-- 1. Create partner organizations table
CREATE TABLE public.partner_organizations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  cnpj text,
  phone text,
  email text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid
);

ALTER TABLE public.partner_organizations ENABLE ROW LEVEL SECURITY;

-- 2. Add columns to partner_users BEFORE creating RLS that references them
ALTER TABLE public.partner_users 
  ADD COLUMN organization_id uuid REFERENCES public.partner_organizations(id),
  ADD COLUMN partner_role text NOT NULL DEFAULT 'admin';

-- 3. Now create all RLS policies
CREATE POLICY "Admins can manage partner_organizations" ON public.partner_organizations FOR ALL TO authenticated USING (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Colaboradores can manage partner_organizations" ON public.partner_organizations FOR ALL TO authenticated USING (has_role(auth.uid(), 'colaborador'::app_role));
CREATE POLICY "Partners can view own organization" ON public.partner_organizations FOR SELECT TO authenticated USING (id IN (SELECT organization_id FROM public.partner_users WHERE user_id = auth.uid()));

-- 4. Migrate existing partner_users
DO $$
DECLARE
  r RECORD;
  org_id uuid;
BEGIN
  FOR r IN SELECT * FROM public.partner_users LOOP
    org_id := gen_random_uuid();
    INSERT INTO public.partner_organizations (id, name, email, phone, created_by)
    VALUES (org_id, COALESCE(r.company_name, r.name, r.email), r.email, r.phone, r.created_by);
    UPDATE public.partner_users SET organization_id = org_id WHERE id = r.id;
  END LOOP;
END $$;
