-- 1. Remover políticas públicas das tabelas de health reports
DROP POLICY IF EXISTS "Permitir leitura pública de relatórios" ON public.health_reports;
DROP POLICY IF EXISTS "Permitir leitura pública de diagnósticos" ON public.health_report_diagnoses;
DROP POLICY IF EXISTS "Permitir leitura pública de economia" ON public.health_report_economy;

-- 2. Criar políticas que restringem acesso apenas a admins
CREATE POLICY "Admins podem ver health_reports" 
ON public.health_reports 
FOR SELECT 
USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins podem ver health_report_diagnoses" 
ON public.health_report_diagnoses 
FOR SELECT 
USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins podem ver health_report_economy" 
ON public.health_report_economy 
FOR SELECT 
USING (has_role(auth.uid(), 'admin'::app_role));