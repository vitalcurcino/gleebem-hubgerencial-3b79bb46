

## Plan: Replace hardcoded plans with dynamic data from `subscription_plans` table

### Summary
Create a shared hook `useSubscriptionPlans` that fetches active plans from the database, then update 5 areas to consume it instead of the static `CHECKOUT_PLANS` / `checkoutPlans.ts` constants. Keep `checkoutPlans.ts` as fallback data.

### Step 1 — Create shared hook `src/hooks/useSubscriptionPlans.ts`

Custom hook that:
- Queries `subscription_plans` table: `select('*').eq('is_active', true).order('display_order')`
- Returns `{ plans, loading, error }` where plans are mapped to a `SubscriptionPlan` interface matching the DB row shape
- Exports a helper `mapToCheckoutPlan(dbPlan)` that converts a DB row into the existing `CheckoutPlan` shape for backward compatibility (maps `price_holder` → `price`, `price_dependent` → `depPrice`, `benefits` → `features`, `is_featured` → `highlight`, `code` → `key`, formats `priceLabel`/`depPriceLabel`)
- Also exports `fetchAllPlans(includeInactive?: boolean)` variant for the portal (to show current plan even if inactive)
- On error, falls back to `CHECKOUT_PLANS` from `checkoutPlans.ts`

### Step 2 — Update `PlanoCards.tsx` (Landing page)

- Use `useSubscriptionPlans()` hook
- Replace static `plans` array with dynamic data
- Add skeleton loading state (3 skeleton cards)
- Empty state: "Planos em breve" message
- Add comparison table below cards: dynamic columns from plans, rows from union of all benefits + "Consultas/mês" + "Máx. dependentes"

### Step 3 — Update `CheckoutB2C.tsx`

- Use `useSubscriptionPlans()` to get plans
- Replace `getPlan(planKey)` with finding the plan by `code` from fetched data
- If `?plano={code}` matches an active plan, pre-select it; otherwise no pre-selection
- Pass the dynamic plan object (mapped to `CheckoutPlan` shape) to `CheckoutOrderSummary` and `CheckoutStep2Buyer`
- Show loading skeleton while fetching

### Step 4 — Update `CheckoutB2B.tsx`

- Same pattern: use hook, find plan by code from URL param
- Pass dynamic plan to `CheckoutB2BOrderSummary`
- Calculate total using `price_holder × lives`

### Step 5 — Update `AssinaturaPlano.tsx` (Portal B2C plan change)

- Use `fetchAllPlans(true)` to get all plans (including inactive for current plan display)
- Replace `CHECKOUT_PLANS` / `PLAN_ORDER` with dynamic data
- Current plan: show even if inactive, with "Seu plano" badge
- Other plans: only active ones shown as options
- `display_order` determines upgrade/downgrade logic

### Step 6 — Update `EmpresaDashboard.tsx` (Portal B2B)

- Minimal change: replace `MOCK.plano` and `MOCK.precoVida` references to be ready for dynamic plan data
- For now, keep mock but structure it to accept plan from props/hook when subscription data is available

### Files changed
1. **Create** `src/hooks/useSubscriptionPlans.ts` — shared hook + mapper
2. **Edit** `src/components/assinaturas/PlanoCards.tsx` — dynamic cards + comparison table + skeletons
3. **Edit** `src/pages/CheckoutB2C.tsx` — fetch plans, resolve by code
4. **Edit** `src/pages/CheckoutB2B.tsx` — fetch plans, resolve by code
5. **Edit** `src/components/assinatura/AssinaturaPlano.tsx` — dynamic plans for portal
6. **Edit** `src/components/checkout/CheckoutOrderSummary.tsx` — format prices dynamically (use `price` instead of `priceLabel` for real values)
7. **Edit** `src/components/checkout/CheckoutB2BOrderSummary.tsx` — same price formatting fix

### Technical details
- `CheckoutPlan` interface kept for compatibility; `mapToCheckoutPlan` bridges DB→UI
- Price formatting: `R$ ${price.toFixed(2).replace('.', ',')}`
- Benefits from DB are `Json` (jsonb); cast to `string[]`
- `max_consultations === null` means unlimited → rendered as "Ilimitadas"
- Fallback to static `CHECKOUT_PLANS` on query error ensures graceful degradation
- No database changes needed — table and RLS already exist with public SELECT

