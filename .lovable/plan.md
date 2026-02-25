

# Plano: SLA Avançado — Agentes Específicos, Horários por Dia e Feriados

## Situação Atual

A migração anterior **falhou** — as tabelas `sla_business_hours` e as colunas extras em `vida_registrations` não existem no banco. A função `on_registration_resolve` existe mas está órfã (sem tabela para referenciar). Preciso criar tudo do zero, já incorporando os 3 requisitos novos.

---

## 1. Banco de Dados — Novas Tabelas e Colunas

### Tabela `sla_business_hours`
Configuração geral + horários **por dia da semana**.

| Coluna | Tipo | Descrição |
|--------|------|-----------|
| id | uuid PK | |
| sla_target_minutes | int | Meta de SLA (ex: 120) |
| day_schedules | jsonb | Horário por dia: `[{day:1,start:"08:00",end:"18:00"},{day:5,start:"08:00",end:"17:00"}]` |
| updated_by | uuid | |
| updated_at | timestamptz | |

Formato de `day_schedules`:
```text
[
  { "day": 1, "start": "08:00", "end": "18:00" },   // Seg
  { "day": 2, "start": "08:00", "end": "18:00" },   // Ter
  { "day": 3, "start": "08:00", "end": "18:00" },   // Qua
  { "day": 4, "start": "08:00", "end": "18:00" },   // Qui
  { "day": 5, "start": "08:00", "end": "17:00" },   // Sex (sai mais cedo)
]
```
Dias que não estão na lista = não são úteis.

### Tabela `sla_holidays`
Feriados que devem ser excluídos do cálculo de SLA.

| Coluna | Tipo | Descrição |
|--------|------|-----------|
| id | uuid PK | |
| holiday_date | date UNIQUE | Data do feriado |
| name | text | Ex: "Natal", "Carnaval" |
| created_by | uuid | |
| created_at | timestamptz | |

### Tabela `sla_registration_agents`
Define quais colaboradores são agentes de cadastro (em vez de usar todos os colaboradores).

| Coluna | Tipo | Descrição |
|--------|------|-----------|
| id | uuid PK | |
| user_id | uuid UNIQUE | Referência ao perfil do colaborador |
| is_active | boolean | Pode ser desativado sem deletar |
| created_at | timestamptz | |

### Colunas novas em `vida_registrations`

| Coluna | Tipo |
|--------|------|
| assigned_to | uuid |
| assigned_at | timestamptz |
| resolved_at | timestamptz |
| sla_minutes | int |

### Funções SQL

- **`calculate_business_minutes(start, end)`** — recalculada para ler `day_schedules` (horário por dia) e excluir datas da tabela `sla_holidays`.
- **`assign_registration_round_robin()`** — trigger no INSERT de `vida_registrations`: busca agentes de `sla_registration_agents` (is_active=true), atribui ao com menos pendentes.
- **`on_registration_resolve()`** — já existe, será recriada para usar a nova `calculate_business_minutes`.

### RLS
- `sla_business_hours`: admin lê/escreve
- `sla_holidays`: admin lê/escreve
- `sla_registration_agents`: admin lê/escreve; colaboradores podem ler

---

## 2. Frontend — `SLAConfigPanel.tsx` (Reescrita)

Três seções dentro do painel de configurações:

### Seção "Horário Comercial por Dia"
- Grid com 7 dias da semana
- Cada dia tem: checkbox (ativo/inativo) + campo hora início + campo hora fim
- Ex: Sexta com "08:00 → 17:00", Sábado desmarcado

### Seção "Feriados"
- Lista de feriados cadastrados (data + nome)
- Botão "Adicionar feriado" com date picker + campo nome
- Botão de deletar em cada feriado

### Seção "Meta de SLA"
- Campo numérico para minutos (já existe)

### Seção "Agentes de Cadastro"
- Lista dos 6 colaboradores com checkbox para ativar/desativar como agente
- Mostra nome e email de cada um
- Apenas os marcados receberão cadastros pelo round-robin

---

## 3. Frontend — `AgentMetricsDashboard.tsx`

Ajuste para buscar agentes de `sla_registration_agents` em vez de `user_roles.role = 'colaborador'`.

---

## 4. Fluxo de Distribuição Atualizado

```text
INSERT vida_registrations
       │
       ▼
  Trigger: assign_registration_round_robin()
       │
       ├─ Busca sla_registration_agents WHERE is_active = true
       ├─ Conta pendentes por agente
       └─ Atribui ao com menos pendentes
```

## 5. Cálculo de SLA Atualizado

```text
Para cada dia entre start e end:
  1. É feriado? (sla_holidays) → pula
  2. Tem schedule para esse dia da semana? (day_schedules) → não → pula
  3. Calcula minutos úteis naquele dia respeitando horário específico
  4. Soma tudo
```

---

## 6. Arquivos a Criar/Modificar

| Arquivo | Ação |
|---------|------|
| Migração SQL | Criar 3 tabelas, colunas, triggers, funções, seed |
| `src/components/cisc/SLAConfigPanel.tsx` | Reescrever — horários por dia, feriados, agentes |
| `src/components/cisc/AgentMetricsDashboard.tsx` | Ajustar query de agentes |
| `src/components/cisc/VidaRegistrationsPanel.tsx` | Manter coluna agente + badge SLA |

