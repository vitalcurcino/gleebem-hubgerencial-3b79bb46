

## Plan: Consolidate subscription cards into `/admin/assinaturas` sub-module

### Summary
Replace the 5 separate subscription-related cards (Vendas, Assinantes, Empresas B2B, Cupons, Inadimplência) in the `/admin` grid with a single "Assinaturas" card. That card navigates to `/admin/assinaturas`, a new page with its own internal tab/sidebar navigation and sub-routes.

### Route structure

```text
/admin                        → card grid (5 cards: Usuários, Empresas, Serviços, Vídeos, Assinaturas)
/admin/assinaturas            → dashboard de vendas (default)
/admin/assinaturas/assinantes → gestão PF
/admin/assinaturas/empresas   → empresas B2B self-service
/admin/assinaturas/cupons     → CRUD cupons
/admin/assinaturas/inadimplencia → gestão pendentes
/admin/assinaturas/config     → regras e relatórios
```

### Files to create/edit

**1. `src/pages/Admin.tsx`** — edit
- Remove 5 cards (vendas, assinantes, empresas-b2b, cupons, inadimplencia) from the `sections` array.
- Add 1 new card: `{ key: 'assinaturas', title: 'Assinaturas', description: 'Gestão de vendas, assinantes, cupons e inadimplência.', icon: CreditCard, ... }`.
- Change the `onClick` for this card to `navigate('/admin/assinaturas')` instead of `setActiveSection`.
- Remove the `default` case content for those 5 keys in `renderSectionContent` (they move to the new page).

**2. `src/pages/AdminAssinaturas.tsx`** — create
- New page component with the same admin auth guard pattern (check `user_roles` for admin).
- Uses `Header` at top (same as Admin).
- Has an internal horizontal tab bar or sidebar with 6 tabs: Dashboard (vendas), Assinantes, Empresas, Cupons, Inadimplência, Configurações.
- Uses nested `<Routes>` or state-based rendering for sub-sections.
- Each sub-section initially renders a placeholder "Em construção" card (same pattern as current Admin).
- Breadcrumb: `Gleebem > Hub Gerencial > Painel Administrativo > Assinaturas`.

**3. `src/App.tsx`** — edit
- Add route: `<Route path="/admin/assinaturas/*" element={<AdminAssinaturas />} />` before the catch-all.

### Design decisions
- The sub-module uses `Tabs` (horizontal) for internal navigation since it has 6 sections — keeps it compact and consistent.
- Admin auth check is duplicated in the new page (security requirement — each page must independently verify admin role).
- All sub-sections start as placeholders; content will be built incrementally.

