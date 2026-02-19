
# Redesign do Dialog de Novo Formulário

## O Que Vai Mudar

O dialog atual tem todos os campos empilhados sem hierarquia visual. O pedido tem 3 melhorias claras:

1. **Seleção de serviços quando não há empresa vinculada** — se o usuário escolher "Nenhuma" ou não selecionar empresa, exibe uma lista de checkboxes dos serviços disponíveis (os mesmos 8 já usados em `PartnerCompanies.tsx`)
2. **Caixa "É cadastro de teste?"** — um toggle/card destacado que, quando ativado, revela o campo de prazo de vigência logo abaixo. Quando desativado, o prazo some
3. **Melhoria visual geral** — organizar o dialog em seções separadas com divisórias para facilitar leitura

---

## Layout Proposto do Dialog

```text
┌─────────────────────────────────────┐
│  Novo Formulário                    │
├─────────────────────────────────────┤
│  Nome do Formulário *               │
│  [___________________________]      │
│                                     │
│  ── Configurações ──────────────    │
│                                     │
│  Empresa Vinculada                  │
│  [Selecione uma empresa...]  ▾      │
│                                     │
│  ↳ (se nenhuma empresa selecionada) │
│  Serviços disponíveis neste link    │
│  ☑ Telemedicina Básica              │
│  ☑ Telemedicina Intermediária       │
│  ☐ Telemedicina Premium             │
│  ... (grid 2 colunas)               │
│                                     │
│  Mensagem de Boas-vindas            │
│  [___________________________]      │
│                                     │
│  Tipo de Ação                       │
│  [Cadastro ou Cancelamento]   ▾     │
│                                     │
│  ── Configurações avançadas ──────  │
│                                     │
│  ┌─ É um formulário de teste? ────┐ │
│  │ Toggle ○──●  Sim, é teste     │ │
│  │                                │ │
│  │ (se sim) Prazo de Vigência     │ │
│  │ [30] dias                      │ │
│  │ Expira em: 21/03/2026          │ │
│  └────────────────────────────────┘ │
│                                     │
│  Permitir múltiplos cadastros  ●    │
│  Exibir seleção de serviços    ●    │
│                                     │
│  [Cancelar]        [Criar Form]     │
└─────────────────────────────────────┘
```

---

## Detalhes Técnicos

### Arquivo: `src/components/admin/VidaFormsManager.tsx`

**Novos estados:**
- `selectedServices: string[]` — lista dos serviços marcados (quando sem empresa)
- `isTestForm: boolean` — controla se o toggle "É cadastro de teste?" está ativo

**Lógica:**
- `selectedServices` só é exibido e salvo quando `companyId === ""` ou `companyId === "none"` (sem empresa)
- Quando empresa for selecionada, a seção de serviços some (a empresa já tem os seus)
- `isTestForm = false` → campo de vigência oculto, `validityDays` não é aplicado
- `isTestForm = true` → campo de vigência aparece, com preview da data de expiração calculada em tempo real (ex: "Expira em: 21/03/2026")
- Os serviços selecionados são salvos em `preset_services` (jsonb) na tabela `vida_forms` — a coluna já existe
- `resetFormFields()` atualiza os novos estados também
- `openEditDialog()` carrega `preset_services` do form existente

**Importações a adicionar:**
- `Checkbox` de `@/components/ui/checkbox`
- `FlaskConical` (ícone de teste) de `lucide-react`
- Constante `AVAILABLE_SERVICES` (igual à de `PartnerCompanies.tsx`)

**Seção de serviços (renderização condicional):**
```tsx
{(!companyId || companyId === "none") && (
  <div className="space-y-2">
    <Label>Serviços disponíveis neste link</Label>
    <p className="text-xs text-muted-foreground">
      Como não há empresa vinculada, selecione quais serviços serão exibidos no formulário
    </p>
    <div className="grid grid-cols-2 gap-2 p-3 rounded-lg border bg-muted/30">
      {AVAILABLE_SERVICES.map(s => (
        <div key={s.key} className="flex items-center gap-2">
          <Checkbox
            checked={selectedServices.includes(s.key)}
            onCheckedChange={(checked) => {
              if (checked) setSelectedServices(prev => [...prev, s.key]);
              else setSelectedServices(prev => prev.filter(k => k !== s.key));
            }}
          />
          <label className="text-sm">{s.label}</label>
        </div>
      ))}
    </div>
  </div>
)}
```

**Seção de teste (card com borda destacada):**
```tsx
<div className="rounded-lg border-2 border-dashed border-muted p-4 space-y-3">
  <div className="flex items-center justify-between">
    <div className="flex items-center gap-2">
      <FlaskConical className="h-4 w-4 text-muted-foreground" />
      <Label className="cursor-pointer">É um formulário de teste?</Label>
    </div>
    <Switch checked={isTestForm} onCheckedChange={setIsTestForm} />
  </div>

  {isTestForm && (
    <div className="space-y-2 pt-2 border-t">
      <Label>Prazo de Vigência (dias) *</Label>
      <Input type="number" min="1" ... />
      {validityDays && (
        <p className="text-xs text-muted-foreground">
          Expira em: {format(new Date(Date.now() + days * 86400000), "dd/MM/yyyy")}
        </p>
      )}
    </div>
  )}
</div>
```

**No `handleSave`:** salvar `preset_services: selectedServices` junto com o `formData`. Quando `!isTestForm`, salvar `expires_at: null`.

**No `openEditDialog`:** checar se `form.preset_services` existe e se `form.expires_at` existe para pré-preencher `isTestForm`.

---

## Resultado Esperado

- Dialog mais limpo e com hierarquia visual clara
- Serviços aparecem automaticamente quando não há empresa vinculada
- Toggle de teste revela/oculta o campo de vigência de forma intuitiva
- Preview da data de expiração calculada em tempo real conforme o usuário digita os dias
