
-- Criar função SECURITY DEFINER para verificar se é manager
-- Isso contorna o RLS nas tabelas profiles e pdi_authorized_managers
CREATE OR REPLACE FUNCTION public.is_pdi_manager(_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 
    FROM pdi_authorized_managers pam
    JOIN profiles p ON lower(p.email) = lower(pam.email)
    WHERE p.id = _user_id
  )
$$;

-- Criar função para verificar se é o dono da meta
CREATE OR REPLACE FUNCTION public.is_pdi_goal_owner(_user_id uuid, _employee_email text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 
    FROM profiles p
    WHERE p.id = _user_id 
    AND lower(p.email) = lower(_employee_email)
  )
$$;

-- Dropar política atual
DROP POLICY IF EXISTS "View PDI goals policy" ON pdi_goals;

-- Recriar política usando as funções SECURITY DEFINER
CREATE POLICY "View PDI goals policy" 
ON pdi_goals 
FOR SELECT 
USING (
  -- Caso 1: É o próprio colaborador
  public.is_pdi_goal_owner(auth.uid(), employee_email)
  OR
  -- Caso 2: É um manager autorizado
  public.is_pdi_manager(auth.uid())
  OR
  -- Caso 3: É admin
  public.has_role(auth.uid(), 'admin')
);

-- Atualizar política de UPDATE para employees também usar SECURITY DEFINER
DROP POLICY IF EXISTS "Employees can update own goal progress" ON pdi_goals;

CREATE POLICY "Employees can update own goal progress" 
ON pdi_goals 
FOR UPDATE 
USING (
  public.is_pdi_goal_owner(auth.uid(), employee_email)
);
