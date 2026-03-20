

## Plan: Build Empresas B2B Dashboard at `/admin/assinaturas/empresas`

### Files

**1. Create `src/components/admin/assinaturas/EmpresasB2BDashboard.tsx`**

Full management component following the same pattern as `AssinantesDashboard.tsx`:

**Mock data**: ~10 companies with fields: id, nomeFantasia, razaoSocial, cnpj, endereco, responsavel (nome+email+telefone), plano, status, vidasContratadas, vidasAtivas, mrr, precoVida, criadoEm, colaboradores[], pagamentos[], timeline[].

**Top bar**:
- Search input: "Buscar por nome, CNPJ ou responsável"
- Status filter Select (Todas/Ativas/Pendentes/Suspensas/Canceladas)
- "Exportar CSV" Button (outline)
- Badge "X empresas"

**Table**:
- Columns: Nome Fantasia, CNPJ (masked), Plano, Vidas (ativas/contratadas e.g. "15/20"), MRR, Status (colored Badge), Responsável, Ações
- Ações: DropdownMenu — "Ver detalhes" (opens drawer), "Desativar", "Reativar"
- Sortable headers, pagination 10/page

**Sheet (right drawer)** — 5 sections with Separators:
- **Dados**: Nome Fantasia, Razão Social, CNPJ (full), Endereço, Responsável (nome, email, tel). "Editar" button (toast).
- **Assinatura**: Plano, Contratadas, Ativas, Disponíveis (contratadas-ativas), MRR, Status. Buttons: "Ajustar vidas" (opens AjustarVidasDialog), "Trocar plano" (opens dialog), "Desativar" (opens alert).
- **Colaboradores**: Mini table (Nome, CPF parcial, Status, Data cadastro, Desativar button). Search + status filter + badge "X de Y".
- **Pagamentos**: Mini table last 10 (Data, Valor, Método, Status badge).
- **Timeline**: Vertical reverse-chronological audit log (same pattern as AssinantesDashboard).

**AlertDialog "Desativar Empresa"**:
- Warning: "[Nome] e X colaboradores perdem acesso."
- Motivo Select: Inadimplência / Solicitação / Fraude / Outro
- Destructive confirm button

**Dialog "Trocar Plano"**:
- Select new plan + Radio "Imediatamente" / "Próximo ciclo"
- Warning if downgrade

**AjustarVidasDialog**: Reuse existing `src/components/empresa/AjustarVidasDialog.tsx` — it already has the exact pro-rata / reduction / blocked logic with min 5.

**2. Edit `src/pages/AdminAssinaturas.tsx`**

- Import `EmpresasB2BDashboard`
- Add condition: `activeSection.key === 'empresas'` renders `<EmpresasB2BDashboard />`

### Technical details
- Reuses AjustarVidasDialog (already built with pro-rata, next-cycle, and blocked-reduction logic)
- Same UI components as AssinantesDashboard: Sheet, AlertDialog, Dialog, DropdownMenu, Table, Badge, etc.
- CNPJ masked in table (##.###.###/####-##→ show partial), full in drawer
- CSV export via Blob download, respects filters
- All actions mock with toast feedback

