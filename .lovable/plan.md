

## Plan: Add Marketing Module

### Files to Create

**1. `src/pages/Marketing.tsx`**
- Follow CIC.tsx pattern: auth check, DashboardSidebar, Header, hero section with Megaphone icon and gradient, two tabs (Nutricao de Funil / Campanhas)
- Campanhas tab: placeholder "Em breve"
- Nutricao tab: renders `<NutricaoFunil />`

**2. `src/components/marketing/NutricaoFunil.tsx`**
Core component with:
- Local state array of `Deal` objects (no Supabase)
- "Atualizar sugestoes" button → GET to n8n webhook, populates state
- Tabs per funnel stage: NEW, PREPAYMENT_INVOICE, EXECUTING, FINAL_INVOICE, CONTRATO
- Badge counters on each stage tab for pending deals
- Per-stage bulk actions: "Aprovar todos" with confirmation Dialog, "Editar mensagem padrao" Dialog
- Deal cards with: company name, track badge, days-in-stage badge, contact info with email/whatsapp icons, collapsible email section (Input + Textarea), collapsible WhatsApp section (Textarea), approve button (POST to n8n approval webhook, sets status 'sent'), reject button (Dialog with rewrite Textarea)
- Visual states: green border for sent, red for rejected, yellow/orange for pending
- Skeleton loading, toast errors via sonner

### Files to Modify

**3. `src/App.tsx`**
- Import Marketing page, add `<Route path="/marketing" element={<Marketing />} />`

**4. `src/components/DashboardSidebar.tsx`**
- Import `Megaphone` from lucide-react
- Add `{ title: "Marketing", icon: Megaphone, path: "/marketing" }` in `mainItems[]` between "Vendas (CIC)" and "Financeiro"

### Technical Details
- All UI from existing shadcn components (Card, Button, Badge, Tabs, Dialog, Input, Textarea, Skeleton, Collapsible, toast from sonner)
- Webhook URLs: GET `https://n8n.gleebem.com.br/webhook/nutricao-buscar-sugestoes`, POST `https://n8n.gleebem.com.br/webhook/nutricao-aprovacao`
- POST payload matches the spec in the user's request
- `cn()` for conditional classes, lucide-react icons only

