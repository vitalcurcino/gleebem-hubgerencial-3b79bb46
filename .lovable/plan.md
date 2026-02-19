
# Plano de Melhoria: Formulário de Parceiro e Formulários de Cadastro

## Diagnóstico do Erro Principal

O log do servidor confirma o erro exato:
```
Insert error: { code: "23503",
  details: 'Key (company_id)=(b3c5513d-...) is not present in table "companies".'
}
```

O `PartnerFormPage.tsx` é um formulário completamente diferente e separado do `PublicRegistrationWizard`. Ele tem sua própria lógica de submissão e passa o `partner_company_id` (ID da tabela `partner_companies`) como `company_id` no registro, violando a FK que aponta para a tabela `companies`.

**Causa raiz:** A edge function monta `company = { id: pFormData.partner_company_id, ... }` e depois salva `company_id: company.id` na tabela `vida_registrations`. Como `partner_company_id` não é um ID válido em `companies`, o banco rejeita o insert.

**Solução:** Passar `company_id: null` para registros de parceiros (já que a empresa parceira está rastreada em `partner_company_id`).

---

## O Que Será Feito

### 1. Correção do Erro (Edge Function)

**Arquivo:** `supabase/functions/public-vida-registration/index.ts`

Quando o source é `partner`, definir `company.id = null` para evitar a violação de FK. O vínculo com a empresa parceira já é mantido pelos campos `partner_company_id`, `partner_user_id` e `partner_form_id`.

```
// Antes:
company = { id: pFormData.partner_company_id, ... }

// Depois:
company = { id: null, name: partnerCompany?.name, ... }
```

### 2. Substituir o PartnerFormPage pelo PublicRegistrationWizard

**Arquivo:** `src/pages/PartnerFormPage.tsx`

O formulário do parceiro (`/pf/:slug`) atualmente usa um formulário simples caseiro sem máscaras, sem importação por planilha, e sem o wizard de 4 etapas que existe no formulário da Gleebem (`/f/:slug`). 

A solução é fazer o `PartnerFormPage` usar exatamente o mesmo componente `PublicRegistrationWizard` que o `PublicFormPage` usa. Para isso:
- Buscar o `partner_form` e montar um objeto compatível com `VidaForm`
- Buscar a `partner_company` e montar um objeto compatível com `Company` (com serviços padrão)
- Passar `partnerFormId` para a edge function via `form.id` mas usando a prop correta

**Abordagem:** Adaptar o `PublicRegistrationWizard` para aceitar um `partnerFormId` extra opcional e passá-lo na submissão, ou criar um wrapper no `PartnerFormPage` que monta os dados corretamente para o wizard existente.

### 3. Adicionar Importação por Planilha ao Fluxo Público

**Arquivos afetados:**
- `src/components/public/steps/PublicActionStep.tsx` — adicionar seleção de tipo de cadastro (individual vs. importação)  
- `src/components/public/PublicRegistrationWizard.tsx` — adicionar lógica de upload de arquivo

A importação por planilha já existe no wizard interno (`RegistrationTypeStep.tsx`). O mesmo padrão será aplicado ao wizard público:
- Na etapa 1 (Ação), adicionar seleção de "Cadastro Individual" vs. "Importar Planilha"
- Quando "Importar Planilha" selecionado: mostrar área de upload drag-and-drop com link para o modelo
- Ao submeter, enviar o arquivo junto com o payload para a edge function

### 4. Adicionar Máscaras em TODOS os Campos do PublicBeneficiaryStep

**Arquivo:** `src/components/public/steps/PublicBeneficiaryStep.tsx`

Os utilitários de formatação já existem em `src/lib/validations.ts`. Aplicar:
- `formatCPF()` no campo CPF (já aplicado parcialmente, verificar)
- `formatPhone()` no campo Celular
- `formatDate()` no campo Data de Nascimento
- `formatCEP()` ou máscara `00000-000` no campo CEP
- Validação de e-mail com feedback visual
- Validação de CPF com feedback visual

### 5. Máscara de CEP (Adição à validações)

**Arquivo:** `src/lib/validations.ts`

Adicionar função `formatCEP`:
```ts
export const formatCEP = (value = "") => {
  const digits = onlyDigits(value);
  if (digits.length <= 5) return digits;
  return `${digits.slice(0, 5)}-${digits.slice(5, 8)}`;
};
```

---

## Arquivos que Serão Modificados

| Arquivo | Mudança |
|---|---|
| `supabase/functions/public-vida-registration/index.ts` | Corrigir `company_id = null` para source parceiro |
| `src/pages/PartnerFormPage.tsx` | Reescrever para usar `PublicRegistrationWizard` |
| `src/components/public/PublicRegistrationWizard.tsx` | Adicionar suporte a `partnerFormId` + importação por planilha |
| `src/components/public/steps/PublicActionStep.tsx` | Adicionar escolha individual vs. importação |
| `src/components/public/steps/PublicBeneficiaryStep.tsx` | Completar máscaras (CEP) e validações |
| `src/lib/validations.ts` | Adicionar `formatCEP` |

---

## Resultado Esperado

- `/pf/:slug` (formulário de parceiro) terá a mesma experiência do `/f/:slug` com wizard de 4 etapas, múltiplos cadastros, máscaras e importação
- Erro de FK corrigido — registros de parceiros não tentarão vincular a `companies`
- Todos os campos com máscaras funcionando: CPF (`000.000.000-00`), celular (`00 00000-0000`), data (`DD/MM/AAAA`), CEP (`00000-000`)
- Validação de e-mail com feedback
- Opção de importar planilha em ambos os formulários públicos
