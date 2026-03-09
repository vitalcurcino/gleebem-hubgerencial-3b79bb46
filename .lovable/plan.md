

## Plano: Faixa de Uso Ideal no CISC

### O que será feito

Adicionar na listagem de empresas do CISC a **faixa de sinistralidade ideal** baseada na quantidade de vidas ativas. Cada empresa terá um indicador visual mostrando se está dentro, acima ou abaixo do ideal.

### Como funciona

A tabela de faixas do CSV será codificada como constante no projeto:

```text
Vidas Ativas    → Sinistralidade Ideal
10-20           → 10%
21-50           → 8%
51-100          → 5%
101-250         → 3%
251-500         → 2%
501-1000        → 1.5%
1001-2500       → 1.2%
2501-5000       → 1%
5001-10000      → 0.8%
10001-25000     → 0.6%
25001-50000     → 0.5%
50001+          → 0.4%
```

### Dados necessários

A query de empresas no CISC (`src/pages/CISC.tsx`) já busca de `rfms_analyses`. Essa tabela possui os campos `vidas_ativas` e `sinistralidade`. Basta incluir esses dois campos na query existente.

### Alterações

1. **Criar utilitário de faixas** (`src/lib/sinistralidade-ideal.ts`)
   - Função `getIdealSinistralidade(vidas: number): number` que retorna o % ideal
   - Função `getSinistralityStatus(vidas, sinistralidade)` que retorna `"ok" | "above" | "below" | "unknown"`

2. **Alterar query no `src/pages/CISC.tsx`**
   - Adicionar `vidas_ativas, sinistralidade` ao select de `rfms_analyses`
   - Incluir esses campos no tipo `CompanySummary`
   - Passar para os cards

3. **Atualizar `CompanyKanbanCard.tsx`** (pipeline do CISC)
   - Exibir badge com a sinistralidade atual vs ideal
   - Verde se dentro/abaixo do ideal, vermelho se acima, cinza se sem dados

4. **Atualizar `CompanyCard.tsx`** (view de lista, se usada)
   - Mesmo badge de sinistralidade

5. **Atualizar `CISCEmpresas.tsx`** (página kanban separada)
   - Mesma lógica: buscar `vidas_ativas` e `sinistralidade` do `rfms_analyses` e exibir nos cards

### Exemplo visual no card

```text
┌─────────────────────────────┐
│ Empresa XYZ                 │
│ [Ativo] [NPS 9]            │
│ 🟢 Sinistralidade: 4.2%    │
│    Ideal: ≤5% (75 vidas)   │
└─────────────────────────────┘
```

Sem mudanças no banco de dados — todos os dados já existem em `rfms_analyses`.

