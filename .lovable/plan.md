
# Plan: Partner Services Selection, Mandatory Fields, and Spreadsheet Import Fix

## Three Problems to Solve

### Problem 1 — Partner company registration: no service selection
The `PartnerCompanies.tsx` dialog has no field for selecting services. The `partner_companies` table already has a `services` jsonb column (currently unused). When generating a link for a company, the `preset_services` of the created `partner_form` is always empty `[]` — so the registration wizard shows no services to the beneficiary.

### Problem 2 — Email and phone are not mandatory
In `PublicBeneficiaryStep.tsx`, `Celular` and `E-mail` are labeled without `*` and have no required validation. The Next/Submit buttons can proceed without these fields.

### Problem 3 — Spreadsheet import fails for public users
`upload-and-forward/index.ts` requires a valid JWT `Authorization` header (lines 17–41). It calls `supabase.auth.getUser()` and returns `401` if missing/invalid. Public form users are not logged in, so the request always fails with a 401/auth error.

Additionally, the validation on line 87–98 requires `desiredAction` and `registrationType` fields in the payload — but the public wizard sends `sessionId`, `partnerFormId`/`formId`, and an empty `registrations` array instead. This causes a 400 "Missing required fields" error even if auth were bypassed.

---

## Changes to Implement

### 1. `src/components/partner/PartnerCompanies.tsx`
- Add a service selection section to the company create/edit dialog using checkboxes
- Define the list of available services (same 8 services as the `companies` table flags)
- Save selected services to the `services` jsonb column on `partner_companies`
- When generating a new link via `generateLinkMutation`, pass `preset_services: company.services` so the `partner_form` knows which services to show
- Display the selected services as badges in the company table row
- Update the `PartnerCompany` type to include `services: string[]`
- Update `defaultForm` to include `services: []`

**Service list to use:**
```
Telemedicina Básica, Telemedicina Intermediária, Telemedicina Premium,
Rede Saúde Familiar, Seguro AP, Plano Funeral, Plano Odontológico, Checkup Médico Anual
```

### 2. `src/components/public/steps/PublicBeneficiaryStep.tsx`
- Add `*` required indicator to `Celular` and `E-mail` labels
- Add inline validation: cellphone must be non-empty and a valid cell (`isValidCell`)
- `PublicRegistrationWizard` already controls the "Next" button — add `email` and `cellphone` to the canProceed check for step 1 (beneficiary step)

### 3. `src/components/public/PublicRegistrationWizard.tsx`
- On step 1 (beneficiary), add to the "can proceed" guard: `formData.email` non-empty + valid + `formData.cellphone` non-empty + valid (for `actionType === 'cadastro'`)

### 4. `supabase/functions/upload-and-forward/index.ts` — Root cause fix
The function needs to work for **public** (unauthenticated) callers. The fix:
- Remove the mandatory JWT authentication block (lines 15–42)
- Instead, add a lightweight check: if the request has an `Authorization: Bearer <token>` header, validate it (for internal/authenticated uploads); otherwise allow through for public form submissions
- Remove the strict `desiredAction`/`registrationType` field requirement that doesn't apply to public uploads — instead only check that a `payload` field exists and is valid JSON
- The function already forwards everything to n8n, so the validation should be minimal: just ensure the file and payload are present

**Alternative approach (safer):** Since the public form submits to `upload-and-forward` which then forwards to n8n, we can make auth **optional** — skip auth validation when the payload contains `partnerFormId` or `formId` (public registration markers), but keep auth required for internal submissions. The simplest clean solution: remove auth entirely from this function since n8n handles the actual processing, and n8n uses its own webhook secret for security.

---

## Files to Edit

| File | Change |
|---|---|
| `src/components/partner/PartnerCompanies.tsx` | Add service multi-select checkboxes to company dialog; pass services to generated link |
| `src/components/public/steps/PublicBeneficiaryStep.tsx` | Mark email + cellphone as required with `*`; add cellphone validation |
| `src/components/public/PublicRegistrationWizard.tsx` | Add email + cellphone to step 1 "can proceed" guard |
| `supabase/functions/upload-and-forward/index.ts` | Remove mandatory auth + relax required-field validation for public uploads |

---

## Data Flow After Fix

**Partner service selection:**
```
Partner creates company → selects services (checkboxes) → saved to partner_companies.services
Partner clicks "Novo Link" → partner_form created with preset_services = company.services
Beneficiary opens /pf/:slug → wizard shows services from preset_services
```

**Spreadsheet import (public):**
```
User selects file → PublicRegistrationWizard sends multipart to upload-and-forward
upload-and-forward (no auth required) → validates payload JSON exists → forwards to n8n
n8n processes spreadsheet → creates registrations
```

**Mandatory email/phone:**
```
Step 1 (Dados): Celular * and E-mail * marked required
"Próximo" button disabled until both fields are non-empty and valid
```
