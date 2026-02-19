
# Plano: Relatório por Formulário + Formulário de Teste com Vigência e Notificação

## O Que Será Feito

### Feature 1: Relatório de Envios por Formulário ("Caixa de Envio")

Cada card de formulário no `VidaFormsManager` ganhará um botão "Relatório" que abrirá um drawer/dialog mostrando todos os cadastros vinculados àquele formulário — com status de sucesso, erro, pendente e os dados de cada beneficiário.

**Como funciona:**
- A tabela `vida_registrations` já possui a coluna `form_id` (UUID) que vincula cada registro ao formulário de origem
- Ao clicar em "Relatório" em um card, abrirá um `Sheet` (painel lateral) filtrando `vida_registrations` pelo `form_id` do formulário selecionado
- O painel exibirá contadores de totais no topo (Total, Pendentes, Aprovados, Negados) e uma tabela com cada cadastro
- Cada linha exibirá: nome, CPF, ação (cadastro/cancelamento), status (visual com ícone e badge) e data de envio
- Clicando em uma linha, abrirá o detalhamento completo igual ao `VidaRegistrationsPanel` (modal com todos os dados)

**Dados disponíveis:**
- `form_id` → já está em `vida_registrations` para formulários `/f/:slug`
- `partner_form_id` → já está para formulários `/pf/:slug` (parceiros)
- `status`: pendente, aprovado, negado
- `n8n_sent` e `n8n_sent_at`: indicam se foi enviado ao n8n (fluxo de processamento)

---

### Feature 2: Formulário de Teste Genérico + Notificação de Vigência

**Formulário de Teste (sem empresa específica):**
- O `VidaFormsManager` já suporta criar formulários sem empresa (opção "Nenhuma" no select)
- Será adicionado um campo **"Prazo de Vigência"** ao dialog de criação — um date picker ou campo de número de dias
- Ao definir X dias, o sistema calcula `expires_at = now() + X dias` e salva no `vida_forms`
- A coluna `expires_at` já existe na tabela `vida_forms`

**Notificação de Vigência:**
- Será criada uma nova tabela `app_notifications` para armazenar alertas internos
- Quando o formulário expirar (ou estiver prestes a expirar, ex: 1 dia antes), uma notificação será gerada
- A notificação aparecerá como um badge no menu/aba "Formulários" no CISC, com um painel de notificações ou toast persistente no topo do `VidaFormsManager`
- O check de expiração será feito **no frontend** ao carregar os formulários: se `expires_at` passou e `is_active = true`, exibe um alerta visual (banner amarelo) no topo do `VidaFormsManager` listando formulários expirados que precisam ser inativados manualmente
- Também exibe um alerta preventivo para formulários que expiram nos próximos 3 dias

**Abordagem de notificação (sem cron job):**
- Ao carregar o `VidaFormsManager`, verificar quais formulários com `expires_at` já passaram e ainda estão ativos → mostrar banner de alerta com lista e botão "Inativar" direto ali
- Verificar também formulários que expiram em até 3 dias → mostrar aviso preventivo
- Isso é simples, não requer backend extra e funciona imediatamente

---

## Arquivos a Serem Modificados

| Arquivo | Mudança |
|---|---|
| `src/components/admin/VidaFormsManager.tsx` | Adicionar botão "Relatório" nos cards; adicionar campo de vigência no dialog de criação; adicionar banner de alertas de expiração |
| `src/components/admin/FormRegistrationsSheet.tsx` | **Novo arquivo** — componente Sheet com relatório de envios filtrado por form_id |
| `src/integrations/supabase/types.ts` | NÃO EDITAR (auto-gerado) |

**Sem migrações de banco necessárias** — `expires_at` já existe em `vida_forms` e `form_id` já existe em `vida_registrations`.

---

## Detalhes Técnicos

### FormRegistrationsSheet (novo componente)

```
Props:
  - form: VidaForm (id, name, slug)
  - open: boolean
  - onOpenChange: (open: boolean) => void

Query:
  supabase
    .from('vida_registrations')
    .select('*')
    .eq('form_id', form.id)
    .order('created_at', { ascending: false })

UI:
  - Sheet lateral (Sheet do Radix/shadcn)
  - Header: nome do formulário + link
  - 4 cards de métricas: Total, Pendentes, Aprovados, Negados
  - Tabela: Tipo | Nome | CPF | Data | Status
  - Clicar numa linha → Dialog de detalhes (igual VidaRegistrationsPanel)
```

### VidaFormsManager — Vigência e Alertas

```tsx
// No dialog de criação, novo campo:
<div className="space-y-2">
  <Label>Prazo de vigência (dias)</Label>
  <Input
    type="number"
    placeholder="Ex: 30 (deixe vazio para sem prazo)"
    value={validityDays}
    onChange={(e) => setValidityDays(e.target.value)}
  />
  <p className="text-xs text-muted-foreground">
    Ao definir um prazo, o formulário será automaticamente expirado após X dias.
    Você receberá um aviso para inativá-lo.
  </p>
</div>

// No handleSave:
const expiresAt = validityDays 
  ? new Date(Date.now() + parseInt(validityDays) * 24 * 60 * 60 * 1000).toISOString() 
  : null;

// Ao carregar formulários, filtrar alertas:
const expiredForms = forms.filter(f => 
  f.is_active && f.expires_at && new Date(f.expires_at) < new Date()
);
const expiringSoonForms = forms.filter(f => 
  f.is_active && f.expires_at && 
  new Date(f.expires_at) > new Date() &&
  new Date(f.expires_at) < new Date(Date.now() + 3 * 24 * 60 * 60 * 1000)
);
```

### Card do Formulário — Botão de Relatório

```tsx
// Nos cards existentes, adicionar:
<Button
  size="sm"
  variant="outline"
  onClick={() => setReportForm(form)}
>
  <BarChart2 className="h-3 w-3 mr-1" />
  Relatório
</Button>
```

---

## Resultado Esperado

1. **Relatório por formulário:** clicar em "Relatório" em qualquer card abre um painel lateral com todos os cadastros enviados via aquele link, com contadores e status individual — agindo como uma "caixa de envio" do formulário
2. **Formulário de teste genérico:** ao criar um formulário sem empresa, pode-se definir quantos dias ele ficará ativo — o sistema calcula e salva o `expires_at`
3. **Notificação de vigência:** ao acessar a aba Formulários, banners alertam sobre formulários já expirados (com botão "Inativar" rápido) e formulários próximos do vencimento — sem necessidade de cron job
