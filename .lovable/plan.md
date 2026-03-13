

## Plano: Reorganizar rotas sob `/assinatura`

### Nova estrutura de rotas

```text
/assinatura/planos              ← era /planos
/assinatura/b2c/checkout        ← era /checkout/b2c
/assinatura/b2c/checkout/sucesso ← era /checkout/b2c/sucesso
/assinatura/b2b/checkout        ← era /checkout/b2b
/assinatura/b2b/checkout/sucesso ← era /checkout/b2b/sucesso
/assinatura/b2c                 ← era /assinatura
/assinatura/b2c/cancelar        ← era /assinatura/cancelar
/assinatura/b2b                 ← era /empresa
```

### Arquivos a modificar (10 arquivos, apenas troca de strings)

| # | Arquivo | Mudança |
|---|---------|---------|
| 1 | `src/App.tsx` | Atualizar todas as 8 rotas acima |
| 2 | `src/components/Header.tsx` | `"/empresa"` → `"/assinatura/b2b"` no titleByPath |
| 3 | `src/components/DashboardSidebar.tsx` | Link Assinaturas: `"/assinatura"` → `"/assinatura/b2c"` |
| 4 | `src/components/assinaturas/PlanoNavbar.tsx` | Logo href: `"/planos"` → `"/assinatura/planos"` |
| 5 | `src/components/assinaturas/PlanoCards.tsx` | Navigate: `"/checkout/b2c?plano="` → `"/assinatura/b2c/checkout?plano="` |
| 6 | `src/components/assinaturas/PlanoEmpresas.tsx` | Link: `"/checkout/b2b"` → `"/assinatura/b2b/checkout"` |
| 7 | `src/pages/CheckoutB2C.tsx` | Navigate sucesso: → `"/assinatura/b2c/checkout/sucesso"` |
| 8 | `src/pages/CheckoutB2B.tsx` | Navigate sucesso: → `"/assinatura/b2b/checkout/sucesso"` |
| 9 | `src/pages/CheckoutB2BSuccess.tsx` | Botão portal: `"/"` → `"/assinatura/b2b"` |
| 10 | `src/pages/AssinaturaCancelar.tsx` | Todas as referências `"/assinatura"` → `"/assinatura/b2c"` |
| 11 | `src/components/assinatura/AssinaturaDashboard.tsx` | `"/assinatura/cancelar"` → `"/assinatura/b2c/cancelar"` |

Nenhum arquivo é movido ou renomeado. Zero impacto no hub principal.

