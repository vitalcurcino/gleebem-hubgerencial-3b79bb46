
CREATE OR REPLACE FUNCTION public.calculate_business_minutes(p_start timestamptz, p_end timestamptz)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_total integer := 0;
  v_current date;
  v_end_date date;
  v_dow integer;
  v_day_start time;
  v_day_end time;
  v_config jsonb;
  v_schedule jsonb;
  v_work_start timestamptz;
  v_work_end timestamptz;
  v_eff_start timestamptz;
  v_eff_end timestamptz;
  v_is_holiday boolean;
  v_tz text := 'America/Sao_Paulo';
BEGIN
  IF p_start >= p_end THEN RETURN 0; END IF;

  SELECT day_schedules INTO v_config
  FROM public.sla_business_hours LIMIT 1;

  IF v_config IS NULL THEN RETURN 0; END IF;

  -- Convert to São Paulo dates for iteration
  v_current := (p_start AT TIME ZONE v_tz)::date;
  v_end_date := (p_end AT TIME ZONE v_tz)::date;

  WHILE v_current <= v_end_date LOOP
    SELECT EXISTS(SELECT 1 FROM public.sla_holidays WHERE holiday_date = v_current) INTO v_is_holiday;
    IF v_is_holiday THEN
      v_current := v_current + 1;
      CONTINUE;
    END IF;

    v_dow := EXTRACT(ISODOW FROM v_current)::integer;

    v_schedule := NULL;
    SELECT elem INTO v_schedule
    FROM jsonb_array_elements(v_config) AS elem
    WHERE (elem->>'day')::integer = v_dow
    LIMIT 1;

    IF v_schedule IS NULL THEN
      v_current := v_current + 1;
      CONTINUE;
    END IF;

    v_day_start := (v_schedule->>'start')::time;
    v_day_end := (v_schedule->>'end')::time;

    -- Build timestamps in São Paulo timezone
    v_work_start := (v_current || ' ' || v_day_start)::timestamp AT TIME ZONE v_tz;
    v_work_end := (v_current || ' ' || v_day_end)::timestamp AT TIME ZONE v_tz;

    v_eff_start := GREATEST(v_work_start, p_start);
    v_eff_end := LEAST(v_work_end, p_end);

    IF v_eff_start < v_eff_end THEN
      v_total := v_total + EXTRACT(EPOCH FROM (v_eff_end - v_eff_start))::integer / 60;
    END IF;

    v_current := v_current + 1;
  END LOOP;

  RETURN v_total;
END;
$$;

-- Recalculate SLA for all resolved registrations that have 0 or wrong values
UPDATE vida_registrations
SET sla_minutes = calculate_business_minutes(
  COALESCE(assigned_at, created_at),
  resolved_at
)
WHERE resolved_at IS NOT NULL
  AND status IN ('aprovado', 'negado');
