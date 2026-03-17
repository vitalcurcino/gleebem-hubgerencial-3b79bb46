

## Plano: Gestão de Churn no CISC Empresas

### Problema
Empresas que deram churn (segmento Inativo/Perdido/Cancelado) continuam aparecendo no kanban de Empresas do CISC, poluindo a visão de gestão ativa.

### Solução
Criar um fluxo completo de registro de churn com detalhamento do cancelamento, e filtrar essas empresas da visão principal.

### 1. Nova tabela `company_churns`

Armazenar o registro formal de churn com dados relevantes:

```sql
CREATE TABLE public.company_churns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id TEXT NOT NULL,
  company_name TEXT,
  churn_date DATE NOT NULL,
  reason TEXT NOT NULL,          -- motivo principal (ex: preço, insatisfação, mudança de fornecedor...)
  details TEXT,                  -- detalhamento livre
  contract_duration_months INT,  -- quanto tempo foi cliente
  vidas_at_churn INT,           -- vidas no momento do churn
  revenue_at_churn NUMERIC,     -- receita mensal no momento
  recovery_attempted BOOLEAN DEFAULT false,
  recovery_notes TEXT,
  registered_by UUID NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);
```

Com RLS para admin e colaborador.

### 2. Dialog "Registrar Churn" no CompanyKanbanCard

- Botão/ação no card da empresa (ícone de X ou menu)
- Abre um dialog com formulário:
  - **Data do churn** (date picker)
  - **Motivo principal** (select: Preço, Insatisfação com serviço, Mudança de fornecedor, Empresa fechou, Redução de quadro, Outro)
  - **Detalhamento** (textarea)
  - **Tentativa de recuperação?** (switch + campo de notas)
- Ao salvar: insere em `company_churns` e opcionalmente em `rfms_health_exclusions`

### 3. Filtrar churns da visão principal

- Na query do CISCEmpresas, fazer LEFT JOIN com `company_churns` e excluir empresas que possuem registro
- Adicionar toggle/filtro "Mostrar empresas com churn" para consultar histórico

### 4. Painel de Churns (aba ou seção)

- Lista de empresas que deram churn com motivos, datas e dados
- Métricas: total de churns no período, motivos mais frequentes, receita perdida
- Útil para análise estratégica

### Arquivos a criar/editar

| Arquivo | Ação |
|---------|------|
| Migration SQL | Criar tabela `company_churns` + RLS |
| `src/components/cisc/ChurnDialog.tsx` | **Novo** - Dialog de registro de churn |
| `src/components/cisc/CompanyKanbanCard.tsx` | Adicionar ação de churn |
| `src/pages/CISCEmpresas.tsx` | Filtrar churns da query + toggle de visualização |

### Detalhes técnicos

- A tabela `rfms_enriched` já tem campo `churned`, mas é calculado automaticamente pelo pipeline. A nova tabela `company_churns` é o registro manual/formal feito pela equipe CS.
- O `customer_id` é a chave que conecta com `rfms_analyses` e `cs_company_summary`.
- Os dados de vidas e receita no momento do churn serão pré-preenchidos automaticamente a partir dos dados RFMS disponíveis.

