
# Plano: Módulo de Prospecção Outbound no CIC

## Visão Geral

Vou criar um módulo completo de prospecção outbound dentro do CIC que permite:
1. Upload de planilhas CSV com leads de prospecção
2. Visualização e gerenciamento das empresas prospectadas
3. Registro de ligações e status de cada contato
4. Dashboard com métricas e análises de performance

## Análise do CSV

Baseado no arquivo enviado, identifiquei a estrutura:

| Coluna | Descrição | Uso |
|--------|-----------|-----|
| Antendeu | TRUE/FALSE | Status se atendeu a ligação |
| Empresa | Nome da empresa | Identificador principal |
| avalição | Rating (ex: 4,8) | Score/avaliação da empresa |
| comentários | Número (reviews) | Quantidade de avaliações |
| Segmento | Tipo de negócio | Categorização |
| Endereço | Endereço físico | Localização |
| Telefone | Número de contato | Para ligações |
| (colunas extras) | Nome contato, dia, horário | Agendamento |

## Nova aba no CIC

O CIC passará de 3 para 4 abas:

```text
┌──────────────────────────────────────────────────────────────────────────┐
│  CIC - Centro de Inteligência Comercial                                  │
├──────────────────────────────────────────────────────────────────────────┤
│  [Contorno de Objeções] [Insights de Vendas] [Treinamentos] [Prospecção] │
└──────────────────────────────────────────────────────────────────────────┘
```

## O que será criado

### 1. Tabela `outbound_prospects`
Armazena todas as empresas importadas para prospecção:

| Campo | Tipo | Descrição |
|-------|------|-----------|
| id | uuid | Identificador único |
| batch_id | uuid | ID do lote de importação |
| empresa | text | Nome da empresa |
| segmento | text | Segmento de atuação |
| endereco | text | Endereço |
| telefone | text | Telefone de contato |
| avaliacao | numeric | Rating/avaliação |
| n_avaliacoes | integer | Quantidade de avaliações |
| contato_nome | text | Nome do contato (se houver) |
| contato_dia | text | Dia preferencial de contato |
| contato_horario | text | Horário preferencial |
| observacao | text | Observações adicionais |
| created_at | timestamp | Data de criação |
| created_by | uuid | Quem importou |

### 2. Tabela `outbound_call_logs`
Registra cada ligação/tentativa de contato:

| Campo | Tipo | Descrição |
|-------|------|-----------|
| id | uuid | Identificador único |
| prospect_id | uuid | Referência ao prospect |
| sdr_id | uuid | Quem fez a ligação |
| sdr_name | text | Nome do SDR |
| called_at | timestamp | Data/hora da ligação |
| status | text | atendeu, nao_atendeu, ocupado, caixa_postal |
| duration_seconds | integer | Duração em segundos |
| outcome | text | agendou_reuniao, enviou_whats, sem_interesse, callback |
| notes | text | Observações da ligação |
| callback_date | timestamp | Data para retorno (se aplicável) |

### 3. Tabela `outbound_batches`
Controla os lotes de importação:

| Campo | Tipo | Descrição |
|-------|------|-----------|
| id | uuid | Identificador único |
| name | text | Nome do lote (ex: "Janeiro 2026") |
| file_name | text | Nome do arquivo original |
| total_records | integer | Total de registros importados |
| created_at | timestamp | Data de criação |
| created_by | uuid | Quem importou |

## Interface do Usuário

### Tela de Prospecção (nova aba)

```text
┌──────────────────────────────────────────────────────────────────────┐
│  📞 Prospecção Outbound                                              │
│  ─────────────────────────────────────────────────────────────────── │
│                                                                      │
│  ┌── Métricas Rápidas ──────────────────────────────────────────────┐│
│  │ 📊 698 Leads  │ ✅ 125 Atenderam │ 📅 28 Reuniões │ 📈 18.5% Conv ││
│  └──────────────────────────────────────────────────────────────────┘│
│                                                                      │
│  ┌── Ações ─────────────────────────────────────────────────────────┐│
│  │ [📤 Importar Planilha]  [📊 Dashboard]  [📋 Lotes Importados]   ││
│  └──────────────────────────────────────────────────────────────────┘│
│                                                                      │
│  ┌── Filtros ───────────────────────────────────────────────────────┐│
│  │ Status: [Todos ▼]  Segmento: [Todos ▼]  Busca: [__________]     ││
│  └──────────────────────────────────────────────────────────────────┘│
│                                                                      │
│  ┌── Lista de Prospects ────────────────────────────────────────────┐│
│  │ ┌────────────────────────────────────────────────────────────┐  ││
│  │ │ 🏢 Inplast                           ⚪ Não contatado       │  ││
│  │ │ Fabricante | (79) 3024-9200 | ⭐ 4.8                        │  ││
│  │ │ [📞 Registrar Ligação] [📱 WhatsApp] [📋 Histórico]         │  ││
│  │ └────────────────────────────────────────────────────────────┘  ││
│  │ ┌────────────────────────────────────────────────────────────┐  ││
│  │ │ 🏢 Comercial Gerdau                  ✅ Atendeu             │  ││
│  │ │ Distribuidor de aço | (79) 3234-8000 | ⭐ 4.8               │  ││
│  │ │ 📅 Reunião agendada: 25/01 às 10h                           │  ││
│  │ │ [📞 Registrar Ligação] [📱 WhatsApp] [📋 Histórico]         │  ││
│  │ └────────────────────────────────────────────────────────────┘  ││
│  └──────────────────────────────────────────────────────────────────┘│
└──────────────────────────────────────────────────────────────────────┘
```

