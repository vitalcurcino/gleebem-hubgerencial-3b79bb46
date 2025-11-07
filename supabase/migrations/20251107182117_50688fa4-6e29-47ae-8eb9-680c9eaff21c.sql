-- Criar tabela de logs de contatos CS
CREATE TABLE public.cs_contact_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  company_name TEXT NOT NULL,
  cs_user_id UUID NOT NULL,
  cs_user_name TEXT,
  cs_user_email TEXT,
  happened_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  month_key TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Criar tabela de logs de NPS
CREATE TABLE public.cs_nps_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  company_name TEXT NOT NULL,
  cs_user_id UUID NOT NULL,
  cs_user_name TEXT,
  cs_user_email TEXT,
  nps_score INTEGER NOT NULL CHECK (nps_score >= 0 AND nps_score <= 10),
  happened_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Criar índices para performance
CREATE INDEX idx_cs_contact_logs_company_id ON public.cs_contact_logs(company_id);
CREATE INDEX idx_cs_contact_logs_month_key ON public.cs_contact_logs(month_key);
CREATE INDEX idx_cs_contact_logs_happened_at ON public.cs_contact_logs(happened_at);
CREATE INDEX idx_cs_nps_logs_company_id ON public.cs_nps_logs(company_id);
CREATE INDEX idx_cs_nps_logs_happened_at ON public.cs_nps_logs(happened_at);

-- Enable RLS
ALTER TABLE public.cs_contact_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cs_nps_logs ENABLE ROW LEVEL SECURITY;

-- RLS Policies - Apenas admins podem acessar
CREATE POLICY "Admins podem ver todos os logs de contato"
ON public.cs_contact_logs
FOR SELECT
USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins podem inserir logs de contato"
ON public.cs_contact_logs
FOR INSERT
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins podem ver todos os logs de NPS"
ON public.cs_nps_logs
FOR SELECT
USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins podem inserir logs de NPS"
ON public.cs_nps_logs
FOR INSERT
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

-- Criar view para sumário de empresas no CS
CREATE OR REPLACE VIEW public.cs_company_summary AS
WITH latest_contact AS (
  SELECT DISTINCT ON (company_id)
    company_id,
    cs_user_name,
    happened_at AS last_contact_date
  FROM public.cs_contact_logs
  ORDER BY company_id, happened_at DESC
),
monthly_contacts AS (
  SELECT 
    company_id,
    COUNT(*) AS contacts_this_month
  FROM public.cs_contact_logs
  WHERE month_key = to_char(now(), 'YYYY-MM')
  GROUP BY company_id
),
latest_nps AS (
  SELECT DISTINCT ON (company_id)
    company_id,
    nps_score,
    happened_at AS last_nps_date
  FROM public.cs_nps_logs
  ORDER BY company_id, happened_at DESC
)
SELECT 
  c.id AS company_id,
  c.name AS company_name,
  c.cnpj,
  c.email,
  c.phone,
  lc.last_contact_date,
  lc.cs_user_name AS last_contact_by,
  COALESCE(mc.contacts_this_month, 0) AS contacts_this_month,
  ln.nps_score AS last_nps,
  ln.last_nps_date
FROM public.companies c
LEFT JOIN latest_contact lc ON c.id = lc.company_id
LEFT JOIN monthly_contacts mc ON c.id = mc.company_id
LEFT JOIN latest_nps ln ON c.id = ln.company_id;