
# Plano: Portal de Cadastro de Vidas para Clientes

## Status: ✅ Implementado (Fase 1.1 - Formulários)

### Implementado:
- ✅ Tabela `vida_registrations` criada
- ✅ Tabela `vida_forms` criada (formulários gerenciáveis)
- ✅ Edge function `public-vida-registration` atualizada
- ✅ Página pública `/f/{slug}` para formulários
- ✅ Wizard completo com 4 etapas
- ✅ Múltiplos cadastros por sessão
- ✅ Integração com n8n
- ✅ Gerenciador de formulários `VidaFormsManager`

### Pendente (Fase 2):
- ⏳ Adicionar VidaFormsManager ao painel admin
- ⏳ Painel de aprovação no admin
- ⏳ Notificações internas

## Visão Geral
Transformar o formulário interno existente em um portal público de cadastro de vidas, permitindo que clientes (empresas parceiras) acessem via link ou código e façam o cadastro/cancelamento de seus colaboradores.

## Arquitetura Proposta

```text
+-------------------+     +-------------------+     +-------------------+
|   Link Público    |     |   Identificação   |     |   Formulário de   |
|  /cadastro-vidas  | --> |   da Empresa      | --> |   Cadastro        |
|  ?empresa=ABC123  |     |   (CNPJ/Código)   |     |   de Vida         |
+-------------------+     +-------------------+     +-------------------+
                                                            |
                                                            v
                                                    +-------------------+
                                                    | Salva no Banco +  |
                                                    | Envia n8n +       |
                                                    | Status: Pendente  |
                                                    +-------------------+
```

---

## Funcionalidades

### 1. Acesso ao Formulário
- **Rota pública**: `/cadastro-vidas` (não requer login)
- **Duas formas de identificar a empresa**:
  - Via query param: `/cadastro-vidas?empresa=ABC123` (link compartilhável)
  - Via campo de busca: digitar CNPJ ou código da empresa

### 2. Fluxo do Formulário para Clientes
**Etapa 1 - Identificação da Empresa**
- Campo para CNPJ ou código (se não veio pela URL)
- Valida se empresa existe e está ativa
- Exibe nome da empresa e serviços contratados
- Mensagem personalizada: "Olá, Parceiro [Nome Empresa]!"

**Etapa 2 - Ação Desejada**
- Cadastrar Novo Usuário
- Cancelar Usuário Existente

**Etapa 3 - Dados do Beneficiário**
- Nome completo, CPF, Data de nascimento
- Nome da mãe, Sexo, Celular, E-mail
- Endereço completo
- Tipo: Titular ou Dependente (se dependente, pede CPF do titular)

**Etapa 4 - Serviços**
- Exibe automaticamente os serviços contratados pela empresa
- Permite escolher "Plano Completo" ou serviços específicos

**Etapa 5 - Confirmação**
- Resumo do cadastro
- Opção: "Deseja cadastrar outra pessoa?" ou "Finalizar"

### 3. Múltiplos Cadastros por Sessão
- Após confirmar um cadastro, pergunta se quer adicionar mais
- Lista de cadastros pendentes na sessão
- Pode finalizar todos de uma vez ou um por um

### 4. Armazenamento e Fluxo de Aprovação
**Nova tabela: `vida_registrations`**
- Campos: id, company_id, tipo (cadastro/cancelamento), dados do beneficiário, status (pendente/aprovado/negado), created_at, approved_at, approved_by, observações

**Status possíveis:**
- `pendente` - Aguardando aprovação interna
- `aprovado` - Processado com sucesso
- `negado` - Rejeitado (com motivo)

**Ações automáticas ao criar registro:**
1. Salva no banco com status "pendente"
2. Envia para n8n (webhook atual)
3. Notifica time interno

### 5. Painel de Aprovação (Interno)
- Nova aba no admin ou CISC
- Lista cadastros pendentes por empresa
- Botões: Aprovar / Negar (com motivo)
- Filtros: por empresa, data, status

