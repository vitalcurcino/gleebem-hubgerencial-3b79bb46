
-- =====================================================
-- SLA Avançado: Tabelas, Colunas, Funções e Triggers
-- =====================================================

-- 1. Tabela sla_business_hours (recriar com day_schedules jsonb)
DROP TABLE IF EXISTS public.sla_business_hours CASCADE;
CREATE TABLE public.sla_business_hours (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sla_target_minutes integer NOT NULL DEFAULT 120,
  day_schedules jsonb NOT NULL DEFAULT '[
    {"day":1,"start":"08:00","end":"18:00"},
    {"day":2,"start":"08:00","end":"18:00"},
    {"day":3,"start":"08:00","end":"18:00"},
    {"day":4,"start":"08:00","end":"18:00"},
    {"day":5,"start":"08:00","end":"17:00"}
  ]'::jsonb,
  updated_by uuid,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.sla_business_hours ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage sla_business_hours"
  ON public.sla_business_hours FOR ALL
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Colaboradores can read sla_business_hours"
  ON public.sla_business_hours FOR SELECT
  TO authenticated
  USING (public.is_colaborador(auth.uid()));

-- Seed com config padrão
INSERT INTO public.sla_business_hours (sla_target_minutes) VALUES (120);

-- 2. Tabela sla_holidays
CREATE TABLE public.sla_holidays (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  holiday_date date NOT NULL UNIQUE,
  name text NOT NULL,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.sla_holidays ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage sla_holidays"
  ON public.sla_holidays FOR ALL
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Colaboradores can read sla_holidays"
  ON public.sla_holidays FOR SELECT
  TO authenticated
  USING (public.is_colaborador(auth.uid()));

-- 3. Tabela sla_registration_agents
CREATE TABLE public.sla_registration_agents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.sla_registration_agents ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage sla_registration_agents"
  ON public.sla_registration_agents FOR ALL
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Colaboradores can read sla_registration_agents"
  ON public.sla_registration_agents FOR SELECT
  TO authenticated
  USING (public.is_colaborador(auth.uid()));

-- 4. Colunas novas em vida_registrations
ALTER TABLE public.vida_registrations
  ADD COLUMN IF NOT EXISTS assigned_to uuid,
  ADD COLUMN IF NOT EXISTS assigned_at timestamptz,
  ADD COLUMN IF NOT EXISTS resolved_at timestamptz,
  ADD COLUMN IF NOT EXISTS sla_minutes integer;

-- 5. Função calculate_business_minutes (com day_schedules + feriados)
CREATE OR REPLACE FUNCTION public.calculate_business_minutes(p_start timestamptz, p_end timestamptz)
RETURNS integer
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_total integer := 0;
  v_current date;
  v_end_date date;
  v_dow integer; -- 1=Mon ... 7=Sun (ISO)
  v_day_start time;
  v_day_end time;
  v_config jsonb;
  v_schedule jsonb;
  v_work_start timestamptz;
  v_work_end timestamptz;
  v_eff_start timestamptz;
  v_eff_end timestamptz;
  v_is_holiday boolean;
BEGIN
  IF p_start >= p_end THEN RETURN 0; END IF;

  -- Load day_schedules from config
  SELECT day_schedules INTO v_config
  FROM public.sla_business_hours LIMIT 1;

  IF v_config IS NULL THEN RETURN 0; END IF;

  v_current := p_start::date;
  v_end_date := p_end::date;

  WHILE v_current <= v_end_date LOOP
    -- Check if holiday
    SELECT EXISTS(SELECT 1 FROM public.sla_holidays WHERE holiday_date = v_current) INTO v_is_holiday;
    IF v_is_holiday THEN
      v_current := v_current + 1;
      CONTINUE;
    END IF;

    -- Get ISO day of week (1=Mon, 7=Sun)
    v_dow := EXTRACT(ISODOW FROM v_current)::integer;

    -- Find schedule for this day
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

    v_work_start := (v_current || ' ' || v_day_start)::timestamptz;
    v_work_end := (v_current || ' ' || v_day_end)::timestamptz;

    -- Clamp to p_start / p_end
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

-- 6. Recreate on_registration_resolve
CREATE OR REPLACE FUNCTION public.on_registration_resolve()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF OLD.status = 'pendente' AND NEW.status IN ('aprovado', 'negado') THEN
    NEW.resolved_at := now();
    NEW.sla_minutes := public.calculate_business_minutes(NEW.created_at, now());
  END IF;
  RETURN NEW;
END;
$$;

-- Drop trigger if exists and recreate
DROP TRIGGER IF EXISTS trg_on_registration_resolve ON public.vida_registrations;
CREATE TRIGGER trg_on_registration_resolve
  BEFORE UPDATE ON public.vida_registrations
  FOR EACH ROW
  EXECUTE FUNCTION public.on_registration_resolve();

-- 7. Round-robin assignment function
CREATE OR REPLACE FUNCTION public.assign_registration_round_robin()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_agent_id uuid;
BEGIN
  -- Find agent with fewest pending registrations
  SELECT sra.user_id INTO v_agent_id
  FROM public.sla_registration_agents sra
  LEFT JOIN (
    SELECT assigned_to, COUNT(*) as pending_count
    FROM public.vida_registrations
    WHERE status = 'pendente'
    GROUP BY assigned_to
  ) counts ON counts.assigned_to = sra.user_id
  WHERE sra.is_active = true
  ORDER BY COALESCE(counts.pending_count, 0) ASC, random()
  LIMIT 1;

  IF v_agent_id IS NOT NULL THEN
    NEW.assigned_to := v_agent_id;
    NEW.assigned_at := now();
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_assign_registration_round_robin ON public.vida_registrations;
CREATE TRIGGER trg_assign_registration_round_robin
  BEFORE INSERT ON public.vida_registrations
  FOR EACH ROW
  EXECUTE FUNCTION public.assign_registration_round_robin();
