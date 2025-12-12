-- Adicionar políticas de DELETE e UPDATE para service_role nas tabelas de receita

-- revenue_monthly_summary
CREATE POLICY "Service role update revenue_monthly_summary" 
ON public.revenue_monthly_summary 
FOR UPDATE 
USING (true);

CREATE POLICY "Service role delete revenue_monthly_summary" 
ON public.revenue_monthly_summary 
FOR DELETE 
USING (true);

-- revenue_by_status
CREATE POLICY "Service role update revenue_by_status" 
ON public.revenue_by_status 
FOR UPDATE 
USING (true);

CREATE POLICY "Service role delete revenue_by_status" 
ON public.revenue_by_status 
FOR DELETE 
USING (true);

-- revenue_by_client
CREATE POLICY "Service role update revenue_by_client" 
ON public.revenue_by_client 
FOR UPDATE 
USING (true);

CREATE POLICY "Service role delete revenue_by_client" 
ON public.revenue_by_client 
FOR DELETE 
USING (true);