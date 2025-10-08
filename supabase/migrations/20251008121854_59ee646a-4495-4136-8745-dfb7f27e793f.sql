-- Adicionar colunas de serviços contratados na tabela companies
ALTER TABLE public.companies ADD COLUMN IF NOT EXISTS services_telemedicina_basica BOOLEAN DEFAULT false;
ALTER TABLE public.companies ADD COLUMN IF NOT EXISTS services_telemedicina_intermediaria BOOLEAN DEFAULT false;
ALTER TABLE public.companies ADD COLUMN IF NOT EXISTS services_telemedicina_premium BOOLEAN DEFAULT false;
ALTER TABLE public.companies ADD COLUMN IF NOT EXISTS services_rede_saude_familiar BOOLEAN DEFAULT false;
ALTER TABLE public.companies ADD COLUMN IF NOT EXISTS services_seguro_ap BOOLEAN DEFAULT false;
ALTER TABLE public.companies ADD COLUMN IF NOT EXISTS services_seguro_plano_funeral BOOLEAN DEFAULT false;
ALTER TABLE public.companies ADD COLUMN IF NOT EXISTS services_plano_odontologico BOOLEAN DEFAULT false;
ALTER TABLE public.companies ADD COLUMN IF NOT EXISTS services_checkup_medico_anual BOOLEAN DEFAULT false;

-- Adicionar coluna company_id na tabela profiles para vincular usuário à empresa
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS company_id UUID REFERENCES public.companies(id) ON DELETE SET NULL;