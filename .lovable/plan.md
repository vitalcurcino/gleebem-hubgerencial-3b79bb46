

## Plano: Criar tabs Dependentes e Plano em `/assinatura`

### Resumo
Reescrever os dois componentes placeholder (`AssinaturaDependentes` e `AssinaturaPlano`) com funcionalidade completa usando dados mockados e os planos de `checkoutPlans.ts`.

### Arquivos a modificar

**1. `src/components/assinatura/AssinaturaDependentes.tsx`** — Reescrever:
- Card com título "Meus Dependentes" + badge "X de Y" + botão "Adicionar" (disabled se limite)
- Tabela/lista: Nome, CPF mascarado (XXX.XXX.\*\*\*-XX), Nascimento, Badge Ativo, botão Remover
- Empty state: ícone Users + "Nenhum dependente" + botão CTA
- Mensagem de limite atingido com link para tab Plano (upgrade)
- Dialog "Adicionar Dependente": Nome, CPF (máscara+validação), Nascimento (máscara), Sexo (M/F select), Parentesco (select). Mostra "+R$ XX,90/mês". Botões Confirmar/Cancelar
- AlertDialog "Remover": "[Nome] perderá acesso imediatamente." Botões Remover (destructive) / Manter
- Estado local com array de dependentes mockados, usando `CHECKOUT_PLANS` para limites e `depPrice`
- Props: recebe `onChangeTab` para link de upgrade → tab plano
- Usa validações de `src/lib/validations.ts` (CPF, date)

**2. `src/components/assinatura/AssinaturaPlano.tsx`** — Reescrever:
- "Seu Plano Atual": card destaque (border #3B82F6, bg #EFF6FF) com nome, preço, badge "Seu plano", lista de benefícios (checks)
- Separador
- "Outros planos": 2 cards dos planos restantes (de `CHECKOUT_PLANS`)
- Ao selecionar outro plano, mostra info contextual:
  - Upgrade: Alert azul "Mudança imediata. Pro-rata cobrado."
  - Downgrade: Alert amber "Aplicado no próximo ciclo."
  - Downgrade + deps excedentes: Alert red "Remova X deps antes." (botão bloqueado)
- Botão "Confirmar Troca" (#3B82F6, disabled se nenhum selecionado ou bloqueado)
- Estado local: `currentPlanKey` (mock "intermediate"), `selectedPlanKey`, contagem de deps mockada
- Props: recebe `onChangeTab` para link de remoção de deps → tab dependentes

**3. `src/pages/Assinatura.tsx`** — Atualizar para passar `onChangeTab={setActiveTab}` para `AssinaturaPlano` e `AssinaturaDependentes`.

### Detalhes
- CPF mascarado na lista: `cpf.slice(0,7) + "***-" + cpf.slice(-2)` usando os dígitos formatados
- Dados 100% mockados (sem banco), consistentes com o mock do Dashboard
- Reutiliza `CHECKOUT_PLANS` de `checkoutPlans.ts` para nomes, preços, features e limites
- Usa Dialog (shadcn) para adicionar, AlertDialog para remover

