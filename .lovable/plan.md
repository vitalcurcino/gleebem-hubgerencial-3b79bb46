

## Plan: Reorganize Admin + Assinaturas Sub-module as Card Grid Hub

### Summary
The `/admin` already has the correct 5 cards. The `/admin/assinaturas` page currently uses a horizontal tab bar — it needs to be converted to a card-grid hub matching the `/admin` visual pattern, with 6 cards (Vendas, Assinantes, Empresas B2B, Cupons, Inadimplência, Configurações). Each card navigates to a sub-route that shows a placeholder.

### Changes

**1. `src/pages/Admin.tsx`** — minor edit
- Update the Assinaturas card description to: `"Gerencie vendas, assinantes, cupons e inadimplência."`
- Change icon bg to blue: `bg-sky-100 dark:bg-sky-950`, `text-sky-600 dark:text-sky-400`

**2. `src/pages/AdminAssinaturas.tsx`** — rewrite
Replace the horizontal tab bar with a card-grid hub layout identical to `/admin`:

- **Hub view** (when on `/admin/assinaturas` exactly):
  - Breadcrumb: `Painel Administrativo > Assinaturas`
  - Title: "Gestão de Assinaturas"
  - Back link: "← Voltar ao painel" → `/admin`
  - 6 cards in 3-col grid, same styling as `/admin` cards:
    - Vendas (BarChart3, blue bg)
    - Assinantes (UserPlus, blue bg)
    - Empresas B2B (Building2, blue bg)
    - Cupons (Ticket, yellow bg)
    - Inadimplência (TrendingDown, red bg)
    - Configurações (Settings, gray bg)
  - Each card navigates to `/admin/assinaturas/{key}`

- **Sub-page view** (when on `/admin/assinaturas/vendas`, etc.):
  - Breadcrumb: `Painel Administrativo > Assinaturas > {Section}`
  - Back link: "← Voltar" → `/admin/assinaturas`
  - Placeholder "Em construção" card

### What stays unchanged
- `/admin` grid (already has the 5 correct cards)
- Header/navbar
- Auth guard logic
- App.tsx routing (`/admin/assinaturas/*` already registered)

