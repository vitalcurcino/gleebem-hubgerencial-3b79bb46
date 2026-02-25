
-- Create the resolve function that was missing
CREATE OR REPLACE FUNCTION public.on_registration_resolve()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF OLD.status = 'pendente' AND NEW.status IN ('aprovado', 'negado') THEN
    NEW.resolved_at := now();
    NEW.sla_minutes := public.calculate_business_minutes(NEW.created_at, now());
  END IF;
  RETURN NEW;
END;
$$;

-- Create resolve trigger
DROP TRIGGER IF EXISTS trg_on_registration_resolve ON public.vida_registrations;
CREATE TRIGGER trg_on_registration_resolve
  BEFORE UPDATE ON public.vida_registrations
  FOR EACH ROW
  EXECUTE FUNCTION public.on_registration_resolve();
