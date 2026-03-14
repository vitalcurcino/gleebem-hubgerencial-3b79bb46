
CREATE POLICY "Admins can delete quality_entries"
  ON public.quality_entries
  FOR DELETE
  TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'colaborador'::app_role));
