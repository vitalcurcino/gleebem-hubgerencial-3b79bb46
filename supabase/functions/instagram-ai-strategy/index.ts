import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const { action, profile, metrics, formatAnalysis, bestFormat, bestDay, bestHour, topTopics } = await req.json();

    const systemPrompt = `Você é um estrategista de marketing de conteúdo B2B especializado em empresas de saúde digital.
A Gleebem é uma plataforma B2B de saúde digital que usa o Instagram para gerar leads corporativos e construir autoridade de marca no mercado empresarial brasileiro.
Responda sempre em português, de forma direta e acionável. Seja específico, não genérico. Use formatação markdown.`;

    let userPrompt = "";

    const baseContext = `PERFIL: @${profile?.username || "gleebem"} | ${profile?.followers_count || 0} seguidores | ${profile?.media_count || 0} posts totais
PERÍODO ANALISADO: últimos ${metrics?.postCount || 0} posts

MÉTRICAS GERAIS:
- Total de curtidas: ${metrics?.totalLikes || 0}
- Total de comentários: ${metrics?.totalComments || 0}
- Taxa de engajamento: ${metrics?.avgEngagement || 0}%
- Engajamento médio por post: ${Math.round(((metrics?.totalLikes || 0) + (metrics?.totalComments || 0)) / Math.max(metrics?.postCount || 1, 1))}

PERFORMANCE POR FORMATO:
${(formatAnalysis || []).map((f: any) => `- ${f.label}: ${f.count} posts, média ${f.avgLikes} curtidas, ${f.avgComments} comentários`).join("\n")}

MELHOR DIA: ${bestDay?.day || "N/A"} (média ${Math.round(bestDay?.avg || 0)} engajamentos)
MELHOR HORÁRIO: ${bestHour?.hour ?? "N/A"}h (média ${Math.round(bestHour?.avg || 0)} engajamentos)

TOP TEMAS POR ENGAJAMENTO:
${(topTopics || []).map((t: any) => `- "${t.word}": aparece em ${t.count} posts, média ${Math.round(t.avgEngagement)} engajamentos`).join("\n")}`;

    switch (action) {
      case "analysis":
        userPrompt = `${baseContext}

Com base nesses dados reais, forneça:
1. **3 insights principais** sobre o que está funcionando ou não
2. **3 recomendações táticas** para aumentar geração de leads B2B
3. **1 alerta** sobre algo que precisa de atenção imediata`;
        break;

      case "pauta":
        userPrompt = `Com base nos dados do Instagram da Gleebem:

- Melhor formato: ${bestFormat?.label || "N/A"} (${bestFormat?.avgEngagement || 0} engaj. médio)
- Melhor dia: ${bestDay?.day || "N/A"} às ${bestHour?.hour ?? "N/A"}h
- Temas que mais engajam: ${(topTopics || []).slice(0, 3).map((t: any) => t.word).join(", ")}
- Taxa de engajamento atual: ${metrics?.avgEngagement || 0}%
- Seguidores: ${profile?.followers_count || 0}

Crie uma pauta de conteúdo para os próximos 7 dias com exatamente 4 posts.

Para cada post, forneça:
- Dia e horário ideal
- Formato recomendado (Vídeo/Carrossel/Imagem)
- Tema/assunto específico para uma empresa B2B de saúde digital
- Gancho de abertura (primeira frase/frame que prende atenção)
- Objetivo do post (autoridade / geração de lead / engajamento)
- 5 hashtags relevantes para B2B saúde

Seja específico para o contexto da Gleebem. Não seja genérico.`;
        break;

      case "report":
        userPrompt = `Escreva um relatório executivo mensal do Instagram da Gleebem para apresentar à diretoria.

${baseContext}

Escreva em tom executivo, com:
1. Resumo de performance (3 linhas)
2. Destaques positivos
3. Pontos de melhoria
4. Recomendações para o próximo mês
5. Meta sugerida para o próximo mês

Máximo 400 palavras. Português formal.`;
        break;

      default:
        return new Response(JSON.stringify({ error: "Invalid action" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
    }

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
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
      const body = await response.text();
      console.error("AI gateway error:", status, body);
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
