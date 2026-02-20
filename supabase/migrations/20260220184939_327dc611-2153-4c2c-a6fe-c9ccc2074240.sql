
-- Create the spreadsheet-imports storage bucket (private)
INSERT INTO storage.buckets (id, name, public)
VALUES ('spreadsheet-imports', 'spreadsheet-imports', false)
ON CONFLICT (id) DO NOTHING;

-- Allow service role to upload files (edge function uses service role)
CREATE POLICY "Service role can upload spreadsheet imports"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'spreadsheet-imports');

-- Allow admins and colaboradores to download files
CREATE POLICY "Admins e colaboradores podem baixar planilhas"
ON storage.objects FOR SELECT
USING (
  bucket_id = 'spreadsheet-imports'
  AND (
    has_role(auth.uid(), 'admin'::app_role)
    OR has_role(auth.uid(), 'colaborador'::app_role)
  )
);
