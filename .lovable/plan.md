

## Plano: Checkout B2B — Steps 3-4 + Sucesso

### Contexto
Não existe nenhuma página B2B checkout ainda. Precisamos criar a página completa `/checkout/b2b` (com todos os steps) e a página de sucesso `/checkout/b2b/sucesso`. A referência será o fluxo B2C existente (`CheckoutB2C.tsx`, `CheckoutStep3Payment.tsx`, `CheckoutStepper.tsx`).

Porém o pedido do usuário foca nos **Steps 3 e 4 / Sucesso**. Como não existe a página B2B, criarei a página inteira com steps 1-2 como placeholders e os steps 3-4 completos + página de sucesso.

### Arquivos a criar

**1. `src/pages/CheckoutB2B.tsx`** — Página principal:
- Layout fullscreen igual ao B2C (stepper + duas colunas)
- Stepper B2B customizado: 4 steps (Empresa | Responsável | Pagamento | Confirmação)
- Query param `?plano=basic|intermediate|premium`
- Steps 1-2: placeholders simples (campos empresa + responsável mock, auto-avançam ou têm form mínimo)
- Step 3: renderiza `CheckoutB2BPayment`
- Sidebar: resumo do pedido B2B (X vidas × preço = total/mês)

**2. `src/components/checkout/CheckoutB2BStepper.tsx`** — Stepper com 4 etapas:
- Empresa → Responsável → Pagamento → Confirmação
- Reutiliza visual do `CheckoutStepper` existente mas com 4 steps

**3. `src/components/checkout/CheckoutB2BPayment.tsx`** — Step 3 Pagamento:
- Radio selector: "Cartão de Crédito" | "PIX" | "Boleto Bancário" (3 opções, B2B only tem boleto)
- **Cartão**: mesmos campos do B2C (número, validade, CVV, dados titular, checkbox "mesmo do responsável")
- **PIX**: card info "QR Code após confirmar. Acesso em até 30 min."
- **Boleto**: card info "Boleto enviado por e-mail. Acesso em até 3 dias úteis."
- Endereço de cobrança (CEP auto-fill, mesmos campos do B2C)
- Botão "Confirmar compra" → navega para sucesso

**4. `src/components/checkout/CheckoutB2BOrderSummary.tsx`** — Sidebar resumo B2B:
- Plano, X vidas × R$ XX = R$ XXXX/mês
- Features do plano
- Colapsável no mobile (igual B2C)

**5. `src/pages/CheckoutB2BSuccess.tsx`** — Página de sucesso:
- "Bem-vinda, [Nome Fantasia]!"
- "Acesse o Portal Empresarial para cadastrar colaboradores."
- Card credenciais: email do responsável + senha temporária mock
- Botão "Acessar Portal Empresarial" (#3B82F6) → navega para `/`
- Info: "Vidas não ativadas — cadastre colaboradores no portal"

### Arquivos a modificar

**6. `src/App.tsx`** — Adicionar rotas:
- `/checkout/b2b` → `CheckoutB2B`
- `/checkout/b2b/sucesso` → `CheckoutB2BSuccess`

### Detalhes técnicos
- Reutiliza `detectBrand`, `formatCardNumber`, `formatExpiry` do padrão B2C
- Reutiliza `CHECKOUT_PLANS` e `getPlan` de `checkoutPlans.ts`
- Steps 1-2 terão forms mínimos (nome fantasia, CNPJ, responsável) para o fluxo funcionar, com dados mockados pré-preenchidos
- Boleto é exclusivo B2B — não aparece no B2C
- Dados 100% mockados, sem banco

