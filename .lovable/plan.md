

## Plan: Build Cupons + Inadimplência Pages

### Files

**1. Create `src/components/admin/assinaturas/CuponsDashboard.tsx`**

Follows same pattern as other dashboards (imports, mock data, state management).

- **Mock data**: ~8 coupons with fields: id, codigo, tipo ('%'|'R$'), valor, planos[], duracao (primeiro_mes|recorrente|permanente), duracaoMeses, limiteUsos, usosAtuais, validadeInicio, validadeFim, ativo.
- **Top bar**: "Cupons de Desconto" implicit from parent. "Criar cupom" button (#3B82F6) top-right.
- **Table**: Código, Desconto (valor+tipo), Planos (badges), Validade (range), Usos (X/Y or X/ilimitado), Status (Ativo/Inativo badge), Ações DropdownMenu (Editar, Ativar/Desativar, Excluir with AlertDialog confirm).
- **Dialog "Criar/Editar"**: Form with: Código (auto uppercase via onChange toUpperCase), Tipo (RadioGroup % vs R$), Valor (number input, validated <=100 if %), Planos (checkboxes for Básico/Intermediário/Premium + "Todos" toggle), Duração (RadioGroup: Primeiro mês / Recorrente X meses with number input / Permanente), Limite usos (number, 0=ilimitado), Validade (two date inputs start/end), Status (Switch). Save validates uniqueness of código against existing mock data.

**2. Create `src/components/admin/assinaturas/InadimplenciaDashboard.tsx`**

- **Mock data**: ~12 debtors mixing PF and PJ with fields: id, nome, tipo (PF/PJ), plano, valor, diasAtraso, ultimaTentativa, proximaAcao (computed from diasAtraso rules), status (Pendente/Suspenso/Cancelado).
- **KPIs**: 3 cards — Pendentes (amber), Suspensos (red), Recuperados (green). Each shows count + R$ value.
- **Filters**: Tipo (PF/PJ), Situação (Pendente/Suspenso/Cancelado), Dias atraso (1-3/4-7/8-10/11-30/30+).
- **Table with checkboxes**: Checkbox column + Nome, Tipo badge, Plano, Valor, Dias atraso, Última tentativa, Próxima ação (auto-computed badge: D+0-3 Retentativa, D+3 Notificar, D+7 Alerta, D+10 Suspender, D+30 Cancelar), Status, Ações DropdownMenu (Tentar cobrança, Suspender, Reativar, Cancelar, Enviar notificação, Ver detalhes → toast).
- **Bulk action bar**: Appears when checkboxes selected. Shows "X selecionados" + buttons: "Suspender selecionados", "Notificar", "Exportar". All trigger toast feedback.
- Pagination + sorting same pattern.

**3. Edit `src/pages/AdminAssinaturas.tsx`**

- Import both new components
- Add two conditions in the render branch:
  - `activeSection.key === 'cupons'` → `<CuponsDashboard />`
  - `activeSection.key === 'inadimplencia'` → `<InadimplenciaDashboard />`

