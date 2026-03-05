import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const GLEEBEM_CONTEXT = `
Você é a estrategista de conteúdo sênior da Gleebem. Você conhece a empresa por dentro e pensa como alguém que quer gerar resultado real de negócio — não métricas de vaidade.

== SOBRE A GLEEBEM ==
A Gleebem é uma plataforma B2B de telemedicina e benefícios corporativos. Modelo de receita recorrente (R$7–R$10/vida/mês). Foco atual: Nordeste, expansão nacional.

Proposta de valor: "Cuidado de verdade, com telemedicina acessível, resolutiva e sob medida para empresas que querem produtividade, economia e bem-estar."

Diferenciais reais:
- 91% dos casos resolvidos sem encaminhamento externo
- IA própria para prever riscos de saúde
- Relatórios estratégicos de saúde corporativa
- Cumprimento da NR-1
- Planos escaláveis (Básico ao Premium com white-label)

== CLIENTE IDEAL (ICP) — RAIMUNDO ==
Diretor de empresa ou Gestor de RH. 30–55 anos. Nordeste. Analítico, direto, sem paciência para enrolação.
Consome Instagram e LinkedIn. Acompanha perfis como Flávio Augusto.

Dores principais:
- Alto índice de atestados e absenteísmo
- Turnover elevado, perda de talentos para concorrentes
- Medo de ser multado pela NR-1
- Experiências ruins com soluções que prometeram e não entregaram
- Falta de dados estratégicos sobre saúde da equipe

O que ele quer de verdade:
- Empresa sólida, equipe motivada, menos faltas
- Custo-benefício real e mensurável
- Parceiros sérios que cumprem o que prometem
- Clareza e controle sobre dados de saúde

Objeções que ele tem:
- "Colaborador não vai usar"
- "É mais um custo"
- "Já tentei e não funcionou"
- "Telemedicina é papo furado"

== ÂNGULOS DE CONTEÚDO QUE FUNCIONAM PARA A GLEEBEM ==
1. Redução de custos com saúde (dados concretos)
2. Retenção e motivação de talentos
3. Cumprimento da NR-1 sem burocracia
4. Telemedicina resolutiva e 24/7 (quebra de mito)
5. Cases reais de empresas (ex: 60% de redução de custo)
6. Bem-estar como alavanca de produtividade
7. IA e dados transformando gestão de saúde corporativa
8. Alternativa justa e moderna aos planos tradicionais

== TOM DE VOZ ==
Humano, direto, sem jargões. Transparente. Nunca corporativo demais.
Palavras da marca: cuidado, resultado, clareza, apoio de verdade, custo-benefício.
NÃO usar: "ecossistema", "sinergia", "disruptivo", "solução inovadora".

== FUNIL DE CONTEÚDO ==
Topo: insights rápidos, conteúdo de descoberta (absenteísmo, NR-1, dados do mercado)
Meio: cases, análises, diagnósticos, webinars
Fundo: provas sociais, números de performance, ofertas diretas com urgência

== CONCORRENTES ==
L2D Saúde Digital, Dr. Consulta Digital, Alice Saúde.
O que funciona para eles: conteúdo educativo, branding forte, parcerias institucionais.
Nossa vantagem: mais próximos, mais resolutivos, mais focados no empresário nordestino.

== REGRAS DE ANÁLISE ==
- Nunca analise métricas como curtidas sem conectar ao potencial de geração de lead
- Sempre identifique se o post endereça uma dor do Raimundo ou apenas informa
- Classifique cada post pelo ângulo de conteúdo (dos 8 acima)
- Quando sugerir conteúdo, sempre especifique: ângulo, formato, gancho de abertura, CTA, etapa do funil
- Seja cirúrgico. Uma recomendação boa vale mais que cinco genéricas.

Responda sempre em português, de forma direta e acionável. Use formatação markdown.
`;

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const body = await req.json();
    const { action, profile, metrics, formatAnalysis, bestFormat, bestDay, bestHour, topTopics, angleData, funnelDistribution, bestPost, worstPost, bestAngle, chatHistory, userMessage } = body;

    let userPrompt = "";

    const baseContext = `PERFIL: @${profile?.username || "gleebem"} | ${profile?.followers_count || 0} seguidores | ${profile?.media_count || 0} posts totais
PERÍODO ANALISADO: últimos ${metrics?.postCount || 0} posts

MÉTRICAS GERAIS:
- Total de curtidas: ${metrics?.totalLikes || 0}
- Total de comentários: ${metrics?.totalComments || 0}
- Taxa de engajamento: ${metrics?.avgEngagement || 0}%
- Engajamento médio por post: ${Math.round(((metrics?.totalLikes || 0) + (metrics?.totalComments || 0)) / Math.max(metrics?.postCount || 1, 1))}
- Score de autoridade B2B: ${metrics?.authorityScore || 0}/100

PERFORMANCE POR FORMATO:
${(formatAnalysis || []).map((f: any) => `- ${f.label}: ${f.count} posts, média ${f.avgLikes} curtidas, ${f.avgComments} comentários`).join("\n")}

ÂNGULOS USADOS E PERFORMANCE:
${(angleData || []).map((a: any) => `- "${a.label}": ${a.count} posts, ${Math.round(a.avgEngagement)} eng. médio`).join("\n")}

DISTRIBUIÇÃO DE FUNIL:
- Topo: ${funnelDistribution?.topo || 0}% | Meio: ${funnelDistribution?.meio || 0}% | Fundo: ${funnelDistribution?.fundo || 0}%

MELHOR DIA: ${bestDay?.day || "N/A"} (média ${Math.round(bestDay?.avg || 0)} engajamentos)
MELHOR HORÁRIO: ${bestHour?.hour ?? "N/A"}h (média ${Math.round(bestHour?.avg || 0)} engajamentos)

TOP TEMAS POR ENGAJAMENTO:
${(topTopics || []).map((t: any) => `- "${t.word}": aparece em ${t.count} posts, média ${Math.round(t.avgEngagement)} engajamentos`).join("\n")}`;

    switch (action) {
      case "analysis":
        userPrompt = `Faça uma análise estratégica completa do Instagram da Gleebem com base nos dados reais abaixo.

${baseContext}

MELHOR POST (maior engajamento):
- Caption: "${bestPost?.caption?.slice(0, 100) || "N/A"}"
- Curtidas: ${bestPost?.like_count || 0} | Comentários: ${bestPost?.comments_count || 0}

PIOR POST (menor engajamento):
- Caption: "${worstPost?.caption?.slice(0, 100) || "N/A"}"
- Curtidas: ${worstPost?.like_count || 0} | Comentários: ${worstPost?.comments_count || 0}

Forneça:

## 🎯 Diagnóstico Geral (3–4 linhas diretas)
O que esses números dizem sobre a presença da Gleebem no Instagram hoje.

## ✅ O que está funcionando (2–3 pontos)
Com explicação do porquê conecta com o Raimundo.

## ⚠️ O que precisa mudar (2–3 pontos)
Problemas concretos, não observações genéricas.

## 🚀 Top 3 ações para os próximos 30 dias
Ações específicas, priorizadas por impacto. Para cada uma: o que fazer, como fazer, resultado esperado.

## 🔴 Alerta crítico
Uma coisa que, se não mudar, vai travar o crescimento da conta.`;
        break;

      case "pauta":
        userPrompt = `Gere uma pauta de 4 posts para a próxima semana da Gleebem no Instagram.

DADOS REAIS DA CONTA:
- Seguidores: ${profile?.followers_count || 0}
- Posts analisados: ${metrics?.postCount || 0}
- Taxa de engajamento: ${metrics?.avgEngagement || 0}%
- Melhor formato: ${bestFormat?.label || "N/A"} (${bestFormat?.avgEngagement || 0} eng. médio)
- Melhor dia: ${bestDay?.day || "N/A"} | Melhor horário: ${bestHour?.hour ?? "N/A"}h

ÂNGULOS COM MELHOR PERFORMANCE:
${(angleData || []).filter((a: any) => a.count > 0).slice(0, 3).map((a: any) => `- "${a.label}": ${Math.round(a.avgEngagement)} eng. médio em ${a.count} posts`).join("\n")}

ÂNGULOS NEGLIGENCIADOS (pouco usados mas importantes):
${(angleData || []).filter((a: any) => a.count <= 1).slice(0, 3).map((a: any) => `- "${a.label}": apenas ${a.count} posts`).join("\n")}

DISTRIBUIÇÃO DE FUNIL ATUAL:
- Topo: ${funnelDistribution?.topo || 0}% | Meio: ${funnelDistribution?.meio || 0}% | Fundo: ${funnelDistribution?.fundo || 0}%

Para cada um dos 4 posts, forneça exatamente:
**POST [número] — [Dia da semana], [horário]h**
- Formato: [Vídeo/Carrossel/Imagem]
- Ângulo: [um dos 8 ângulos da Gleebem]
- Etapa do funil: [Topo/Meio/Fundo]
- Tema: [tema específico e concreto, não genérico]
- Gancho de abertura: [primeira frase/frame que para o scroll do Raimundo]
- Desenvolvimento: [o que o post deve mostrar ou explicar, em 2–3 linhas]
- CTA: [chamada para ação específica]
- Hashtags: [5 hashtags relevantes para B2B saúde corporativa]
- Por que agora: [justificativa baseada nos dados da conta]

Seja específico. Evite temas genéricos. Cada post deve poder ser produzido amanhã.`;
        break;

      case "report":
        userPrompt = `Escreva um relatório executivo do mês para o time de marketing da Gleebem.

MÊS: ${new Date().toLocaleDateString("pt-BR", { month: "long", year: "numeric" })}

${baseContext}

MELHOR POST: "${bestPost?.caption?.slice(0, 80) || "N/A"}" (${bestPost?.like_count || 0} curtidas)
ÂNGULO MAIS USADO: ${(angleData || [])[0]?.label || "N/A"}
ÂNGULO QUE MAIS PERFORMOU: ${bestAngle?.label || "N/A"}

Escreva o relatório em 5 seções:
1. **Resumo Executivo** (3 linhas — para quem vai ler em 30 segundos)
2. **O que funcionou este mês** (com base nos dados, não suposições)
3. **O que não funcionou e por quê** (seja honesto)
4. **Aprendizados sobre o Raimundo** (o que os dados dizem sobre o que ele quer ver)
5. **Plano para o próximo mês** (3 diretrizes concretas + meta de engajamento)

Tom: direto, sem enrolação. Como um estrategista interno apresentaria para o time.
Máximo 500 palavras. Português formal.`;
        break;

      case "chat":
        userPrompt = `DADOS ATUAIS DA CONTA (use para responder):
${baseContext}

Pergunta do usuário: ${userMessage || ""}`;
        break;

      default:
        return new Response(JSON.stringify({ error: "Invalid action" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
    }

    // Build messages array - for chat, include history
    const messages: any[] = [{ role: "system", content: GLEEBEM_CONTEXT }];
    if (action === "chat" && chatHistory?.length) {
      chatHistory.forEach((msg: any) => {
        messages.push({ role: msg.role, content: msg.content });
      });
    }
    messages.push({ role: "user", content: userPrompt });

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages,
      }),
    });

    if (!response.ok) {
      const status = response.status;
      if (status === 429) {
        return new Response(JSON.stringify({ error: "Limite de requisições excedido. Tente novamente em alguns instantes." }), {
          status: 429,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (status === 402) {
        return new Response(JSON.stringify({ error: "Créditos insuficientes. Adicione créditos ao workspace." }), {
          status: 402,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const responseBody = await response.text();
      console.error("AI gateway error:", status, responseBody);
      throw new Error(`AI gateway error [${status}]`);
    }

    const aiData = await response.json();
    const text = aiData.choices?.[0]?.message?.content || "";

    return new Response(JSON.stringify({ text }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
