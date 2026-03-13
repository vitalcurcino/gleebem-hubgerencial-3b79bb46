

## Plano: Criar Portal Empresarial `/empresa`

### Resumo
Criar a página `/empresa` com layout hub (sidebar + topbar), banner, 3 tabs (Dashboard, Colaboradores, Pagamentos), modal de ajuste de vidas, e toda a lógica de cadastro individual/lote. Dados 100% mockados, reutilizando padrões do portal PF (`/assinatura`).

### Arquivos a criar

**1. `src/pages/Empresa.tsx`** — Página principal:
- Layout hub (DashboardSidebar + Header), igual `/assinatura`
- Banner: "Portal Empresarial — Gerencie colaboradores e assinatura"
- Tabs: Dashboard | Colaboradores | Pagamentos
- Auth check no mount
- Estado `activeTab` compartilhado via `onChangeTab`

**2. `src/components/empresa/EmpresaDashboard.tsx`** — Tab Dashboard:
- 4 KPI cards: Contratadas (mock 50), Ativas (mock 42), Disponíveis (8), Plano (Intermediário)
- Card próxima cobrança: data + valor (vidas × preço)
- 3 botões de ação: "Cadastrar colaborador" (→ tab colaboradores/individual), "Cadastro em lote" (→ tab colaboradores/lote), "Ajustar vidas" (abre modal)
- Mini tabela: últimos 5 colaboradores + "Ver todos" (→ tab colaboradores)

**3. `src/components/empresa/EmpresaColaboradores.tsx`** — Tab Colaboradores:
- Sub-tabs internas: Lista | Cadastro Individual | Cadastro em Lote
- **Lista**: busca por nome/CPF, filtro Todos/Ativos/Inativos, tabela (Nome, CPF parcial, Status badge, Data cadastro, Ação desativar/reativar), exportar CSV, paginação
- **Cadastro Individual**: badge "X vidas disponíveis de Y", form (Nome, CPF, Nascimento, Sexo M/F, Email opcional, Telefone), botão Cadastrar, bloqueio se sem vidas
- **Cadastro em Lote**: link "Baixar modelo CSV", drag-and-drop upload (apenas .csv), preview com linhas válidas (verde) e com erro (vermelho), botão "Cadastrar X colaboradores" + progress bar, resultado sucessos/falhas

**4. `src/components/empresa/EmpresaPagamentos.tsx`** — Tab Pagamentos:
- Reutiliza exatamente o mesmo padrão do `AssinaturaPagamentos` (sub-tabs Método + Histórico), com dados mockados B2B (valores maiores, descrições "Assinatura Empresarial")

**5. `src/components/empresa/AjustarVidasDialog.tsx`** — Modal ajustar vidas:
- Info atual: X contratadas (Y ativas)
- Input nova quantidade (min 5)
- Lógica condicional:
  - Aumento: info azul "Pro-rata R$ XX agora + R$ XXXX/mês"
  - Redução válida (nova >= ativas): info amber "Aplicado no próximo ciclo"
  - Redução bloqueada (nova < ativas): erro red "Desative Z colaboradores antes" + botão disabled
- Botão "Confirmar Ajuste" (#3B82F6)

### Arquivos a modificar

**6. `src/App.tsx`** — Adicionar rota `/empresa` → `Empresa`

**7. `src/components/Header.tsx`** — Adicionar `/empresa: "Portal Empresarial"` no `titleByPath`

### Detalhes técnicos
- CSV model download: gera blob com colunas `nome,sobrenome,cpf,data_nascimento,genero,email,telefone` + 1 linha exemplo
- CSV parse: split por linhas, validação CPF/data/gênero, linhas com erro não bloqueiam válidas
- Reativar só se ativas < contratadas
- Desativar: imediato (mock), reativar: condicional
- Exportar CSV: gera download com dados filtrados da tabela
- ~20 colaboradores mockados para a lista
- Preço por vida: usa `CHECKOUT_PLANS.intermediate.price` (ou valor B2B fixo mock)

