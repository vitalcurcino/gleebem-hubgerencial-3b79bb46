import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { conversationText, type = "analyze" } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    let systemPrompt = "";
    
    if (type === "analyze") {
      systemPrompt = `Você é um especialista em vendas B2B de serviços de telemedicina e benefícios corporativos.

Analise a conversa de vendas fornecida e identifique:

1. **OBJEÇÕES IDENTIFICADAS**: Liste todas as objeções do cliente encontradas na conversa
2. **ANÁLISE DA ABORDAGEM**: Avalie como o vendedor respondeu (pontos fortes e fracos)
3. **SUGESTÕES DE MELHORIA**: Como o vendedor poderia ter respondido melhor
4. **PRÓXIMOS PASSOS**: Recomendações para avançar na negociação

Seja específico, prático e focado em resultados. Use exemplos concretos da conversa analisada.`;
    } else if (type === "counter") {
      systemPrompt = `Você é um especialista em vendas B2B de serviços de telemedicina e benefícios corporativos.

Forneça a melhor resposta para contornar a objeção apresentada. Inclua:

1. **RESPOSTA SUGERIDA**: Script completo que o vendedor pode usar
2. **FUNDAMENTO**: Por que essa abordagem funciona
3. **VARIAÇÕES**: 2-3 formas alternativas de responder
4. **CUIDADOS**: O que evitar ao usar essa resposta

Seja persuasivo, empático e focado em demonstrar valor.`;
    } else {
      systemPrompt = `Você é um especialista em vendas B2B de serviços de telemedicina e benefícios corporativos.

Ajude o vendedor com insights práticos e acionáveis sobre:
- Técnicas de vendas
- Contorno de objeções
- Fechamento de negócios
- Gestão de relacionamento com clientes

Seja específico e forneça exemplos concretos.`;
    }

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: conversationText },
        ],
        temperature: 0.7,
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: "Limite de requisições atingido. Tente novamente em alguns instantes." }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: "Créditos esgotados. Adicione mais créditos no workspace." }),
          { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      
      const errorText = await response.text();
      console.error("AI gateway error:", response.status, errorText);
      return new Response(
        JSON.stringify({ error: "Erro ao processar análise" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const data = await response.json();
    const analysis = data.choices[0].message.content;

    return new Response(
      JSON.stringify({ analysis }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Error in cic-analyze-objection:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