### Modal de Importação

```text
┌────────────────────────────────────────────┐
│  📤 Importar Planilha de Prospecção       │
├────────────────────────────────────────────┤
│                                            │
│  Nome do Lote: [Janeiro 2026             ] │
│                                            │
│  ┌──────────────────────────────────────┐  │
│  │  Arraste seu arquivo CSV aqui        │  │
│  │  ou clique para selecionar           │  │
│  │                                      │  │
│  │  📄 OPP_Jan_2026_-_Página1.csv      │  │
│  │     698 registros detectados         │  │
│  └──────────────────────────────────────┘  │
│                                            │
│  [Cancelar]              [Importar Agora]  │
└────────────────────────────────────────────┘
```

### Modal de Registro de Ligação

```text
┌────────────────────────────────────────────┐
│  📞 Registrar Ligação - Inplast           │
├────────────────────────────────────────────┤
│                                            │
│  Status: [Atendeu ▼]                       │
│                                            │
│  Duração: [__:__] min                      │
│                                            │
│  Resultado:                                │
│  ○ Agendou reunião                         │
│  ○ Enviou WhatsApp/Material                │
│  ○ Sem interesse                           │
│  ○ Callback (ligar novamente)              │
│                                            │
│  Se callback, quando?                      │
│  [25/01/2026] às [10:00]                   │
│                                            │
│  Observações:                              │
│  [________________________________]        │
│  [________________________________]        │
│                                            │
│  [Cancelar]              [Salvar Ligação]  │
└────────────────────────────────────────────┘
```

### Dashboard de Prospecção

```text
┌──────────────────────────────────────────────────────────────────────┐
│  📊 Dashboard de Prospecção                                          │
├──────────────────────────────────────────────────────────────────────┤
│                                                                      │
│  ┌── Funil de Conversão ────────┐  ┌── Ligações por Dia ───────────┐│
│  │                               │  │       ▄                       ││
│  │  [========] 698 Total         │  │     ▄ █ ▄                     ││
│  │  [=====]    412 Contatados    │  │   ▄ █ █ █ ▄                   ││
│  │  [===]      125 Atenderam     │  │ ▄ █ █ █ █ █ ▄                 ││
│  │  [=]        28 Reuniões       │  │ Seg Ter Qua Qui Sex           ││
│  │                               │  │                               ││
│  └───────────────────────────────┘  └───────────────────────────────┘│
│                                                                      │
│  ┌── Performance por SDR ─────────────────────────────────────────┐ │
│  │ SDR         │ Ligações │ Atendidos │ Reuniões │ Conversão │    │ │
│  │─────────────┼──────────┼───────────┼──────────┼───────────┼────│ │
│  │ João Silva  │    45    │    18     │    5     │   27.8%   │ ★  │ │
│  │ Maria Santos│    38    │    12     │    3     │   25.0%   │    │ │
│  │ Pedro Costa │    29    │     8     │    2     │   25.0%   │    │ │
│  └─────────────────────────────────────────────────────────────────┘ │
│                                                                      │
│  ┌── Melhores Segmentos ────────┐  ┌── Horários com Mais Sucesso ─┐ │
│  │ 1. Fabricante       32%      │  │ 🏆 10h-11h - 35% atendimento  │ │
│  │ 2. Distribuidor     28%      │  │ 🥈 14h-15h - 28% atendimento  │ │
│  │ 3. Metalúrgica      22%      │  │ 🥉 16h-17h - 22% atendimento  │ │
│  └───────────────────────────────┘  └───────────────────────────────┘ │
└──────────────────────────────────────────────────────────────────────┘
```

