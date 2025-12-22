-- Tabela de gestores autorizados do PDI
CREATE TABLE public.pdi_authorized_managers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL UNIQUE,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.pdi_authorized_managers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage pdi_authorized_managers"
ON public.pdi_authorized_managers
FOR ALL
USING (has_role(auth.uid(), 'admin'));

-- Tabela de metas PDI
CREATE TABLE public.pdi_goals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_email text NOT NULL,
  title text NOT NULL,
  description text,
  category text,
  period_type text NOT NULL DEFAULT 'mensal', -- 'mensal' ou 'trimestral'
  period_reference text NOT NULL, -- '2025-01' ou '2025-Q1'
  target_value numeric NOT NULL DEFAULT 0,
  current_value numeric NOT NULL DEFAULT 0,
  weight numeric NOT NULL DEFAULT 1,
  status text NOT NULL DEFAULT 'em_andamento', -- 'em_andamento', 'concluida', 'nao_atingida'
  manager_notes text,
  created_by uuid NOT NULL,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.pdi_goals ENABLE ROW LEVEL SECURITY;

-- Gestores autorizados podem ver todas as metas
CREATE POLICY "PDI managers can view all goals"
ON public.pdi_goals
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM pdi_authorized_managers pam
    JOIN profiles p ON lower(p.email) = lower(pam.email)
    WHERE p.id = auth.uid()
  )
  OR has_role(auth.uid(), 'admin')
);

-- Colaboradores podem ver suas próprias metas
CREATE POLICY "Employees can view own goals"
ON public.pdi_goals
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM profiles p
    WHERE p.id = auth.uid() AND lower(p.email) = lower(employee_email)
  )
);

-- Gestores podem inserir metas
CREATE POLICY "PDI managers can insert goals"
ON public.pdi_goals
FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1 FROM pdi_authorized_managers pam
    JOIN profiles p ON lower(p.email) = lower(pam.email)
    WHERE p.id = auth.uid()
  )
  OR has_role(auth.uid(), 'admin')
);

-- Gestores podem atualizar qualquer meta
CREATE POLICY "PDI managers can update goals"
ON public.pdi_goals
FOR UPDATE
USING (
  EXISTS (
    SELECT 1 FROM pdi_authorized_managers pam
    JOIN profiles p ON lower(p.email) = lower(pam.email)
    WHERE p.id = auth.uid()
  )
  OR has_role(auth.uid(), 'admin')
);

-- Colaboradores podem atualizar current_value das suas próprias metas
CREATE POLICY "Employees can update own goal progress"
ON public.pdi_goals
FOR UPDATE
USING (
  EXISTS (
    SELECT 1 FROM profiles p
    WHERE p.id = auth.uid() AND lower(p.email) = lower(employee_email)
  )
);

-- Gestores podem deletar metas
CREATE POLICY "PDI managers can delete goals"
ON public.pdi_goals
FOR DELETE
USING (
  EXISTS (
    SELECT 1 FROM pdi_authorized_managers pam
    JOIN profiles p ON lower(p.email) = lower(pam.email)
    WHERE p.id = auth.uid()
  )
  OR has_role(auth.uid(), 'admin')
);

-- Tabela de histórico de atualizações
CREATE TABLE public.pdi_goal_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  goal_id uuid NOT NULL REFERENCES public.pdi_goals(id) ON DELETE CASCADE,
  previous_value numeric,
  new_value numeric,
  updated_by uuid NOT NULL,
  notes text,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.pdi_goal_history ENABLE ROW LEVEL SECURITY;

-- Gestores podem ver todo histórico
CREATE POLICY "PDI managers can view all history"
ON public.pdi_goal_history
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM pdi_authorized_managers pam
    JOIN profiles p ON lower(p.email) = lower(pam.email)
    WHERE p.id = auth.uid()
  )
  OR has_role(auth.uid(), 'admin')
);

-- Colaboradores podem ver histórico das suas metas
CREATE POLICY "Employees can view own goal history"
ON public.pdi_goal_history
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM pdi_goals g
    JOIN profiles p ON lower(p.email) = lower(g.employee_email)
    WHERE g.id = goal_id AND p.id = auth.uid()
  )
);

-- Qualquer pessoa autenticada pode inserir histórico (controlado pela lógica da aplicação)
CREATE POLICY "Authenticated users can insert history"
ON public.pdi_goal_history
FOR INSERT
WITH CHECK (auth.uid() = updated_by);

-- Trigger para updated_at
CREATE TRIGGER update_pdi_goals_updated_at
BEFORE UPDATE ON public.pdi_goals
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();