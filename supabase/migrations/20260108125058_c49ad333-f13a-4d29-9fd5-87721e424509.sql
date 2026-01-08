-- Remover política existente que só permite admin
DROP POLICY IF EXISTS "Admin only access to rfms_analyses" ON public.rfms_analyses;

-- Criar nova política que permite admin e colaborador
CREATE POLICY "Admin and colaborador access to rfms_analyses"
ON public.rfms_analyses
FOR ALL
TO authenticated
USING (
  public.has_role(auth.uid(), 'admin'::app_role) 
  OR public.has_role(auth.uid(), 'colaborador'::app_role)
);