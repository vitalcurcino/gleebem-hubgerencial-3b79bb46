-- Drop the overly permissive policies on rfms_analyses
DROP POLICY IF EXISTS "Authenticated users can read rfms_analyses" ON rfms_analyses;
DROP POLICY IF EXISTS "Authenticated users can insert rfms_analyses" ON rfms_analyses;
DROP POLICY IF EXISTS "Authenticated users can update rfms_analyses" ON rfms_analyses;
DROP POLICY IF EXISTS "Authenticated users can delete rfms_analyses" ON rfms_analyses;

-- Create admin-only policies for rfms_analyses
-- This will automatically secure all views based on this table
CREATE POLICY "Admin only access to rfms_analyses"
  ON rfms_analyses
  FOR ALL
  TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role));