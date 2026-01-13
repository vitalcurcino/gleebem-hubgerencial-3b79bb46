-- Adicionar policies para admins na tabela rfms_health_exclusions
-- Atualmente só colaboradores podem inserir/deletar, mas admins também devem poder

CREATE POLICY "Admins podem criar exclusões" 
ON public.rfms_health_exclusions 
FOR INSERT 
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins podem deletar exclusões" 
ON public.rfms_health_exclusions 
FOR DELETE 
USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins podem ver exclusões" 
ON public.rfms_health_exclusions 
FOR SELECT 
USING (has_role(auth.uid(), 'admin'::app_role));