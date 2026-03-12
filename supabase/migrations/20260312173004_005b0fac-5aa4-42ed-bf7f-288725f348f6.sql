
-- ============================================
-- Tabela: pulse_rh_diagnostics
-- Diagnósticos organizacionais do Pulso RH
-- ============================================
CREATE TABLE public.pulse_rh_diagnostics (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_name text NOT NULL,
  segment text,
  headcount text,
  respondent_role text,
  respondent_email text,
  total_score integer NOT NULL DEFAULT 0,
  score_label text,
  dimension_scores jsonb DEFAULT '[]'::jsonb,
  answers jsonb DEFAULT '{}'::jsonb,
  company_id uuid REFERENCES public.companies(id) ON DELETE SET NULL,
  company_code text,
  source text DEFAULT 'pulso_rh',
  created_at timestamptz NOT NULL DEFAULT now()
);

-- RLS
ALTER TABLE public.pulse_rh_diagnostics ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins e colaboradores podem ver diagnosticos"
  ON public.pulse_rh_diagnostics FOR SELECT TO authenticated
  USING (has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'colaborador'));

CREATE POLICY "Service role can insert diagnosticos"
  ON public.pulse_rh_diagnostics FOR INSERT
  WITH CHECK (true);

-- ============================================
-- Tabela: collab_pulse_responses
-- Respostas da pesquisa Collab Pulse
-- ============================================
CREATE TABLE public.collab_pulse_responses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_name text,
  company_id uuid REFERENCES public.companies(id) ON DELETE SET NULL,
  company_code text,
  sector text,
  tenure text,
  respondent_role text,
  answers jsonb DEFAULT '{}'::jsonb,
  dimension_scores jsonb DEFAULT '[]'::jsonb,
  total_score numeric DEFAULT 0,
  total_questions integer DEFAULT 30,
  source text DEFAULT 'collab_pulse',
  created_at timestamptz NOT NULL DEFAULT now()
);

-- RLS
ALTER TABLE public.collab_pulse_responses ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins e colaboradores podem ver respostas pulse"
  ON public.collab_pulse_responses FOR SELECT TO authenticated
  USING (has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'colaborador'));

CREATE POLICY "Service role can insert respostas pulse"
  ON public.collab_pulse_responses FOR INSERT
  WITH CHECK (true);
