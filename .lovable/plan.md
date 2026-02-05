
# Plano: Modo Bloco de Prospecção

## Objetivo
Criar uma ferramenta de foco para ajudar o SDR durante blocos dedicados de prospecção, maximizando produtividade e mantendo concentração nas ligações.

## O que será criado

### 1. Botão "Iniciar Bloco de Prospecção"
Um novo botão na tela de prospecção que inicia uma sessão focada.

### 2. Tela de Modo Foco
Quando ativado, o SDR entra em uma interface simplificada com:

**Timer Regressivo/Cronômetro**
- Opção de definir duração do bloco (30min, 45min, 1h, 1h30, 2h)
- Ou modo livre (apenas cronômetro contando tempo)
- Barra de progresso visual

**Card do Lead Atual**
- Exibe apenas o próximo lead a ser contatado (em destaque)
- Informações: empresa, telefone, segmento
- Botões grandes: Ligar (telefone), WhatsApp, Registrar Ligação

**Fila de Leads**
- Lista compacta dos próximos leads na fila
- Possibilidade de pular um lead

**Contador de Sessão (em tempo real)**
- Ligações realizadas no bloco atual
- Contatos que atenderam
- Reuniões agendadas no bloco
- Tempo médio por ligação

**Barra de Progresso de Meta**
- Definir meta de ligações para o bloco (ex: 20 ligações)
- Barra visual mostrando progresso

### 3. Funcionalidades de Foco

**Registro Rápido**
- Ao registrar ligação, avança automaticamente para próximo lead
- Botões de atalho para status mais comuns

**Filtro Inteligente de Fila**
- Prioriza leads:
  1. Com callback agendado para hoje
  2. Nunca contatados
  3. Que não atenderam (retry)

**Mensagens Motivacionais**
- Ao atingir marcos (10 ligações, 20 ligações, primeira reunião)
- Celebração ao bater meta

### 4. Registro de Sessões
- Salvar histórico de blocos realizados
- Dashboard mostrando performance por bloco

---

## Detalhes Técnicos

### Novo Componente
`src/components/cic/ProspectingFocusMode.tsx`

### Estados Principais
```text
+------------------+     +-------------------+
|   Lista Normal   | --> |   Modo Foco       |
|                  |     |                   |
| [Iniciar Bloco]  |     | Timer + Lead Card |
+------------------+     | + Fila + Métricas |
                         +-------------------+
                                  |
                                  v
                         +-------------------+
                         |   Resumo Final    |
                         | (ao encerrar)     |
                         +-------------------+
```

### Dados da Sessão (state local)
- startTime: timestamp início
- duration: duração planejada (ou null se livre)
- callsGoal: meta de ligações
- callsMade: contador
- currentProspectId: lead atual
- queue: fila de leads ordenada

### Ordenação da Fila
1. Callbacks para hoje (ordenados por horário)
2. Leads nunca contatados (ordenados por created_at)
3. Leads que não atenderam na última tentativa

### Tabela para Histórico (opcional - banco de dados)
```sql
CREATE TABLE prospecting_sessions (
  id uuid PRIMARY KEY,
  sdr_id uuid NOT NULL,
  started_at timestamptz,
  ended_at timestamptz,
  duration_minutes int,
  calls_made int,
  answered int,
  meetings_scheduled int
);
```

---

## Fluxo de Uso

1. SDR clica em "Iniciar Bloco de Prospecção"
2. Define duração (ou modo livre) e meta de ligações
3. Interface muda para modo foco com lead em destaque
4. Realiza ligação e registra resultado
5. Sistema avança automaticamente para próximo lead
6. Ao atingir tempo ou meta, exibe resumo da sessão
7. Opção de estender ou encerrar

---

## Benefícios

- Elimina distrações (interface minimalista)
- Gamificação leve (metas, progresso, celebrações)
- Feedback em tempo real da performance
- Histórico para análise posterior
- Priorização automática de leads
