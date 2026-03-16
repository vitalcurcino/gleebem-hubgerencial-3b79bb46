
-- Allow admins and colaboradores to delete partner_organizations
CREATE POLICY "Admins podem excluir organizações parceiras"
ON public.partner_organizations
FOR DELETE
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Colaboradores podem excluir organizações parceiras"
ON public.partner_organizations
FOR DELETE
TO authenticated
USING (has_role(auth.uid(), 'colaborador'::app_role));

-- Allow admins and colaboradores to delete partner_users
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE policyname = 'Admins podem excluir parceiros' AND tablename = 'partner_users'
  ) THEN
    CREATE POLICY "Admins podem excluir parceiros"
    ON public.partner_users
    FOR DELETE
    TO authenticated
    USING (has_role(auth.uid(), 'admin'::app_role));
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE policyname = 'Colaboradores podem excluir parceiros' AND tablename = 'partner_users'
  ) THEN
    CREATE POLICY "Colaboradores podem excluir parceiros"
    ON public.partner_users
    FOR DELETE
    TO authenticated
    USING (has_role(auth.uid(), 'colaborador'::app_role));
  END IF;
END $$;
