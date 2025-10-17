-- Adicionar políticas RLS para permitir DELETE e UPDATE na tabela rfms_analyses
-- Isso permitirá que usuários autenticados possam excluir e atualizar análises

-- Política para DELETE
CREATE POLICY "Authenticated users can delete rfms_analyses"
ON public.rfms_analyses
FOR DELETE
TO authenticated
USING (true);

-- Política para UPDATE
CREATE POLICY "Authenticated users can update rfms_analyses"
ON public.rfms_analyses
FOR UPDATE
TO authenticated
USING (true)
WITH CHECK (true);

-- Política para INSERT (caso precise adicionar no futuro)
CREATE POLICY "Authenticated users can insert rfms_analyses"
ON public.rfms_analyses
FOR INSERT
TO authenticated
WITH CHECK (true);