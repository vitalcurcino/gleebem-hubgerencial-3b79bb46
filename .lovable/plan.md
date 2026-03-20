

## Plan: Redesign Admin Panel as Card Grid Hub

### Summary
Replace the current tab-strip navigation with a card-grid "hub" layout matching the reference screenshot. Clicking a card opens the corresponding module content. The Header component and all existing module logic remain untouched.

### Architecture
The Admin page gets a new `activeSection` state (default: `null`). When `null`, show the card grid hub. When set to a section key (e.g. `"users"`), show that section's content with a back button to return to the hub.

### Changes — Single file: `src/pages/Admin.tsx`

**1. Replace Tabs with card grid + section routing**

- Remove `Tabs`, `TabsList`, `TabsTrigger`, `TabsContent` imports and usage.
- Add `const [activeSection, setActiveSection] = useState<string | null>(null)`.
- Define a `sections` array with 10 items, each having: `key`, `title`, `description`, `icon` (Lucide), `iconBgColor`, `iconColor`.

Card grid config (matching reference):
| Key | Title | Description | Icon | Circle BG | Icon Color |
|---|---|---|---|---|---|
| users | Usuarios | Gerencie o cadastro e permissoes... | Users | bg-blue-100 | text-blue-600 |
| companies | Empresas | Administre as empresas parceiras... | Building2 | bg-purple-100 | text-purple-600 |
| services | Servicos | Configure os servicos de telemedicina... | ShieldPlus | bg-orange-100 | text-orange-600 |
| videos | Videos | Acesse a biblioteca de videos... | PlaySquare | bg-red-100 | text-red-600 |
| vendas | Vendas | Acompanhe o relatorio de vendas... | ShoppingCart | bg-green-100 | text-emerald-600 |
| assinantes | Assinantes | Gestao completa da base de assinantes... | CreditCard | bg-sky-100 | text-sky-600 |
| empresas-b2b | Empresas B2B | Relatorios especificos para faturamento... | Building | bg-indigo-100 | text-indigo-600 |
| cupons | Cupons | Crie e gerencie campanhas de desconto... | Ticket | bg-yellow-100 | text-yellow-600 |
| inadimplencia | Inadimplencia | Monitore pagamentos em atraso... | AlertTriangle | bg-rose-100 | text-rose-600 |

Note: Config tab is removed from the grid as a standalone card (9 cards total matching reference). If needed, it can be added later.

**2. Hub view (activeSection === null)**

- Breadcrumb: `Gleebem > Hub Gerencial > Painel Administrativo` (styled with text-sm text-muted-foreground, active item in text-blue-600).
- Title: `Painel Administrativo` (text-[1.75rem] font-medium).
- 3-column responsive grid (`grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6`).
- Each card: white bg, rounded-lg, subtle shadow (`shadow-[0_4px_24px_rgba(0,0,0,0.04)]`), border `border-[#c3c6d7]/15`, padding p-6, flex-col gap-5, hover lift (`hover:-translate-y-1 transition-all duration-300`).
- Card content: colored circle with icon, title (font-semibold text-base), description (text-[13px] text-muted-foreground), "Acessar ->" link aligned bottom-right.
- Clicking card or "Acessar" sets `activeSection`.

**3. Section view (activeSection !== null)**

- Back button at top to return to hub (`setActiveSection(null)`).
- Renders the exact same content that was previously inside each `TabsContent` (users table, companies table, ServicesManager, TutorialVideosManager, placeholder cards for new tabs).
- All existing component imports and logic stay identical.

### What is NOT touched
- `Header` component — zero changes.
- Auth/RLS logic — unchanged.
- All child components (CreateUserForm, EditUserDialog, etc.) — unchanged.
- No new files needed.

