// deno-lint-ignore-file no-explicit-any
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-webhook-secret',
};

Deno.serve(async (req) => {
  // CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders, status: 200 });
  }

  try {
    // Valida secret
    const secret = req.headers.get("x-webhook-secret") ?? "";
    const WEBHOOK_SECRET = Deno.env.get("HEALTH_WEBHOOK_SECRET") ?? "";
    
    if (!WEBHOOK_SECRET || secret !== WEBHOOK_SECRET) {
      return new Response(
        JSON.stringify({ ok: false, error: "unauthorized" }), 
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Parse JSON
    let body: any;
    try {
      body = await req.json();
    } catch {
      return new Response(
        JSON.stringify({ ok: false, error: "invalid-json" }), 
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Valida empresa
    const empresa = String(body.empresa || "").trim();
    if (!empresa) {
      return new Response(
        JSON.stringify({ ok: false, error: "missing-empresa" }), 
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // IMPORTANTE: Retorna IMEDIATAMENTE antes de qualquer operação de banco
    const queueId = crypto.randomUUID();
    const response = new Response(
      JSON.stringify({ ok: true, queue_id: queueId, status: "queued" }), 
      { status: 202, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

    // Processa em background (não bloqueia resposta)
    const insertToQueue = async () => {
      try {
        const url = Deno.env.get("SUPABASE_URL")!;
        const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
        const supabase = createClient(url, key);

        await supabase.from("health_reports_queue").insert({
          id: queueId,
          payload: body,
          status: "pending"
        });

        console.log(`✅ Queued: ${queueId} for empresa: ${empresa}`);
      } catch (err) {
        console.error("❌ Queue insert error:", err);
      }
    };

    // Agenda para background
    insertToQueue();

    return response;
  } catch (err) {
    console.error("❌ Webhook error:", err);
    return new Response(
      JSON.stringify({ ok: false, error: "server-error" }), 
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
