

## Plano: Criar Landing Page Pública `/planos`

### Resumo
Criar uma landing page pública fullscreen (sem sidebar/topbar) no estilo Telemedicina Einstein, com navbar própria, hero, benefícios, seção "quando usar", "como funciona", cards de planos e footer.

### Arquivos a criar

**1. `src/pages/Planos.tsx`** — Página principal que compõe todas as seções. Layout fullscreen, fundo branco, sem `DashboardSidebar` nem `Header`. Scroll suave entre seções.

**2. `src/components/assinaturas/PlanoNavbar.tsx`** — Navbar fixa com:
- Logo "Gleebem" (texto azul #3B82F6 bold, ou `BrandLogo` dark variant)
- Links âncora: Quando usar | Como funciona | Planos | Para Empresas
- Botão "Entrar" (outline) → `/auth`

**3. `src/components/assinaturas/PlanoHero.tsx`** — Hero section:
- Título grande, subtítulo cinza, CTA "Conhecer planos" (scroll to #planos)
- Lado direito: ilustração/mockup decorativo (SVG ou imagem placeholder)

**4. `src/components/assinaturas/PlanoBeneficios.tsx`** — 3 cards com ícone (Lucide): Atendimento 24h, Médicos Qualificados, Praticidade

**5. `src/components/assinaturas/PlanoQuandoUsar.tsx`** — Seção com mockup + card listando sintomas

**6. `src/components/assinaturas/PlanoComoFunciona.tsx`** — 3 passos verticais com ícone e texto

**7. `src/components/assinaturas/PlanoCards.tsx`** — Seção `id="planos"` com 3 cards:
- Básico, Intermediário (destaque: borda azul, badge "Recomendado"), Premium
- Preços placeholder "R$ XX,90"
- Botões → `/checkout/b2c?plano=[basic|intermediate|premium]`
- Mobile: empilhados

**8. `src/components/assinaturas/PlanoEmpresas.tsx`** — Banner CTA para empresas → `/checkout/b2b`

**9. `src/components/assinaturas/PlanoFooter.tsx`** — Logo, atendimento, redes sociais, links legais, copyright

### Rota

Em `src/App.tsx`, adicionar:
```
<Route path="/planos" element={<Planos />} />
```

### Design
- Fundo: `#FFFFFF`, sem dark mode nesta página
- Cores conforme design system do projeto (primary #3B82F6, texto #0F172A/#64748B, bordas #E2E8F0)
- Cards: `bg-white`, `shadow-sm`, `rounded-xl`, borda top colorida nos cards de plano
- Responsivo: cards empilham em mobile
- Fonte Inter (já configurada no projeto)

### Fora do escopo
- Não cria tabelas no banco (ainda)
- Não implementa checkout (próxima etapa)
- Não altera sidebar (será feito na etapa do portal autenticado)

