import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  // CORS preflight
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const N8N_WEBHOOK_URL = Deno.env.get("N8N_WEBHOOK_URL");
    if (!N8N_WEBHOOK_URL) {
      return new Response(JSON.stringify({ ok: false, error: "Missing N8N_WEBHOOK_URL env" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // >>> PEGA MULTIPART DO CLIENTE (arquivo de verdade, não URL)
    const inForm = await req.formData();
    const payload = inForm.get("payload");
    const main = inForm.get("file") as File | null;
    const cancel = inForm.get("cancellation_file") as File | null;

    if (!payload || typeof payload !== "string") {
      return new Response(JSON.stringify({ ok: false, error: "Missing payload string in multipart" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // >>> REENCAMINHA AO n8n EM MULTIPART
    const outForm = new FormData();
    outForm.append("payload", payload);
    if (main) outForm.append("file", main, main.name || "upload.bin");
    if (cancel) outForm.append("cancellation_file", cancel, cancel.name || "cancel.bin");

    const out = await fetch(N8N_WEBHOOK_URL, { method: "POST", body: outForm });
    const txt = await out.text().catch(() => "");
    if (!out.ok) {
      return new Response(
        JSON.stringify({ ok: false, error: `n8n responded ${out.status}`, details: txt.slice(0, 4000) }),
        { status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    return new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    return new Response(JSON.stringify({ ok: false, error: e?.message || String(e) }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
