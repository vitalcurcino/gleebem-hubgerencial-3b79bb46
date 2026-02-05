
-- Drop existing policies on outbound_prospects
DROP POLICY IF EXISTS "Admins e colaboradores podem ver prospects" ON public.outbound_prospects;
DROP POLICY IF EXISTS "Admins e colaboradores podem criar prospects" ON public.outbound_prospects;
DROP POLICY IF EXISTS "Admins e colaboradores podem atualizar prospects" ON public.outbound_prospects;
DROP POLICY IF EXISTS "Admins e colaboradores podem deletar prospects" ON public.outbound_prospects;

-- Create new policies for all authenticated users on outbound_prospects
CREATE POLICY "Authenticated users can view prospects"
ON public.outbound_prospects FOR SELECT
USING (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can create prospects"
ON public.outbound_prospects FOR INSERT
WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can update prospects"
ON public.outbound_prospects FOR UPDATE
USING (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can delete prospects"
ON public.outbound_prospects FOR DELETE
USING (auth.uid() IS NOT NULL);

-- Drop existing policies on outbound_call_logs
DROP POLICY IF EXISTS "Admins e colaboradores podem ver logs" ON public.outbound_call_logs;
DROP POLICY IF EXISTS "Admins e colaboradores podem criar logs" ON public.outbound_call_logs;
DROP POLICY IF EXISTS "Admins e colaboradores podem atualizar logs" ON public.outbound_call_logs;
DROP POLICY IF EXISTS "Admins e colaboradores podem deletar logs" ON public.outbound_call_logs;

-- Create new policies for all authenticated users on outbound_call_logs
CREATE POLICY "Authenticated users can view call logs"
ON public.outbound_call_logs FOR SELECT
USING (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can create call logs"
ON public.outbound_call_logs FOR INSERT
WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can update call logs"
ON public.outbound_call_logs FOR UPDATE
USING (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can delete call logs"
ON public.outbound_call_logs FOR DELETE
USING (auth.uid() IS NOT NULL);

-- Drop existing policies on outbound_batches
DROP POLICY IF EXISTS "Admins e colaboradores podem ver lotes" ON public.outbound_batches;
DROP POLICY IF EXISTS "Admins e colaboradores podem criar lotes" ON public.outbound_batches;
DROP POLICY IF EXISTS "Admins e colaboradores podem deletar lotes" ON public.outbound_batches;

-- Create new policies for all authenticated users on outbound_batches
CREATE POLICY "Authenticated users can view batches"
ON public.outbound_batches FOR SELECT
USING (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can create batches"
ON public.outbound_batches FOR INSERT
WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can delete batches"
ON public.outbound_batches FOR DELETE
USING (auth.uid() IS NOT NULL);

-- Drop existing policies on prospecting_sessions
DROP POLICY IF EXISTS "Admins e colaboradores podem ver sessões" ON public.prospecting_sessions;
DROP POLICY IF EXISTS "Admins e colaboradores podem criar sessões" ON public.prospecting_sessions;
DROP POLICY IF EXISTS "Admins e colaboradores podem atualizar sessões" ON public.prospecting_sessions;
DROP POLICY IF EXISTS "Admins e colaboradores podem deletar sessões" ON public.prospecting_sessions;

-- Create new policies for all authenticated users on prospecting_sessions
CREATE POLICY "Authenticated users can view sessions"
ON public.prospecting_sessions FOR SELECT
USING (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can create sessions"
ON public.prospecting_sessions FOR INSERT
WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can update sessions"
ON public.prospecting_sessions FOR UPDATE
USING (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can delete sessions"
ON public.prospecting_sessions FOR DELETE
USING (auth.uid() IS NOT NULL);
