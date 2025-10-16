// /webhooks/gleebem-rfms
// Webhook para processar análises RFMS

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const WEBHOOK_SECRET = Deno.env.get("RFMS_WEBHOOK_SECRET")!;
const db = createClient(SUPABASE_URL, SERVICE_KEY);

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-webhook-secret',
};

function toInt(v: unknown) { 
  const n = Number(v); 
  return Number.isFinite(n) ? Math.round(n) : null; 
}

function toFloat(v: unknown) { 
  const n = Number(v); 
  return Number.isFinite(n) ? n : null; 
}

function bad(msg: string, code = 400) { 
  return new Response(
    JSON.stringify({ ok: false, error: msg }), 
    { status: code, headers: { ...corsHeaders, "content-type": "application/json" } }
  ); 
}

function ok(body: unknown) { 
  return new Response(
    JSON.stringify(body), 
    { status: 200, headers: { ...corsHeaders, "content-type": "application/json" } }
  ); 
}

Deno.serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    console.log(`[webhooks-gleebem-rfms] ${req.method} request received`);

    if (req.method !== "POST") return bad("Method not allowed", 405);

    const secret = req.headers.get("x-webhook-secret");
    if (!secret || secret !== WEBHOOK_SECRET) {
      console.log('[webhooks-gleebem-rfms] Unauthorized attempt');
      return bad("Unauthorized", 401);
    }

    const body = await req.json().catch(() => null);
    if (!body || !Array.isArray(body.items) || !body.generated_at) {
      console.log('[webhooks-gleebem-rfms] Invalid payload structure');
      return bad("Invalid payload");
    }

    const source = String(body.source ?? "gleebem");
    const generated_at = new Date(String(body.generated_at)).toISOString();

    const rows = body.items.map((it: any) => ({
      source,
      generated_at,
      customer_id: String(it.customer_id ?? ""),
      recency_days: toInt(it.recency_days),
      frequency: toInt(it.frequency),
      monetary: toFloat(it.monetary),
      sinistralidade: toFloat(it.sinistralidade),
      segment: it.segment == null ? null : String(it.segment),
      score: it.score == null ? null : String(it.score),
      score_total: toInt(it.score_total),
      prioridade: it.prioridade == null ? null : String(it.prioridade),
      recomendacao: it.recomendacao == null ? null : String(it.recomendacao),
      raw: it.raw ?? it,
    })).filter(r => r.customer_id);

    if (!rows.length) {
      console.log('[webhooks-gleebem-rfms] No valid items in payload');
      return bad("No valid items");
    }

    console.log(`[webhooks-gleebem-rfms] Processing ${rows.length} items`);

    const { data, error } = await db
      .from("rfms_analyses")
      .upsert(rows, { onConflict: "customer_id,generated_at", ignoreDuplicates: false })
      .select();

    if (error) {
      console.error('[webhooks-gleebem-rfms] DB error:', error);
      return bad(`DB error: ${error.message}`, 500);
    }

    console.log(`[webhooks-gleebem-rfms] Successfully upserted ${data?.length ?? 0} records`);
    return ok({ ok: true, upserted: data?.length ?? 0 });
  } catch (e) {
    console.error('[webhooks-gleebem-rfms] Unhandled error:', e);
    return bad("Unhandled error", 500);
  }
});
