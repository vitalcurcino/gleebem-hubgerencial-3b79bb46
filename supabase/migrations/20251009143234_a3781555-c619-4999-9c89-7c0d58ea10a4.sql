-- Limpar serviços existentes
DELETE FROM public.services;

-- Inserir os serviços corretos
INSERT INTO public.services (name, description, is_active) VALUES
  ('Telemedicina Básica', 'Consultas online com médicos clínicos gerais', true),
  ('Telemedicina Intermediária', 'Consultas online com especialistas', true),
  ('Telemedicina Premium', 'Consultas prioritárias e atendimento 24/7', true),
  ('Rede Saúde Familiar', 'Rede de clínicas e laboratórios parceiros', true),
  ('Seguro AP', 'Seguro de Acidentes Pessoais', true),
  ('Seguro Plano Funeral', 'Cobertura para despesas funerárias', true),
  ('Plano Odontológico', 'Atendimento odontológico completo', true),
  ('Checkup Médico Anual', 'Exames e consultas preventivas anuais', true)
ON CONFLICT (name) DO NOTHING;