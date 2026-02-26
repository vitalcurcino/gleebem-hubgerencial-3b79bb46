
CREATE POLICY "Colaboradores can insert companies"
ON public.companies
FOR INSERT
TO authenticated
WITH CHECK (has_role(auth.uid(), 'colaborador'::app_role));

CREATE POLICY "Colaboradores can update companies"
ON public.companies
FOR UPDATE
TO authenticated
USING (has_role(auth.uid(), 'colaborador'::app_role));
