-- Permitir que admins e colaboradores possam deletar logs de contato
CREATE POLICY "Admins e colaboradores podem deletar logs de contato"
ON public.cs_contact_logs
FOR DELETE
USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'colaborador'::app_role));