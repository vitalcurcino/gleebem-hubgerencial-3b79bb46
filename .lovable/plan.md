

## Plan: Build Configurações de Assinaturas Page

### Summary
Create `src/components/admin/assinaturas/ConfigDashboard.tsx` with 5 independent cards (each with its own "Salvar" button), then wire it into `AdminAssinaturas.tsx`.

### Files

**1. Create `src/components/admin/assinaturas/ConfigDashboard.tsx`**

Single component (~500 lines) with local state for each card section:

**CARD 1 — "Regras de Inadimplencia"**:
- 6 number inputs in a 2-col or 3-col grid: diasRetentativa (3), diasNotificacao (3), diasAlertaSuspensao (7), diasSuspender (10), diasCancelar (30), maxRetentativas (3)
- Labels describing each field
- "Salvar" button + muted text "Aplica-se a novos ciclos."
- On save: toast success

**CARD 2 — "Notificacoes"**:
- 8 Switch rows in a list layout, each with label and description:
  - Email: pagamento falhou (on), WhatsApp: pagamento falhou (on), Email: alerta suspensao (on), Email: cancelamento (on), Admin: assinante suspenso (on), Admin: empresa inadimplente (on), Email: boas-vindas (on), WhatsApp: boas-vindas (on)
- "Salvar" button
- On save: toast success

**CARD 3 — "Regras de Negocio"**:
- Mix of number inputs and switches in grid:
  - Minimo vidas B2B (5), Carencia novos (0 dias), Carencia reativacao (0), Permitir pausa (switch on), Duracao pausa (30 dias), Auto compra B2C (on), Auto compra B2B (on)
- "Salvar" button

**CARD 4 — "Integracoes"**:
- Sub-card "API Gleebem": Badge status (Conectado green / Erro red), Base URL (readonly input), Token (masked input + "Revelar" toggle button + "Copiar" button), "Testar conexao" button (toast)
- Sub-card "Gateway de Pagamento": Nome gateway (badge "Stripe"), Status badge, Webhook URL (readonly + "Copiar"), "Testar webhook" button (toast)
- No "Salvar" here (read-only config + test buttons)

**CARD 5 — "Relatorios"**:
- 2-col grid of 6 mini report cards, each with: title, description, date filter (month input), "Gerar CSV" button (triggers Blob download with mock data)
  - "Assinantes Ativos", "Vidas por Empresa", "Receita Mensal", "Movimentacoes", "Inadimplencia", "Uso de Cupons"
- Below: mini table "Exportacoes recentes" (4-5 mock rows): Relatorio, Data, Por, Download (link/button)

**2. Edit `src/pages/AdminAssinaturas.tsx`**
- Import `ConfigDashboard`
- Add condition: `activeSection.key === 'config'` renders `<ConfigDashboard />`

### Technical details
- Uses Card, CardHeader, CardTitle, CardContent, Input, Label, Switch, Button, Badge from shadcn
- Each card uses independent state objects (useState per section)
- Token masking: display as "••••••••••••" with "Revelar" toggle
- Copy uses `navigator.clipboard.writeText` + toast
- CSV generation: Blob + anchor download pattern with mock data
- All saves are mock (toast feedback only)

