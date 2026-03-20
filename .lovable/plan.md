

## Plan: Build Assinantes Management Page

### Summary
Create `src/components/admin/assinaturas/AssinantesDashboard.tsx` — a full subscriber management interface with search, filters, table, detail drawer, and action modals. Integrate it into AdminAssinaturas.tsx.

### Files

**1. Create `src/components/admin/assinaturas/AssinantesDashboard.tsx`**

Large component (~600-700 lines) with mock data and all UI sections:

**Mock data**: Array of ~15 subscribers with fields: id, nome, cpf, email, telefone, nascimento, sexo, plano, status, mrr, vidas, dependentes[], pagamentos[], timeline[], criadoEm, atualizadoEm, cupom, proximaCobranca.

**Top bar**:
- Search input: "Buscar por nome, CPF ou email"
- Status filter Select (Todos/Ativos/Pendentes/Suspensos/Cancelados)
- Plano filter Select (Todos/Básico/Intermediário/Premium)
- "Exportar CSV" Button (outline) — generates CSV from filtered data, respects active filters, no clinical data
- Badge showing filtered count "X assinantes"

**Table**:
- Columns: Nome, CPF (masked: ###.###.XXX-XX), Email, Plano, Vidas (titular + deps count), Status (colored Badge), MRR (R$), Criado em, Ações
- Status badge colors: Ativo #22C55E, Pendente #F59E0B, Suspenso #EF4444, Cancelado #6B7280
- Ações: DropdownMenu with "Ver detalhes" (opens drawer), "Desativar", "Reativar", "Trocar plano"
- Sortable column headers (click to toggle asc/desc) on Nome, MRR, Criado em
- Pagination: 10 per page, prev/next buttons

**Sheet (right drawer)** — opens on "Ver detalhes":
- **Dados Pessoais**: Nome, CPF (full), Email, Telefone, Nascimento, Sexo, dates. "Editar" button (toast placeholder).
- **Assinatura**: Plano + price, Status badge, Próxima cobrança, Membro desde, Cupom. Buttons: "Trocar plano" (opens modal), "Cancelar" (red, toast), "Reativar" (toast).
- **Dependentes**: Mini table (Nome, CPF, Nascimento, Status, Remover button). "Adicionar dependente" button (toast).
- **Pagamentos**: Mini table last 10 (Data, Valor, Método, Status badge).
- **Timeline**: Vertical reverse-chronological list. Each entry: icon + text + date + actor. Events: criação, dep added, plano changed, pagamento ok/falha, suspenso, reativado, cancelado.

**AlertDialog "Desativar"**:
- Warning: "[Nome] e X dependentes perdem acesso imediatamente."
- Motivo Select: Inadimplência / Solicitação / Fraude / Outro
- Buttons: "Desativar" (destructive red) / "Cancelar"
- On confirm: toast success, update mock state

**Dialog "Trocar Plano"**:
- Select new plan (Básico/Intermediário/Premium)
- RadioGroup: "Imediatamente" / "Próximo ciclo"
- Alert warning if downgrade and deps exceed new plan limit
- On confirm: toast success

**2. Edit `src/pages/AdminAssinaturas.tsx`**

- Import `AssinantesDashboard`
- Add condition: `activeSection.key === 'assinantes'` renders `<AssinantesDashboard />` (same pattern as vendas)
- Title already handled by existing `activeSection.title` display

### Technical details
- Uses: Sheet, AlertDialog, Dialog, DropdownMenu, Select, Badge, Table, Button, Input from shadcn
- CPF masked in table (`***.XXX.XXX-XX` → show last 5), full in drawer
- CSV export uses `Blob` + `URL.createObjectURL` + anchor click pattern
- All actions are mock (toast feedback only, state updates in-memory)
- Pagination state: `page` + `perPage=10`, computed from filtered+sorted array