## Arquivos a serem criados/modificados

| Arquivo | Ação | Descrição |
|---------|------|-----------|
| Migração SQL | Criar | Tabelas `outbound_prospects`, `outbound_call_logs`, `outbound_batches` |
| `src/pages/CIC.tsx` | Modificar | Adicionar 4ª aba "Prospecção" |
| `src/components/cic/OutboundProspecting.tsx` | Criar | Componente principal da aba |
| `src/components/cic/ProspectCard.tsx` | Criar | Card de cada empresa prospect |
| `src/components/cic/ImportProspectsDialog.tsx` | Criar | Modal de importação CSV |
| `src/components/cic/CallLogDialog.tsx` | Criar | Modal de registro de ligação |
| `src/components/cic/ProspectingDashboard.tsx` | Criar | Dashboard com métricas |
| `src/components/cic/ProspectCallHistory.tsx` | Criar | Histórico de ligações |
| `src/components/cic/ProspectFilters.tsx` | Criar | Filtros de busca |

## Fluxo de uso

```text
┌─────────────┐     ┌──────────────┐     ┌────────────────┐
│  SDR faz    │     │  Importa no  │     │  Sistema       │
│  prospecção │────▶│  sistema     │────▶│  processa CSV  │
│  no Google  │     │  (upload)    │     │  e armazena    │
└─────────────┘     └──────────────┘     └────────────────┘
                                                 │
                                                 ▼
┌─────────────┐     ┌──────────────┐     ┌────────────────┐
│  Dashboard  │     │  Registra    │     │  Visualiza     │
│  atualiza   │◀────│  ligação     │◀────│  lista de      │
│  métricas   │     │  no sistema  │     │  prospects     │
└─────────────┘     └──────────────┘     └────────────────┘
```

## Funcionalidades principais

1. **Importação de CSV**
   - Parser inteligente que detecta colunas automaticamente
   - Validação de dados (telefone, etc.)
   - Preview antes de confirmar

2. **Gestão de Prospects**
   - Lista paginada com filtros
   - Ordenação por status, segmento, data
   - Busca por nome de empresa

3. **Registro de Ligações**
   - Status: atendeu, não atendeu, ocupado, caixa postal
   - Resultado: reunião, material enviado, sem interesse, callback
   - Agendamento de callback

4. **Métricas e Analytics**
   - Taxa de atendimento
   - Taxa de conversão (ligação para reunião)
   - Performance por SDR
   - Melhores horários/dias
   - Segmentos mais receptivos

---

## Detalhes Técnicos

### Estrutura das Tabelas

```sql
-- Lotes de importação
CREATE TABLE outbound_batches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  file_name TEXT,
  total_records INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now(),
  created_by UUID NOT NULL
);

-- Prospects importados
CREATE TABLE outbound_prospects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  batch_id UUID REFERENCES outbound_batches(id) ON DELETE CASCADE,
  empresa TEXT NOT NULL,
  segmento TEXT,
  endereco TEXT,
  telefone TEXT,
  avaliacao NUMERIC,
  n_avaliacoes INTEGER,
  contato_nome TEXT,
  contato_dia TEXT,
  contato_horario TEXT,
  observacao TEXT,
  status TEXT DEFAULT 'nao_contatado',
  created_at TIMESTAMPTZ DEFAULT now(),
  created_by UUID NOT NULL
);

-- Log de ligações
CREATE TABLE outbound_call_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  prospect_id UUID REFERENCES outbound_prospects(id) ON DELETE CASCADE,
  sdr_id UUID NOT NULL,
  sdr_name TEXT,
  called_at TIMESTAMPTZ DEFAULT now(),
  status TEXT NOT NULL, -- atendeu, nao_atendeu, ocupado, caixa_postal
  duration_seconds INTEGER,
  outcome TEXT, -- agendou_reuniao, enviou_material, sem_interesse, callback
  notes TEXT,
  callback_date TIMESTAMPTZ
);
```

### Políticas RLS

- Admins e colaboradores podem fazer CRUD em todas as tabelas
- Cada usuário vê seus próprios registros de ligação
- Prospects são visíveis para todos os colaboradores

### Parser CSV

O parser irá:
1. Detectar o separador (vírgula ou ponto-e-vírgula)
2. Mapear colunas para campos conhecidos
3. Limpar dados (remover caracteres especiais de telefone)
4. Converter avaliação de "4,8" para 4.8
5. Detectar colunas extras para observações
