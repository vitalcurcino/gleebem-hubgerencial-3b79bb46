-- Função para chamar edge function de processamento
CREATE OR REPLACE FUNCTION public.trigger_queue_processor()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _url TEXT;
  _key TEXT;
BEGIN
  -- Pega configurações do ambiente (via secrets)
  SELECT setting INTO _url FROM pg_settings WHERE name = 'app.settings.supabase_url';
  SELECT setting INTO _key FROM pg_settings WHERE name = 'app.settings.supabase_anon_key';
  
  -- Agenda processamento assíncrono via pg_net (se disponível)
  -- Isso evita bloquear a inserção
  PERFORM net.http_post(
    url := _url || '/functions/v1/process-health-reports',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || _key
    ),
    body := '{}'::jsonb
  );
  
  RETURN NEW;
EXCEPTION
  WHEN OTHERS THEN
    -- Falha silenciosa: não bloqueia a inserção
    RAISE WARNING 'Failed to trigger processor: %', SQLERRM;
    RETURN NEW;
END;
$$;

-- Trigger que dispara processador quando item entra na fila
DROP TRIGGER IF EXISTS trigger_process_queue ON public.health_reports_queue;
CREATE TRIGGER trigger_process_queue
  AFTER INSERT ON public.health_reports_queue
  FOR EACH ROW
  EXECUTE FUNCTION public.trigger_queue_processor();