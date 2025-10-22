-- Remove trigger existente
DROP TRIGGER IF EXISTS trigger_auto_process_queue ON public.health_reports_queue CASCADE;