---

## Detalhes Técnicos

### Novo Componente
`src/components/public/PublicRegistrationWizard.tsx`

### Nova Rota
`/cadastro-vidas` - Página pública sem autenticação

### Nova Tabela (banco de dados)
```sql
CREATE TABLE vida_registrations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID REFERENCES companies(id),
  company_code TEXT,
  company_name TEXT,
  
  -- Tipo de ação
  action_type TEXT NOT NULL CHECK (action_type IN ('cadastro', 'cancelamento')),
  registration_type TEXT CHECK (registration_type IN ('individual', 'importacao')),
  
  -- Dados do beneficiário
  full_name TEXT,
  cpf TEXT,
  birth_date DATE,
  mother_name TEXT,
  gender TEXT,
  cellphone TEXT,
  email TEXT,
  address TEXT,
  neighborhood TEXT,
  city TEXT,
  state TEXT,
  zip_code TEXT,
  holder_type TEXT CHECK (holder_type IN ('titular', 'dependente')),
  holder_cpf TEXT,
  
  -- Serviços
  service_type TEXT,
  selected_services JSONB DEFAULT '[]',
  observations TEXT,
  
  -- Arquivo (para importação em massa)
  file_url TEXT,
  file_name TEXT,
  
  -- Status e aprovação
  status TEXT NOT NULL DEFAULT 'pendente' CHECK (status IN ('pendente', 'aprovado', 'negado')),
  rejection_reason TEXT,
  approved_at TIMESTAMPTZ,
  approved_by UUID,
  
  -- Metadados
  session_id UUID,
  ip_address TEXT,
  user_agent TEXT,
  n8n_sent BOOLEAN DEFAULT false,
  n8n_sent_at TIMESTAMPTZ,
  
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- RLS: Sem autenticação para INSERT (público)
-- Admins e colaboradores podem ver/gerenciar todos
```

### Nova Edge Function
`supabase/functions/public-vida-registration/index.ts`
- Aceita cadastros sem autenticação (valida código da empresa)
- Salva no banco
- Encaminha para n8n
- Retorna confirmação

### Componentes a Criar
1. `src/pages/PublicCadastroVidas.tsx` - Página pública
2. `src/components/public/PublicRegistrationWizard.tsx` - Wizard adaptado
3. `src/components/public/CompanyIdentification.tsx` - Identificação da empresa
4. `src/components/public/BeneficiaryForm.tsx` - Dados do beneficiário
5. `src/components/public/SessionSummary.tsx` - Lista de cadastros da sessão
6. `src/components/admin/VidaRegistrationsApproval.tsx` - Painel de aprovação

---

## Diferenças do Formulário Atual (Interno) vs Novo (Público)

| Aspecto | Interno (atual) | Público (novo) |
|---------|-----------------|----------------|
| Autenticação | Requer login | Não requer |
| Identificação | Via perfil logado | Via CNPJ/código |
| Múltiplos cadastros | Um por vez | Vários na sessão |
| Status | Enviado direto | Pendente aprovação |
| Armazenamento | Só n8n | Banco + n8n |
| Design | Tema padrão | Personalizado por empresa |

---

## Melhorias Inspiradas no JotForm

1. **Mensagem de boas-vindas personalizada**
   - "Olá, Parceiro TopConta! Vamos aproveitar esse benefício?"

2. **Indicador de tempo estimado**
   - "É bem rápido, separe 40 segundos para cada cadastro"

3. **Navegação por páginas** (bottom tabs)
   - Indicador visual de progresso

4. **Workflow de aprovação**
   - Igual ao JotForm: "Aguardando", "Aprovado", "Em Andamento"

5. **Histórico de envios por empresa**
   - Lista com status e data

---

## Benefícios

- Substitui JotForm (economia de custo)
- Dados centralizados no sistema
- Controle de aprovação interno
- Histórico completo por empresa
- Relatórios de cadastros
- Experiência personalizada por parceiro
