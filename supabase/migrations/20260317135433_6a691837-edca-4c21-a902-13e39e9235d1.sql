
-- Create company_churns table
CREATE TABLE public.company_churns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id TEXT NOT NULL,
  company_name TEXT,
  churn_date DATE NOT NULL,
  reason TEXT NOT NULL,
  details TEXT,
  contract_duration_months INT,
  vidas_at_churn INT,
  revenue_at_churn NUMERIC,
  recovery_attempted BOOLEAN DEFAULT false,
  recovery_notes TEXT,
  registered_by UUID NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.company_churns ENABLE ROW LEVEL SECURITY;

-- Admins full access
CREATE POLICY "Admins podem gerenciar churns"
ON public.company_churns
FOR ALL
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

-- Colaboradores full access
CREATE POLICY "Colaboradores podem gerenciar churns"
ON public.company_churns
FOR ALL
TO authenticated
USING (has_role(auth.uid(), 'colaborador'::app_role))
WITH CHECK (has_role(auth.uid(), 'colaborador'::app_role));
