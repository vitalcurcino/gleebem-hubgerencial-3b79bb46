
-- Criar função para verificar se é colaborador
CREATE OR REPLACE FUNCTION public.is_colaborador(_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = 'colaborador'
  )
$$;

-- Atualizar política de SELECT para incluir colaborador (só vê suas próprias metas)
DROP POLICY IF EXISTS "View PDI goals policy" ON pdi_goals;

CREATE POLICY "View PDI goals policy" 
ON pdi_goals 
FOR SELECT 
USING (
  -- Caso 1: É colaborador - só vê suas próprias metas
  (public.is_colaborador(auth.uid()) AND public.is_pdi_goal_owner(auth.uid(), employee_email))
  OR
  -- Caso 2: É o próprio colaborador (sem role específico) - só vê suas próprias metas
  public.is_pdi_goal_owner(auth.uid(), employee_email)
  OR
  -- Caso 3: É um manager autorizado - vê todas
  public.is_pdi_manager(auth.uid())
  OR
  -- Caso 4: É admin - vê todas
  public.has_role(auth.uid(), 'admin')
);

-- Colaborador pode atualizar progresso das suas próprias metas
DROP POLICY IF EXISTS "Employees can update own goal progress" ON pdi_goals;

CREATE POLICY "Employees can update own goal progress" 
ON pdi_goals 
FOR UPDATE 
USING (
  public.is_pdi_goal_owner(auth.uid(), employee_email)
);
