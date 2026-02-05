-- Create table for prospecting sessions history
CREATE TABLE public.prospecting_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sdr_id uuid NOT NULL,
  sdr_name text,
  started_at timestamptz NOT NULL DEFAULT now(),
  ended_at timestamptz,
  duration_minutes int,
  planned_duration_minutes int,
  calls_goal int,
  calls_made int DEFAULT 0,
  answered int DEFAULT 0,
  meetings_scheduled int DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.prospecting_sessions ENABLE ROW LEVEL SECURITY;

-- Policies for admins and colaboradores
CREATE POLICY "Admins e colaboradores podem ver sessões"
  ON public.prospecting_sessions FOR SELECT
  USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'colaborador'::app_role));

CREATE POLICY "Admins e colaboradores podem criar sessões"
  ON public.prospecting_sessions FOR INSERT
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'colaborador'::app_role));

CREATE POLICY "Admins e colaboradores podem atualizar sessões"
  ON public.prospecting_sessions FOR UPDATE
  USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'colaborador'::app_role));

CREATE POLICY "Admins e colaboradores podem deletar sessões"
  ON public.prospecting_sessions FOR DELETE
  USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'colaborador'::app_role));