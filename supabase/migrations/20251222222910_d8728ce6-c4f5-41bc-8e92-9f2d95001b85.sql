-- Tabela de colaboradores do PDI
CREATE TABLE public.pdi_employees (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  email text NOT NULL,
  name text,
  role text, -- cargo/função
  department text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  UNIQUE(user_id)
);

ALTER TABLE public.pdi_employees ENABLE ROW LEVEL SECURITY;

-- Gestores podem ver todos os colaboradores
CREATE POLICY "PDI managers can view all employees"
ON public.pdi_employees
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM pdi_authorized_managers pam
    JOIN profiles p ON lower(p.email) = lower(pam.email)
    WHERE p.id = auth.uid()
  )
  OR has_role(auth.uid(), 'admin')
);

-- Gestores podem inserir colaboradores
CREATE POLICY "PDI managers can insert employees"
ON public.pdi_employees
FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1 FROM pdi_authorized_managers pam
    JOIN profiles p ON lower(p.email) = lower(pam.email)
    WHERE p.id = auth.uid()
  )
  OR has_role(auth.uid(), 'admin')
);

-- Gestores podem atualizar colaboradores
CREATE POLICY "PDI managers can update employees"
ON public.pdi_employees
FOR UPDATE
USING (
  EXISTS (
    SELECT 1 FROM pdi_authorized_managers pam
    JOIN profiles p ON lower(p.email) = lower(pam.email)
    WHERE p.id = auth.uid()
  )
  OR has_role(auth.uid(), 'admin')
);

-- Gestores podem deletar colaboradores
CREATE POLICY "PDI managers can delete employees"
ON public.pdi_employees
FOR DELETE
USING (
  EXISTS (
    SELECT 1 FROM pdi_authorized_managers pam
    JOIN profiles p ON lower(p.email) = lower(pam.email)
    WHERE p.id = auth.uid()
  )
  OR has_role(auth.uid(), 'admin')
);

-- Colaboradores podem ver seus próprios dados
CREATE POLICY "Employees can view own data"
ON public.pdi_employees
FOR SELECT
USING (user_id = auth.uid());

-- Trigger para updated_at
CREATE TRIGGER update_pdi_employees_updated_at
BEFORE UPDATE ON public.pdi_employees
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();

-- Alterar pdi_goals para referenciar pdi_employees
ALTER TABLE public.pdi_goals 
ADD COLUMN employee_id uuid REFERENCES public.pdi_employees(id) ON DELETE CASCADE;