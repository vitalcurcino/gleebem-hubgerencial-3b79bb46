-- Update companies SELECT policy to include colaborador
DROP POLICY IF EXISTS "Admins can view all companies" ON public.companies;
CREATE POLICY "Admins and colaboradores can view all companies"
ON public.companies
FOR SELECT
TO authenticated
USING (has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'colaborador') OR auth.uid() = user_id);

-- Update cs_contact_logs SELECT policy to include colaborador
DROP POLICY IF EXISTS "Admins podem ver todos os logs de contato" ON public.cs_contact_logs;
CREATE POLICY "Admins e colaboradores podem ver todos os logs de contato"
ON public.cs_contact_logs
FOR SELECT
TO authenticated
USING (has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'colaborador'));

-- Update cs_contact_logs INSERT policy to include colaborador
DROP POLICY IF EXISTS "Admins podem inserir logs de contato" ON public.cs_contact_logs;
CREATE POLICY "Admins e colaboradores podem inserir logs de contato"
ON public.cs_contact_logs
FOR INSERT
TO authenticated
WITH CHECK (has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'colaborador'));

-- Update cs_nps_logs SELECT policy to include colaborador
DROP POLICY IF EXISTS "Admins podem ver todos os logs de NPS" ON public.cs_nps_logs;
CREATE POLICY "Admins e colaboradores podem ver todos os logs de NPS"
ON public.cs_nps_logs
FOR SELECT
TO authenticated
USING (has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'colaborador'));

-- Update cs_nps_logs INSERT policy to include colaborador
DROP POLICY IF EXISTS "Admins podem inserir logs de NPS" ON public.cs_nps_logs;
CREATE POLICY "Admins e colaboradores podem inserir logs de NPS"
ON public.cs_nps_logs
FOR INSERT
TO authenticated
WITH CHECK (has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'colaborador'));