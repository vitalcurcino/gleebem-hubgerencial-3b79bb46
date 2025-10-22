-- Remove trigger anterior problemático
DROP TRIGGER IF EXISTS trigger_process_queue ON public.health_reports_queue;
DROP FUNCTION IF EXISTS public.trigger_queue_processor();

-- Função SQL simples que processa a fila diretamente
CREATE OR REPLACE FUNCTION public.process_queue_item()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _report_id UUID;
  _empresa TEXT;
  _periodo_inicio DATE;
  _periodo_fim DATE;
BEGIN
  -- Extrai dados do payload
  _empresa := NEW.payload->>'empresa';
  _periodo_inicio := (NEW.payload->'periodo'->>'inicio')::date;
  _periodo_fim := (NEW.payload->'periodo'->>'fim')::date;

  -- Insere ou atualiza relatório
  INSERT INTO public.health_reports (
    id, empresa, periodo_inicio, periodo_fim,
    total_consultas, total_usuarios, media_espera_min, csat,
    especialidade_principal, economia_total_brl, source, raw
  ) VALUES (
    gen_random_uuid(),
    _empresa,
    _periodo_inicio,
    _periodo_fim,
    COALESCE((NEW.payload->'metricas'->>'consultas')::int, 0),
    (NEW.payload->'metricas'->>'usuarios')::int,
    (NEW.payload->'metricas'->>'espera_min')::numeric,
    (NEW.payload->'metricas'->>'csat')::numeric,
    NEW.payload->'metricas'->>'especialidade_principal',
    (NEW.payload->'economia'->>'total_brl')::numeric,
    COALESCE(NEW.payload->>'source', 'gleebem'),
    jsonb_build_object(
      'empresa', NEW.payload->'empresa',
      'periodo', NEW.payload->'periodo',
      'metricas', NEW.payload->'metricas',
      'riscos', NEW.payload->'riscos',
      'recomendacoes', NEW.payload->'recomendacoes'
    )
  )
  ON CONFLICT (empresa, periodo_inicio, periodo_fim)
  DO UPDATE SET
    total_consultas = EXCLUDED.total_consultas,
    total_usuarios = EXCLUDED.total_usuarios,
    media_espera_min = EXCLUDED.media_espera_min,
    csat = EXCLUDED.csat,
    especialidade_principal = EXCLUDED.especialidade_principal,
    economia_total_brl = EXCLUDED.economia_total_brl,
    source = EXCLUDED.source,
    raw = EXCLUDED.raw,
    gerado_em = now()
  RETURNING id INTO _report_id;

  -- Processa diagnósticos (se houver)
  IF jsonb_array_length(NEW.payload->'diagnosticos') > 0 THEN
    DELETE FROM public.health_report_diagnoses WHERE report_id = _report_id;
    
    INSERT INTO public.health_report_diagnoses (report_id, rank, code, name)
    SELECT 
      _report_id,
      COALESCE((diag->>'rank')::int, idx + 1),
      diag->>'code',
      diag->>'name'
    FROM jsonb_array_elements(NEW.payload->'diagnosticos') WITH ORDINALITY AS t(diag, idx);
  END IF;

  -- Marca fila como completa
  UPDATE public.health_reports_queue 
  SET status = 'completed', processed_at = now()
  WHERE id = NEW.id;

  RETURN NEW;
EXCEPTION
  WHEN OTHERS THEN
    -- Marca como falha em caso de erro
    UPDATE public.health_reports_queue 
    SET status = 'failed', error_message = SQLERRM, processed_at = now()
    WHERE id = NEW.id;
    RETURN NEW;
END;
$$;

-- Trigger que processa automaticamente ao inserir
CREATE TRIGGER trigger_auto_process_queue
  AFTER INSERT ON public.health_reports_queue
  FOR EACH ROW
  WHEN (NEW.status = 'pending')
  EXECUTE FUNCTION public.process_queue_item();