

## Plano: Criar Portal de Assinatura `/assinatura`

### Resumo
Página autenticada com layout idêntico ao CIC (sidebar + topbar + banner + tabs), contendo a tab Dashboard com cards de status, alertas condicionais, grid de vidas, último pagamento e ações rápidas. Tabs Plano, Dependentes e Pagamentos ficam como placeholders para próxima iteração.

### Arquivos a criar

**1. `src/pages/Assinatura.tsx`** — Página principal, layout copiado do CIC:
- `DashboardSidebar` + `Header`
- Banner gradiente `from-[#DBEAFE] to-[#EFF6FF]`, ícone `CreditCard`, título "Assinaturas", sub "Gerencie seu plano e dependentes"
- 4 tabs: Dashboard (default) | Plano | Dependentes | Pagamentos
- Auth check igual ao CIC (redireciona para `/auth`)

**2. `src/components/assinatura/AssinaturaDashboard.tsx`** — Conteúdo da tab Dashboard:
- **Card Status**: border-left colorida por status (Ativa=#22C55E, Pendente=#F59E0B, Suspensa=#EF4444). Mostra plano, próxima cobrança, valor/mês
- **Alerta condicional**: bg amber para Pendente, bg red para Suspensa, com mensagem e botão/link
- **Grid de Vidas**: card do Titular + cards de dependentes (nome, parentesco, badge status, botão X remover) + card dashed "+Adicionar" que muda para tab Dependentes. Contador "X de Y dependentes"
- **Último Pagamento**: data, valor, badge status. Link "Ver todos" → tab Pagamentos
- **Ações Rápidas**: botões "Trocar plano", "Atualizar pagamento", "Cancelar" (text-red)
- Dados mockados/estáticos por enquanto (sem tabela no banco ainda)

**3. `src/components/assinatura/AssinaturaPlano.tsx`** — Placeholder tab Plano (card com texto "Em breve")

**4. `src/components/assinatura/AssinaturaDependentes.tsx`** — Placeholder tab Dependentes

**5. `src/components/assinatura/AssinaturaPagamentos.tsx`** — Placeholder tab Pagamentos

### Arquivos a modificar

**6. `src/components/DashboardSidebar.tsx`** — Adicionar item "Assinaturas" com ícone `CreditCard` e path `/assinatura` no array `mainItems` (abaixo de Relatórios, acima de systemItems)

**7. `src/App.tsx`** — Adicionar rota `<Route path="/assinatura" element={<Assinatura />} />`

### Detalhes
- Sem tabelas no banco nesta etapa — dados mockados para demonstração visual
- Componentes UI reutilizados: Card, Badge, Tabs, Button, Alert
- Status mockado como "Ativa" por default, com dados placeholder

