-- Recria trigger de processamento automático
CREATE TRIGGER trigger_auto_process_queue
  AFTER INSERT ON public.health_reports_queue
  FOR EACH ROW
  WHEN (NEW.status = 'pending')
  EXECUTE FUNCTION public.process_queue_item();