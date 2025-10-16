// /webhooks/gleebem-rfms
// Teste de rota webhook simples

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Log da requisição
    console.log(`[webhooks-gleebem-rfms] ${req.method} request received`);

    // Apenas aceita POST
    if (req.method !== "POST") {
      return new Response(
        JSON.stringify({ ok: false, error: "Method not allowed" }), 
        { status: 405, headers: { ...corsHeaders, "content-type": "application/json" } }
      );
    }

    // Tenta ler o body JSON (opcional)
    const body = await req.json().catch(() => ({}));
    console.log('[webhooks-gleebem-rfms] Payload recebido:', body);

    // Retorna sucesso
    return new Response(
      JSON.stringify({ ok: true }), 
      { status: 200, headers: { ...corsHeaders, "content-type": "application/json" } }
    );
  } catch (error) {
    console.error('[webhooks-gleebem-rfms] Erro:', error);
    return new Response(
      JSON.stringify({ ok: false, error: "Internal server error" }), 
      { status: 500, headers: { ...corsHeaders, "content-type": "application/json" } }
    );
  }
});
