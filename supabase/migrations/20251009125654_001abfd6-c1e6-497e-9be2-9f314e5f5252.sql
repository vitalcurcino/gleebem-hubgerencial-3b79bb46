-- Adicionar coluna name na tabela profiles
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS name TEXT;