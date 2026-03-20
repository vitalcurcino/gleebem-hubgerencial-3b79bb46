

## Plan: Add "Planos" card to hub + Create Planos management page with database table

### Step 1 — Database migration

Create table `subscription_plans` with columns: id (uuid PK), name (text), code (text unique), description (text), price_holder (numeric), price_dependent (numeric), max_dependents (integer), max_consultations (integer nullable, null = unlimited), benefits (jsonb), is_active (boolean default true), is_featured (boolean default false), display_order (integer), highlight_color (text nullable), created_at (timestamptz default now()), updated_at (timestamptz default now()).

Add `set_updated_at` trigger. Enable RLS: SELECT open to all (anon + authenticated), INSERT/UPDATE/DELETE restricted to admin role via `has_role(auth.uid(), 'admin')`.

Seed 3 plans: Básico (basic, R$29.90/R$19.90, 3 deps, 2 consults, order 1), Intermediário (intermediate, R$49.90/R$29.90, 5 deps, 4 consults, is_featured, order 2), Premium (premium, R$79.90/R$49.90, 5 deps, null consults, order 3) with appropriate benefits arrays.

### Step 2 — Edit `src/pages/AdminAssinaturas.tsx`

- Import `Crown` from lucide-react
- Add `planos` as first item in `sections` array with purple icon styling
- Import and render `PlanosDashboard` for `activeSection.key === 'planos'`

### Step 3 — Create `src/components/admin/assinaturas/PlanosDashboard.tsx`

Full component that fetches from `subscription_plans` table via Supabase client.

**Top bar**: "Criar novo plano" button + Badge "X planos cadastrados"

**Plan cards** (not table): Each card shows name + status badge, code (monospace), 2-column body (prices, limits, active subscriber count on left; benefits checklist on right), footer with description + Edit/Activate-Deactivate buttons. Active plans first, inactive with reduced opacity.

**Create/Edit Dialog** (large): 5 sections:
- Informações Básicas: name, code (readonly if editing), description textarea, active switch
- Preços: price_holder and price_dependent with R$ prefix
- Limites: max_dependents, max_consultations with "Consultas ilimitadas" toggle
- Benefícios: Standard checkboxes (7 items) + "Adicionar benefício personalizado" with inline input
- Destaque: is_featured toggle (enforces single featured), highlight_color select, display_order

Footer: Save, Cancel, and "Excluir plano" link (red, only when editing).

**Deactivate AlertDialog**: Shows subscriber count warning, explains consequences (removed from landing, current subscribers unaffected).

**Delete AlertDialog**: If 0 subscribers → confirm delete. If >0 → block delete, offer deactivate instead.

All CRUD operations via Supabase client with proper error handling and toast feedback. Subscriber count will use a mock count for now (no subscribers table yet linked).

### Technical details
- Uses existing `has_role` security definer function for RLS
- Benefits stored as jsonb array of strings
- `is_featured` uniqueness enforced in application code (unset others before setting new)
- Code field validated: lowercase, no spaces, alphanumeric + hyphens
- Prices displayed with `toFixed(2)` and `toLocaleString('pt-BR')`

