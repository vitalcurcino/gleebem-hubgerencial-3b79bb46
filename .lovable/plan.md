

## Plan: Build Vendas Dashboard at `/admin/assinaturas/vendas`

### Files

**1. Create `src/components/admin/assinaturas/VendasDashboard.tsx`**

Full dashboard component with all 6 sections:

- **Filter**: `Select` top-right with options (7 dias, 30 dias, Este mês, Mês passado, 3 meses, Personalizado). State drives which mock dataset is shown.
- **KPIs**: 4-col grid of Cards — MRR (DollarSign), Assinantes Ativos (Users), Churn Rate (TrendingDown), ARPU (Receipt). Each shows value + variation badge (`text-emerald-600` positive, `text-red-600` negative).
- **Revenue LineChart**: Card wrapping Recharts LineChart, ~300px, 12-month mock data, `stroke="#3B82F6"`.
- **2-col grid**: BarChart "Novos vs Cancelamentos" (blue `#3B82F6` vs red `#EF4444`) + PieChart "Por Plano" (Basico/Intermediario/Premium, 3 colors).
- **Table "Ultimas Vendas"**: 10 mock rows (Data, Nome, Plano, Tipo badge PF/PJ, Valor, Status badge). Footer link "Ver todos →" navigates to `/admin/assinaturas/assinantes`.
- **Alert cards**: 2 compact cards — "X pendentes" (amber bg) and "X suspensos" (red bg), both navigate to `/admin/assinaturas/inadimplencia`.

Mock data: multiple datasets keyed by filter period. Filter change swaps values across all sections.

**2. Edit `src/pages/AdminAssinaturas.tsx`**

- Import `VendasDashboard`.
- In the sub-page branch, when `activeSection.key === 'vendas'`: render `<VendasDashboard />` instead of the placeholder.
- Update title to show "Vendas e Adesões" for this section.

