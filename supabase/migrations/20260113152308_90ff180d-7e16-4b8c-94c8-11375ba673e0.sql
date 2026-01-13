
-- Enable unaccent extension first
CREATE EXTENSION IF NOT EXISTS unaccent SCHEMA public;

-- Fix normalize_company_name function with proper accent removal
CREATE OR REPLACE FUNCTION public.normalize_company_name(name text)
RETURNS text
LANGUAGE sql
IMMUTABLE
SET search_path = public
AS $$
  SELECT upper(trim(
    regexp_replace(
      public.unaccent(COALESCE(name, '')),
      '[^A-Za-z0-9 ]', '', 'g'
    )
  ));
$$;
