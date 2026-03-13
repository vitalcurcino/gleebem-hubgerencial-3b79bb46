

## Plano: Criar Checkout B2C `/checkout/b2c` com Stepper de 3 Etapas

### Resumo
Página fullscreen (sem sidebar do hub) com stepper horizontal de 3 etapas (Login/Cadastro → Comprador/Dependentes → Pagamento), layout de duas colunas (form 60% + sidebar "Seu pedido" 40%), barra de progresso no topo, e sidebar sticky com resumo do pedido.

### Arquivos a criar

**1. `src/lib/checkoutPlans.ts`** — Dados compartilhados dos planos (nome, preço, features, limite de dependentes). Extraído do `PlanoCards.tsx` para reuso no checkout.

**2. `src/pages/CheckoutB2C.tsx`** — Página principal do checkout. Layout fullscreen, fundo branco. Gerencia:
- Leitura do query param `plano` (basic/intermediate/premium)
- Estado do stepper (1-3) e dados entre steps
- Barra de progresso colorida no topo (gradiente azul, avança por step)
- Layout duas colunas: `<main>` (60%) + `<aside>` sidebar (40%)
- Mobile: sidebar vira card colapsável

**3. `src/components/checkout/CheckoutStepper.tsx`** — Stepper horizontal no topo com logo Gleebem. 3 etapas com estados: ativa (#3B82F6 bold), concluída (#22C55E + check), futura (#E2E8F0).

**4. `src/components/checkout/CheckoutOrderSummary.tsx`** — Sidebar "Seu pedido" sticky. Mostra: logo mini + "Telemedicina", plano selecionado, quantidade de pessoas, lista de dependentes com preço individual, total bold, detalhes do pacote (checks dos benefícios). Atualiza dinamicamente conforme dependentes são adicionados no step 2.

**5. `src/components/checkout/CheckoutStep1Auth.tsx`** — Step 1: Login ou Cadastro.
- Toggle entre CADASTRO (default) e LOGIN
- Cadastro: nome, CPF (máscara + validação via `isValidCPF`), data nasc (máscara `formatDate`), telefone (máscara `formatPhone`), email, senha (toggle show/hide), confirmar senha. Botão "Criar conta e continuar" → `supabase.auth.signUp` + salva dados em estado
- Login: email/CPF + senha. Botão "Entrar e continuar" → `supabase.auth.signInWithPassword`
- Ao sucesso: avança para step 2, carrega dados do perfil se login

**6. `src/components/checkout/CheckoutStep2Buyer.tsx`** — Step 2: Dados do Comprador + Dependentes.
- Formulário pré-preenchido (dados do step 1 ou perfil). CPF readonly (fundo cinza).
- Campo Sexo (select Masculino/Feminino) obrigatório, pode não ter sido coletado
- Seção Dependentes: botão "Adicionar dependente", form inline (nome, CPF, nasc, sexo, parentesco), lista com remoção. Limite por plano (3/5/5). Validação CPF duplicado
- Checkbox termos de uso
- Sidebar atualizada com cada dependente e valor

**7. `src/components/checkout/CheckoutStep3Payment.tsx`** — Step 3: Pagamento (placeholder por agora, será integrado com Stripe depois). Campos de cartão, endereço de cobrança, botão "Confirmar compra".

### Rota

Em `src/App.tsx`, adicionar:
```
<Route path="/checkout/b2c" element={<CheckoutB2C />} />
```

### Detalhes técnicos

- Reutiliza validações existentes de `src/lib/validations.ts` (CPF, phone, date, email)
- Reutiliza `fetchCep` de `src/lib/cep.ts` no step 3 (endereço)
- Auth via `supabase.auth.signUp` e `signInWithPassword`
- Dados do plano via shared `checkoutPlans.ts` (mesma fonte que `PlanoCards`)
- Inputs com `border-[#E2E8F0] rounded-lg focus:ring-[#3B82F6]`
- Responsivo: mobile empilha colunas, sidebar vira collapsible

### Fora do escopo
- Integração real com Stripe (step 3 será placeholder)
- Tabelas de assinaturas no banco (próxima etapa)
- Não altera sidebar do hub

