

# Plano: Sistema de SLA e Distribuição de Cadastros

## Resumo

Criar um sistema completo de SLA para cadastros de vidas, com:
1. Configuração de horário comercial pelo admin
2. Auto-distribuição round-robin dos cadastros entre agentes (colaboradores)
3. Dashboard de métricas por agente

---

## 1. Alterações no Banco de Dados

### Tabela `sla_business_hours`
Configuração do horário comercial definido pelo admin.

| Coluna | Tipo | Descrição |
|--------|------|-----------|
| id | uuid PK | |
| start_time | time | Ex: 08:00 |
| end_time | time | Ex: 18:00 |
| working_days | int[] | Dias úteis (1=seg, 5=sex) |
| sla_target_minutes | int | Meta de SLA em minutos (ex: 120) |
| updated_by | uuid | Quem alterou |
| updated_at | timestamptz | |

RLS: somente admin lê/escreve.

### Novas colunas em `vida_registrations`

| Coluna | Tipo | Descrição |
|--------|------|-----------|
| assigned_to | uuid | Agente responsável |
| assigned_at | timestamptz | Quando foi atribuído |
| resolved_at | timestamptz | Quando foi aprovado/negado |
| sla_minutes | int | SLA calculado em minutos úteis |

### Função SQL `calculate_business_minutes`
Função que recebe dois timestamps e calcula os minutos úteis entre eles (respeitando horário comercial e dias úteis da config).

### Trigger `on_registration_resolve`
Quando `status` muda de `pendente` para `aprovado`/`negado`, calcula o SLA em minutos úteis e preenche `resolved_at` e `sla_minutes`.

### Função SQL `assign_registration_round_robin`
Trigger no INSERT de `vida_registrations`: busca os colaboradores ativos, verifica quem tem menos cadastros pendentes, e atribui `assigned_to` automaticamente (round-robin equilibrado).

---

## 2. Frontend — Configuração de SLA (Admin)

Novo componente dentro da aba **Cadastro de Vidas** (sub-aba "Configurações" ou ícone de engrenagem):
- Campos para definir hora início, hora fim, dias úteis
- Campo para meta de SLA (em minutos)
- Botão salvar

---

## 3. Frontend — Distribuição e Métricas

### Na tabela de cadastros (`VidaRegistrationsPanel`)
- Coluna "Agente" mostrando o nome do colaborador atribuído
- Badge de SLA (verde se dentro da meta, vermelho se estourado)

### Novo componente `AgentMetricsDashboard`
Dashboard com cards por agente mostrando:
- Total de cadastros atribuídos
- Aprovados / Negados
- SLA médio (minutos)
- Breakdown por tipo (planilha vs individual)
- Filtro por período

---

## 4. Detalhes Técnicos

### Round-Robin
```text
INSERT vida_registrations
       │
       ▼
  Trigger: assign_registration_round_robin()
       │
       ├─ Busca colaboradores ativos (user_roles.role = 'colaborador')
       ├─ Conta pendentes por agente
       └─ Atribui ao com menos pendentes
```

### Cálculo de SLA
```text
UPDATE vida_registrations SET status = 'aprovado'/'negado'
       │
       ▼
  Trigger: on_registration_resolve()
       │
       ├─ Lê sla_business_hours config
       ├─ Calcula minutos úteis entre created_at e NOW()
       └─ SET resolved_at = NOW(), sla_minutes = X
```

### Agentes atuais (colaboradores)
6 colaboradores já cadastrados: André, Cris, Henrique, Icaro, Rebeca, Rodrigo.

---

## 5. Arquivos a criar/modificar

| Arquivo | Ação |
|---------|------|
| Migração SQL | Criar tabela, colunas, triggers, funções |
| `src/components/cisc/SLAConfigPanel.tsx` | Novo — config de horário comercial |
| `src/components/cisc/AgentMetricsDashboard.tsx` | Novo — métricas por agente |
| `src/components/cisc/VidaRegistrationsPanel.tsx` | Adicionar coluna agente + badge SLA |
| `src/pages/CISC.tsx` | Adicionar sub-aba de config/métricas |

