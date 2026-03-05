

# Instagram Analytics Dashboard — Plano de Implementação

## Visão Geral

Integrar um dashboard de analytics do Instagram dentro do módulo de Marketing existente, como uma nova aba "Instagram" ao lado de "Nutrição de Funil" e "Campanhas". O dashboard consumirá a Instagram Graph API via uma backend function (para proteger o token), exibindo métricas de perfil, engajamento e posts.

## Arquitetura

```text
┌─────────────────────────────────────────┐
│  Marketing Page (tabs)                  │
│  ┌──────────┬───────────┬─────────────┐ │
│  │ Nutrição │ Instagram │  Campanhas  │ │
│  └──────────┴───────────┴─────────────┘ │
│                                         │
│  Instagram tab:                         │
│  ┌─ ProfileCard ─┬─ MetricCards (3x) ─┐ │
│  ├─ EngagementChart ─┬─ MediaPieChart ┤ │
│  ├─ PostsGrid (9 posts) ─────────────┤ │
│  └────────────────────────────────────┘ │
└─────────────────────────────────────────┘

Frontend → Edge Function (proxy) → Instagram Graph API
              (token stored as secret)
```

## Segurança

O token do Instagram **não será exposto no frontend**. Será armazenado como secret no backend e uma edge function fará o proxy das chamadas à API.

## Implementação

### 1. Armazenar secrets
- Solicitar ao usuário os valores de `IG_TOKEN` e `IG_USER_ID` via ferramenta de secrets

### 2. Edge Function: `instagram-proxy`
- Rota que recebe `action` (profile, posts) como query param
- Faz fetch à Instagram Graph API v21.0 usando os secrets
- Retorna JSON ao frontend

### 3. Novos componentes em `src/components/marketing/instagram/`
- **InstagramDashboard.tsx** — componente principal com hook de dados, layout grid
- **IGProfileCard.tsx** — foto, username, bio, seguidores, posts count
- **IGMetricCard.tsx** — card reutilizável para métricas (curtidas, comentários, engajamento médio)
- **IGEngagementChart.tsx** — gráfico de barras (recharts) com curtidas/comentários dos últimos 10 posts
- **IGMediaTypeChart.tsx** — gráfico de pizza por tipo de mídia (imagem/vídeo/carrossel)
- **IGPostsGrid.tsx** + **IGPostCard.tsx** — grid 3 colunas com overlay hover mostrando métricas

### 4. Atualizar `Marketing.tsx`
- Adicionar terceira aba "Instagram" com ícone do lucide
- Renderizar `InstagramDashboard` com `forceMount`

### 5. Estilo
- Seguir o tema escuro descrito no prompt (glassmorphism `bg-white/5 border-white/10`) dentro dos cards do dashboard
- Gradiente verde-azulado (#00C896 → #0097B2) como accent
- Skeleton loading durante fetch
- Responsivo com grids adaptáveis

### Dependências
- Todas já instaladas (recharts, lucide-react, etc.)
- Fontes DM Sans / JetBrains Mono: adicionar via index.html

