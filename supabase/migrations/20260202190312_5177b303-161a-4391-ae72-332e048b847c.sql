-- Lotes de importação
CREATE TABLE public.outbound_batches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  file_name TEXT,
  total_records INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by UUID NOT NULL
);

-- Prospects importados
CREATE TABLE public.outbound_prospects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  batch_id UUID REFERENCES public.outbound_batches(id) ON DELETE CASCADE,
  empresa TEXT NOT NULL,
  segmento TEXT,
  endereco TEXT,
  telefone TEXT,
  avaliacao NUMERIC,
  n_avaliacoes INTEGER,
  contato_nome TEXT,
  contato_dia TEXT,
  contato_horario TEXT,
  observacao TEXT,
  status TEXT NOT NULL DEFAULT 'nao_contatado',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by UUID NOT NULL
);

-- Log de ligações
CREATE TABLE public.outbound_call_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  prospect_id UUID REFERENCES public.outbound_prospects(id) ON DELETE CASCADE,
  sdr_id UUID NOT NULL,
  sdr_name TEXT,
  called_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  status TEXT NOT NULL,
  duration_seconds INTEGER,
  outcome TEXT,
  notes TEXT,
  callback_date TIMESTAMPTZ
);

-- Enable RLS
ALTER TABLE public.outbound_batches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.outbound_prospects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.outbound_call_logs ENABLE ROW LEVEL SECURITY;

-- RLS Policies for outbound_batches
CREATE POLICY "Admins e colaboradores podem ver lotes"
ON public.outbound_batches FOR SELECT
USING (has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'colaborador'));

CREATE POLICY "Admins e colaboradores podem criar lotes"
ON public.outbound_batches FOR INSERT
WITH CHECK (has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'colaborador'));

CREATE POLICY "Admins e colaboradores podem deletar lotes"
ON public.outbound_batches FOR DELETE
USING (has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'colaborador'));

-- RLS Policies for outbound_prospects
CREATE POLICY "Admins e colaboradores podem ver prospects"
ON public.outbound_prospects FOR SELECT
USING (has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'colaborador'));

CREATE POLICY "Admins e colaboradores podem criar prospects"
ON public.outbound_prospects FOR INSERT
WITH CHECK (has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'colaborador'));

CREATE POLICY "Admins e colaboradores podem atualizar prospects"
ON public.outbound_prospects FOR UPDATE
USING (has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'colaborador'));

CREATE POLICY "Admins e colaboradores podem deletar prospects"
ON public.outbound_prospects FOR DELETE
USING (has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'colaborador'));

-- RLS Policies for outbound_call_logs
CREATE POLICY "Admins e colaboradores podem ver logs"
ON public.outbound_call_logs FOR SELECT
USING (has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'colaborador'));

CREATE POLICY "Admins e colaboradores podem criar logs"
ON public.outbound_call_logs FOR INSERT
WITH CHECK (has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'colaborador'));

CREATE POLICY "Admins e colaboradores podem atualizar logs"
ON public.outbound_call_logs FOR UPDATE
USING (has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'colaborador'));

CREATE POLICY "Admins e colaboradores podem deletar logs"
ON public.outbound_call_logs FOR DELETE
USING (has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'colaborador'));

-- Create indexes for better performance
CREATE INDEX idx_outbound_prospects_batch_id ON public.outbound_prospects(batch_id);
CREATE INDEX idx_outbound_prospects_status ON public.outbound_prospects(status);
CREATE INDEX idx_outbound_call_logs_prospect_id ON public.outbound_call_logs(prospect_id);
CREATE INDEX idx_outbound_call_logs_sdr_id ON public.outbound_call_logs(sdr_id);