
-- Allow colaboradores to manage partner_users (INSERT, UPDATE, DELETE)
CREATE POLICY "Colaboradores podem gerenciar parceiros"
ON public.partner_users
FOR ALL
TO authenticated
USING (has_role(auth.uid(), 'colaborador'::app_role))
WITH CHECK (has_role(auth.uid(), 'colaborador'::app_role));
