

## Plan: Add 6 New Subscription Management Tabs to /admin

### Summary
Add 6 new tabs (Vendas, Assinantes, Empresas B2B, Cupons, Inadimplência, Config) after the existing 4 tabs in the Admin page. Each tab gets a placeholder "Em construção" card. No changes to existing tabs or auth logic.

### Changes

**Single file edit: `src/pages/Admin.tsx`**

1. **Import new icons** (line 12): Add `ShoppingCart`, `CreditCard`, `Building`, `Ticket`, `AlertTriangle`, `Settings` from `lucide-react`, plus `Construction` for the placeholder icon.

2. **Add 6 TabsTrigger entries** (after line 127, inside the existing TabsList):
   - `vendas` → ShoppingCart + "Vendas"
   - `assinantes` → CreditCard + "Assinantes"
   - `empresas-b2b` → Building + "Empresas B2B"
   - `cupons` → Ticket + "Cupons"
   - `inadimplencia` → AlertTriangle + "Inadimplência"
   - `config-assinaturas` → Settings + "Config"

3. **Add 6 TabsContent entries** (after the existing `videos` TabsContent, before the closing `</Tabs>`): Each renders a Card with a Construction icon, title, and "Em construção" description — same visual pattern as the existing tabs.

### What is NOT touched
- Tabs: Usuários, Empresas, Serviços, Vídeos — zero changes.
- Auth/RLS logic — unchanged.
- No new files, no backend changes.

