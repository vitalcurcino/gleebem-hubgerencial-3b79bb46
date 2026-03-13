

## Plano: Refazer Step 3 (Pagamento) + Criar Tela de Sucesso

### Resumo
Reescrever `CheckoutStep3Payment` com seletor Cartão/PIX, campos de titular do cartão com checkbox "Mesmo do beneficiário", e endereço de cobrança. Criar página de sucesso em `/checkout/b2c/sucesso`. Atualizar `CheckoutB2C` para passar `userData` ao Step 3 e gerenciar navegação ao sucesso.

### Arquivos a modificar

**1. `src/components/checkout/CheckoutStep3Payment.tsx`** — Reescrever completamente:
- Tabs/radios: "Cartão de Crédito" (default) | "PIX"
- **Cartão**: número (máscara, detecção bandeira Visa/Master/Elo/Amex via prefixo), validade + CVV lado a lado
- Seção "Dados do Titular do Cartão": checkbox "Mesmo do beneficiário" (auto-preenche com dados do step 2 via props). Campos: nome, nacionalidade + CPF (lado a lado), data nasc, sexo (select M/F), email, DDI (+55 fixo) + telefone (lado a lado)
- **PIX**: esconde campos de cartão/titular, mostra texto informativo sobre QR Code
- Seção endereço de cobrança: CEP (auto-preenche via ViaCEP), endereço, número, complemento, cidade, estado
- Botão "Confirmar compra" → chama `onComplete` com método selecionado
- Props: recebe `userData` (BuyerData do step 2) para o checkbox auto-preencher

**2. `src/pages/CheckoutB2CSuccess.tsx`** — Nova página:
- Layout centralizado, fundo `#F8FAFC`
- Ícone check animado verde (`#22C55E`)
- Título "Bem-vindo(a) à Gleebem!" + subtítulo "Sua assinatura foi ativada."
- Card de credenciais (border `#3B82F6`, bg `#EFF6FF`): CPF com botão copiar, Matrícula (6 primeiros dígitos CPF) com botão copiar, link app.gleebem.com.br
- Se há dependentes: card extra listando nome + matrícula de cada
- Texto "Enviamos para seu email e WhatsApp."
- Botão "Acessar minha assinatura" → `/assinatura`, botão outline "Abrir o app" → link externo
- Se PIX: mostra QR Code placeholder + timer, depois transiciona para sucesso

**3. `src/pages/CheckoutB2C.tsx`** — Atualizar:
- Guardar `buyerData` (retorno do step 2 `onComplete`) no estado
- Passar `userData`/`buyerData` para `CheckoutStep3Payment`
- Step 3 `onComplete` → navega para `/checkout/b2c/sucesso` com state (cpf, dependents, paymentMethod)

**4. `src/App.tsx`** — Adicionar rota:
```
<Route path="/checkout/b2c/sucesso" element={<CheckoutB2CSuccess />} />
```

### Detalhes
- Matrícula = `onlyDigits(cpf).slice(0, 6)`
- Botão copiar usa `navigator.clipboard.writeText`
- Detecção de bandeira: Visa (4), Master (5/2), Elo (636/504/509), Amex (34/37) — mostra ícone/texto ao lado do input
- Checkbox "Mesmo do beneficiário" copia: nome, cpf, birthDate, sex, email, phone do `buyerData`
- PIX: sem campos de cartão, apenas endereço + confirmação

