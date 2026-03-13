
# Plano: SLA Avançado — IMPLEMENTADO ✅

## Tabelas criadas
- `sla_business_hours` — com `day_schedules` JSONB (horário por dia)
- `sla_holidays` — feriados excluídos do SLA
- `sla_registration_agents` — agentes específicos de cadastro

## Colunas adicionadas em `vida_registrations`
- `assigned_to`, `assigned_at`, `resolved_at`, `sla_minutes`

## Funções e Triggers
- `calculate_business_minutes()` — respeita day_schedules + feriados
- `on_registration_resolve()` — calcula SLA ao aprovar/negar
- `assign_registration_round_robin()` — distribui entre agentes ativos

## Frontend
- `SLAConfigPanel.tsx` — 4 seções: horário por dia, meta SLA, feriados, agentes
- `AgentMetricsDashboard.tsx` — busca de `sla_registration_agents`
- `VidaRegistrationsPanel.tsx` — coluna agente + badge SLA
