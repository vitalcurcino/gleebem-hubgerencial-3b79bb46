

## Plano: Tab Pagamentos + Página de Cancelamento

### Arquivos a criar/modificar

**1. `src/components/assinatura/AssinaturaPagamentos.tsx`** — Reescrever completamente:
- Sub-tabs internas: "Método" (default) | "Histórico"
- **Sub-tab Método**: Card com bandeira mock + "Cartão final 4242" ou "PIX". Botão "Trocar cartão" (outline) que revela form inline (número, nome, validade, CVV). Se status pendente: alerta amber. Botões "Salvar"/"Cancelar"
- **Sub-tab Histórico**: Tabela com colunas Data, Descrição, Valor, Status (badges Pago/Falhou/Pendente), NF (link). Dados mockados (6-8 linhas). Paginação simples (5 por página)

**2. `src/pages/AssinaturaCancelar.tsx`** — Nova página `/assinatura/cancelar`:
- Layout hub (sidebar + header), SEM banner/tabs. Link "← Voltar para Assinaturas" no topo
- Wizard de 3 etapas com estado local (`step`):
  - **Etapa 1 — Motivo**: Título "Sentiremos sua falta", radios (Caro, Não uso, Insatisfeito, Alternativa, Outro). Botão "Continuar cancelamento" (outline cinza)
  - **Etapa 2 — Retenção**: Condicional por motivo selecionado. "Caro" → oferta downgrade + "Trocar plano". "Não uso" → oferta pausa 30 dias + "Pausar". Outros → "Acesso até DD/MM". Botão grande "Manter assinatura" (#3B82F6) + link pequeno cinza "Continuar cancelamento"
  - **Etapa 3 — Confirmar**: Texto "Cancelamento em DD/MM. Você e X dependentes perdem acesso." Checkbox obrigatório "Entendo que perderei acesso". Botão "Confirmar cancelamento" (#EF4444, disabled sem checkbox) + "Voltar" (#3B82F6, maior destaque). Após confirmar → toast + navega para `/assinatura`

**3. `src/App.tsx`** — Adicionar rota `/assinatura/cancelar`

**4. `src/components/assinatura/AssinaturaDashboard.tsx`** — Atualizar link "Cancelar" nas ações rápidas para navegar para `/assinatura/cancelar` via `useNavigate` (ou passando navigate como prop)

**5. `src/pages/Assinatura.tsx`** — Passar `onChangeTab` para `AssinaturaPagamentos`

