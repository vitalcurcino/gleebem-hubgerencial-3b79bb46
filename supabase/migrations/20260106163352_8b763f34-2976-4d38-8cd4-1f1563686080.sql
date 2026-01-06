-- Dropar a política atual de employees que não está funcionando corretamente
DROP POLICY IF EXISTS "Employees can view own goals" ON pdi_goals;

-- Recriar a política com uma lógica mais restritiva
-- A pessoa SÓ pode ver se:
-- 1. É o dono da meta (email bate) OU
-- 2. É um manager autorizado OU
-- 3. É admin
-- Mas isso tem que ser tudo na MESMA política para evitar o problema de OR entre políticas PERMISSIVE

-- Dropar a política de managers também para consolidar
DROP POLICY IF EXISTS "PDI managers can view all goals" ON pdi_goals;

-- Criar uma única política de SELECT que cobre todos os casos
CREATE POLICY "View PDI goals policy" 
ON pdi_goals 
FOR SELECT 
USING (
  -- Caso 1: É o próprio colaborador (email bate)
  EXISTS (
    SELECT 1 FROM profiles p 
    WHERE p.id = auth.uid() 
    AND lower(p.email) = lower(pdi_goals.employee_email)
  )
  OR
  -- Caso 2: É um manager autorizado
  EXISTS (
    SELECT 1 FROM pdi_authorized_managers pam
    JOIN profiles p ON lower(p.email) = lower(pam.email)
    WHERE p.id = auth.uid()
  )
  OR
  -- Caso 3: É admin
  has_role(auth.uid(), 'admin')
);