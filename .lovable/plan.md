

# Plan: Corrigir modelo RFMS — SQL + UI

## Context

The current `rfms_enriched` view (latest migration `20260114132227`) was simplified and lost the adimplencia and vidas CTEs that existed in the original `20251230154542` migration. The `AdminRFMS.tsx` page reads from `rfms_analyses` directly instead of `rfms_enriched`, and displays raw webhook R/F/M values.

## Changes

### 1. SQL Migration — Rebuild `rfms_enriched` view

Drop and recreate the view with all enrichments:

**CTEs to include:**
- `last_batch` — latest generated_at
- `empresas_com_cobranca` — companies with revenue (existing filter logic)
- `adimplencia` — last 3 months payment data from `revenue_by_client`, threshold changed from `0.7` to `0.85`
- `vidas_atual` — current month lives from `company_lives_monthly`
- `vidas_anterior` — previous month lives
- `vidas_tres_meses_atras` — lives from 3 periods ago (new CTE using third-most-recent `mes_referencia`)
- `vidas_comparativo` — computes `perdendo_vidas` (current vs previous) and `perdendo_vidas_acumulado` (current < 3-months-ago * 0.85)
- `cs_contato` — last CS contact data

**New computed fields:**
- `s_score`: based on sinistralidade thresholds (NULL→3, ≤70→5, ≤85→4, ≤100→3, ≤120→2, >120→1)
- `rfms_score_total`: `r_corrigido + COALESCE(f, 3) + m_enriquecido + s_score`
- `m_enriquecido`: uses `perdendo_vidas_acumulado` instead of `perdendo_vidas` for penalty
- `rfm_enriquecido`: concatenation of corrected R, F, M_enriched scores
- Restore: `taxa_pagamento`, `inadimplente`, `perdendo_vidas`, `variacao_vidas`, `perdendo_vidas_acumulado`

Also recreate dependent views (`rfv_matrix_from_pipeline_v1`, `rfv_matrix_segment_breakdown_v1`) and the `rfv_cell_clients` function since they depend on `rfms_enriched` indirectly via the same base tables — these keep existing logic but add `empresas_com_cobranca` filter.

### 2. UI — `AdminRFMS.tsx` — Switch data source to `rfms_enriched`

**`loadAnalyses`**: Change from `rfms_analyses` to `rfms_enriched` view.

**Interface `RFMSAnalysis`**: Add fields:
- `r_corrigido`, `m_enriquecido`, `rfm_enriquecido`, `s_score`, `rfms_score_total`
- `inadimplente`, `taxa_pagamento`, `perdendo_vidas`, `variacao_vidas`, `perdendo_vidas_acumulado`

**Table columns**: Replace displayed values:
- "R" column → `row.r_corrigido` instead of `row.r`
- "M" column → `row.m_enriquecido` instead of `row.m`
- "RFM" column → `row.rfm_enriquecido` instead of `row.rfm`
- Add "S" column after M showing `row.s_score`
- Add "Score RFMS" column showing `row.rfms_score_total`
- Default sort by `rfms_score_total` descending

**Drawer (detail sheet)**: 
- Replace generic R/F/M labels with enriched values and clear labels:
  - "R corrigido", "F", "M enriquecido", "S score", "Score Total RFMS"
- Add new section "Alertas de Saude Financeira":
  - Inadimplente: badge red/green
  - Taxa Pagamento: percentage
  - Perdendo Vidas: badge red/green
  - Variacao Vidas: percentage
  - Perdendo Vidas Acumulado (3m): badge red/green

### Files to modify
- **New migration SQL** — recreate `rfms_enriched` with full CTEs + S score + acumulado
- **`src/pages/AdminRFMS.tsx`** — switch data source, update interface, table columns, drawer

### Technical detail: S Score mapping

```text
sinistralidade IS NULL → 3 (neutro)
sinistralidade ≤ 70   → 5
sinistralidade ≤ 85   → 4
sinistralidade ≤ 100  → 3
sinistralidade ≤ 120  → 2
sinistralidade > 120  → 1
```

### Technical detail: perdendo_vidas_acumulado

```sql
-- New CTE: vidas_tres_meses_atras
-- Gets the mes_referencia that is 2 positions before the max
-- Then checks: current vidas < that period's vidas * 0.85
```

