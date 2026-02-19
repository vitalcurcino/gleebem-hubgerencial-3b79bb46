
# Plano: Plataforma Multi-Tenant de Cadastro de Vidas (Portal de Parceiros)

## Visão Geral do Que Será Construído

Você quer transformar o portal de cadastro em uma plataforma onde **empresas parceiras** (distribuidores, revendedores) possam:

1. Ter acesso a um portal próprio e personalizado
2. Dentro desse portal, cadastrar as **empresas clientes delas** e gerar links de cadastro para cada uma
3. Seus colaboradores continuam gerenciando tudo por cima (aprovações, formulários, etc.)

---

## Arquitetura da Solução

```text
GLEEBEM (seu time)
└── Gerencia parceiros, aprova cadastros, supervisiona tudo

PARCEIRO (ex: distribuidora de benefícios)
└── Acessa o Portal do Parceiro via login próprio
└── Cria e gerencia suas empresas clientes
└── Gera links de cadastro para cada cliente
└── Acompanha o status dos cadastros dos seus clientes

EMPRESA CLIENTE DO PARCEIRO
└── Recebe o link → preenche o cadastro de vidas
└── Cadastros entram como "pendente" → aprovação do seu time
```

---

## O Que Será Criado

### 1. Novas Tabelas no Banco de Dados

**`partner_users`** — Usuários que representam parceiros no sistema
```
- id, email, name, company_name (empresa do parceiro), is_active
- created_at, created_by (quem do seu time criou)
```

**`partner_companies`** — Empresas clientes gerenciadas pelos parceiros
```
- id, partner_user_id (FK), name, cnpj, contact_name, contact_email
- services (JSONB — quais serviços contrataram)
- is_active, created_at
```

**`partner_forms`** — Formulários de cadastro gerados pelos parceiros para seus clientes
```
- id, partner_user_id, partner_company_id, slug (único)
- welcome_message, is_active, expires_at, created_at
```

Os cadastros submetidos continuam indo para `vida_registrations`, mas com `partner_user_id` preenchido para rastreabilidade.

### 2. Sistema de Autenticação para Parceiros

- Nova rota `/partner/login` — Login exclusivo para parceiros (email + senha)
- Ao logar, o parceiro é redirecionado para o **Portal do Parceiro**
- Não compartilha login com o hub interno
- Seu time cria as contas dos parceiros manualmente pelo admin

### 3. Portal do Parceiro (`/partner/dashboard`)

Uma interface separada e limpa (sem misturar com o hub gerencial) com:

- **Visão Geral**: Quantas empresas clientes cadastradas, quantos cadastros de vidas submetidos, quantos aprovados/pendentes
- **Minhas Empresas**: Lista das empresas clientes do parceiro com botão "Gerar Link de Cadastro"
- **Links Gerados**: Lista de formulários ativos com opção de copiar link, ver status, desativar
- **Histórico de Cadastros**: Todos os cadastros submetidos pelas empresas clientes desse parceiro

### 4. Gerenciamento de Parceiros no Admin (Hub Interno)

Nova aba na tela de Admin:

- **Criar Parceiro**: Nome, email, empresa, senha provisória
- **Lista de Parceiros**: Ver todos os parceiros ativos/inativos
- **Visão por Parceiro**: Ver as empresas e cadastros de cada um
- Quando criar um parceiro, o sistema gera as credenciais de acesso

### 5. Separação Limpa no Hub

O hub atual (CISC → Formulários → VidaRegistrationsPanel) continua existindo e mostra **tudo**: cadastros do parceiro + cadastros diretos. Pode filtrar por origem (direto / parceiro X).

---

## Fluxo Completo

```text
1. Seu time cria um "Parceiro" no Admin
   → Sistema gera login (email + senha provisória)
   → Parceiro recebe credenciais por e-mail (futuro)

2. Parceiro loga em /partner/login
   → Acessa o Portal do Parceiro

3. Parceiro cadastra as empresas clientes dele
   → Nome, CNPJ, contato, serviços contratados

4. Para cada empresa cliente, parceiro gera um link de cadastro
   → Link único tipo: gleebem-hubgerencial.lovable.app/f/XXXXXXXX
   → Parceiro envia o link para o RH da empresa cliente

5. RH da empresa cliente preenche o formulário de cadastro das vidas
   → Cadastros entram como "Pendente"
   → Aparece no hub do seu time para aprovação

6. Seu time aprova/nega
   → Status atualiza no portal do parceiro também
```

---

## Detalhes Técnicos

### Autenticação de Parceiros
- Usar o sistema de autenticação existente (Supabase Auth)
- Diferenciar parceiros por uma nova role `partner` na tabela `user_roles`
- A tabela `partner_users` armazena perfil estendido do parceiro (empresa, etc.)
- RLS: Parceiros só veem dados das suas próprias empresas e formulários

### Políticas de Segurança (RLS)
- `partner_companies`: parceiro só acessa suas próprias empresas (`partner_user_id = auth.uid()`)
- `partner_forms`: parceiro só acessa seus próprios formulários
- `vida_registrations`: parceiro vê apenas registros com `partner_user_id = auth.uid()`
- Admins e colaboradores veem tudo

### Mudanças na Edge Function `public-vida-registration`
- Ao receber um formulário com `partner_form_id`, busca o parceiro e salva `partner_user_id` no registro

---

## Arquivos a Criar/Modificar

**Novos:**
- `src/pages/PartnerLogin.tsx` — Tela de login dos parceiros
- `src/pages/PartnerDashboard.tsx` — Portal principal do parceiro
- `src/components/partner/PartnerCompanies.tsx` — Lista de empresas do parceiro
- `src/components/partner/PartnerForms.tsx` — Links de cadastro gerados
- `src/components/partner/PartnerRegistrations.tsx` — Histórico de cadastros
- `src/components/admin/PartnersManager.tsx` — Gerenciamento de parceiros no admin

**Modificados:**
- `src/App.tsx` — Novas rotas `/partner/login` e `/partner/dashboard`
- `src/pages/Admin.tsx` — Nova aba "Parceiros"
- `supabase/functions/public-vida-registration/index.ts` — Suporte a `partner_form_id`

**Banco de dados (migrações):**
- Criar tabela `partner_users`
- Criar tabela `partner_companies`
- Criar tabela `partner_forms`
- Adicionar coluna `partner_user_id` em `vida_registrations`
- Adicionar role `partner` no enum `app_role`
- Criar políticas RLS para todas as novas tabelas

---

## O Que NÃO Muda

- O fluxo atual de cadastro direto pelo seu time continua igual
- O wizard de cadastro público (`/f/SLUG`) continua o mesmo
- O painel de aprovações no CISC continua igual (só ganha filtro por parceiro)
- O hub gerencial não fica mais sujo — o portal do parceiro é totalmente separado
