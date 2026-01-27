
# Plano: Adicionar Participantes e Envio de E-mail em Eventos

## Visão Geral

Vou implementar a funcionalidade de adicionar pessoas principais (participantes) aos eventos do calendário, com um botão para enviar convites por e-mail para esses participantes.

## O que será criado

### 1. Nova tabela no banco de dados
Uma tabela `event_attendees` para armazenar a relação entre eventos e participantes:

| Campo | Tipo | Descrição |
|-------|------|-----------|
| id | uuid | Identificador único |
| event_id | uuid | Referência ao evento |
| profile_id | uuid | Referência ao perfil do usuário |
| email | text | E-mail do participante |
| name | text | Nome do participante |
| invite_sent_at | timestamp | Data/hora do último envio de convite |
| created_at | timestamp | Data de criação |

### 2. Alterações no formulário de evento
- Campo de seleção múltipla para escolher participantes (busca na tabela `profiles`)
- Exibição dos participantes selecionados como "chips" removíveis
- Salvamento automático dos participantes junto com o evento

### 3. Botão "Enviar Convite"
- Visível apenas quando o evento já foi criado e tem participantes
- Ao clicar, envia e-mail para todos os participantes selecionados
- Mostra feedback de sucesso/erro

### 4. Edge Function para envio de e-mail
- Nova função `send-event-invite` que:
  - Recebe o ID do evento
  - Busca os dados do evento e participantes
  - Envia e-mail com detalhes do evento (título, data, horário, descrição)
  - Atualiza o campo `invite_sent_at`

## Requisito: API Key do Resend

Para enviar e-mails, será necessário configurar uma API key do Resend:

1. Acesse https://resend.com e crie uma conta (se ainda não tiver)
2. Valide seu domínio em https://resend.com/domains
3. Crie uma API key em https://resend.com/api-keys
4. Você precisará fornecer essa chave quando solicitado

## Fluxo do Usuário

```text
┌─────────────────────────────────────────────────────────────┐
│                     Novo/Editar Evento                       │
├─────────────────────────────────────────────────────────────┤
│  Título: [Sergipe é Aqui                              ]     │
│  Descrição: [Detalhes do evento...                    ]     │
│  Data: [30/01/2026]    Horário: [06:00]                     │
│  Data Fim: [30/01/2026] Horário Fim: [14:00]                │
│  Tipo: [Geral ▼]                                            │
│                                                             │
│  ┌───────────────────────────────────────────────────────┐  │
│  │ Participantes                                         │  │
│  │ [Buscar participante...                          ▼]   │  │
│  │                                                       │  │
│  │ ┌──────────────┐ ┌──────────────┐ ┌──────────────┐   │  │
│  │ │ Marcos Vital × │ Lucas Reis × │ │ Henrique L. × │   │  │
│  │ └──────────────┘ └──────────────┘ └──────────────┘   │  │
│  └───────────────────────────────────────────────────────┘  │
│                                                             │
│  [Excluir]              [Cancelar] [Enviar Convite] [Salvar]│
└─────────────────────────────────────────────────────────────┘
```

## Arquivos que serão modificados/criados

| Arquivo | Ação |
|---------|------|
| Migração SQL | Criar tabela `event_attendees` com RLS |
| `src/components/dashboard/DashboardEventForm.tsx` | Adicionar campo de participantes e botão enviar |
| `supabase/functions/send-event-invite/index.ts` | Nova edge function para envio de e-mails |
| `supabase/config.toml` | Configurar a nova edge function |

---

## Detalhes Técnicos

### Estrutura da Tabela `event_attendees`

```sql
CREATE TABLE event_attendees (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID NOT NULL REFERENCES company_events(id) ON DELETE CASCADE,
  profile_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  email TEXT NOT NULL,
  name TEXT,
  invite_sent_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Índices para performance
CREATE INDEX idx_event_attendees_event_id ON event_attendees(event_id);

-- RLS Policies
ALTER TABLE event_attendees ENABLE ROW LEVEL SECURITY;

-- Admins e colaboradores podem gerenciar participantes
CREATE POLICY "Admins e colaboradores podem ver participantes"
  ON event_attendees FOR SELECT
  USING (has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'colaborador'));

CREATE POLICY "Admins e colaboradores podem inserir participantes"
  ON event_attendees FOR INSERT
  WITH CHECK (has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'colaborador'));

CREATE POLICY "Admins e colaboradores podem atualizar participantes"
  ON event_attendees FOR UPDATE
  USING (has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'colaborador'));

CREATE POLICY "Admins e colaboradores podem deletar participantes"
  ON event_attendees FOR DELETE
  USING (has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'colaborador'));
```

### Edge Function `send-event-invite`

A função irá:
1. Validar autenticação do usuário
2. Buscar dados do evento pelo ID
3. Buscar participantes do evento
4. Usar Resend para enviar e-mail com template HTML
5. Atualizar `invite_sent_at` para cada participante

### Template do E-mail

```html
Assunto: Convite: {título do evento}

Corpo:
- Nome do evento
- Data e horário
- Descrição (se houver)
- Tipo do evento
- Botão/link para mais detalhes
```
