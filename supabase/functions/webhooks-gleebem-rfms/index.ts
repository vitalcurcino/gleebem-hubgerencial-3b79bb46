// /webhooks/gleebem-rfms
// Deno/Edge Function

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const WEBHOOK_SECRET = Deno.env.get("RFMS_WEBHOOK_SECRET")!;
const db = createClient(SUPABASE_URL, SERVICE_KEY);

function toInt(v: unknown) { const n = Number(v); return Number.isFinite(n) ? Math.round(n) : null; }
function toFloat(v: unknown) { const n = Number(v); return Number.isFinite(n) ? n : null; }
function bad(msg: string, code = 400) { return new Response(JSON.stringify({ ok:false, error: msg }), { status: code, headers: { "content-type": "application/json" } }); }
function ok(body: unknown) { return new Response(JSON.stringify(body), { status: 200, headers: { "content-type": "application/json" } }); }

Deno.serve(async (req) => {
  try {
    if (req.method !== "POST") return bad("Method not allowed", 405);

    const secret = req.headers.get("x-webhook-secret");
    if (!secret || secret !== WEBHOOK_SECRET) return bad("Unauthorized", 401);

    const body = await req.json().catch(() => null);
    if (!body || !Array.isArray(body.items) || !body.generated_at) return bad("Invalid payload");

    const source = String(body.source ?? "gleebem");
    const generated_at = new Date(String(body.generated_at)).toISOString();

    const rows = body.items.map((it: any) => ({
      source,
      generated_at,
      customer_id: String(it.customer_id ?? ""),
      recency_days: toInt(it.recency_days),
      frequency: toInt(it.frequency),
      monetary: toFloat(it.monetary),
      score: it.score == null ? null : String(it.score),
      segment: it.segment == null ? null : String(it.segment),
      raw: it.raw ?? it,
    })).filter(r => r.customer_id);

    if (!rows.length) return bad("No valid items");

    const { data, error } = await db
      .from("rfms_analyses")
      .upsert(rows, { onConflict: "customer_id,generated_at", ignoreDuplicates: false })
      .select();

    if (error) return bad(`DB error: ${error.message}`, 500);

    return ok({ ok: true, upserted: data?.length ?? 0 });
  } catch (e) {
    return bad("Unhandled error", 500);
  }
});
