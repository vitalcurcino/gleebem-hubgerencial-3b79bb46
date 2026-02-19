import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version",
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

    // Parse multipart form data
    const inForm = await req.formData();
    const payloadStr = inForm.get("payload");
    const main = inForm.get("file") as File | null;
    const cancel = inForm.get("cancellation_file") as File | null;

    if (!payloadStr || typeof payloadStr !== "string") {
      return new Response(JSON.stringify({ ok: false, error: "Missing payload string in multipart" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Validate payload size (max 1MB)
    if (payloadStr.length > 1024 * 1024) {
      console.error('Payload too large:', payloadStr.length);
      return new Response(JSON.stringify({ ok: false, error: "Payload exceeds 1MB limit" }), {
        status: 413,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Parse and validate JSON structure
    let payload: any;
    try {
      payload = JSON.parse(payloadStr);
    } catch (parseError) {
      console.error('Invalid JSON payload:', parseError);
      return new Response(JSON.stringify({ ok: false, error: "Invalid JSON in payload" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Validate file sizes (max 10MB per file)
    const maxFileSize = 10 * 1024 * 1024;
    if (main && main.size > maxFileSize) {
      console.error('Main file too large:', main.size);
      return new Response(JSON.stringify({ ok: false, error: "File exceeds 10MB limit" }), {
        status: 413,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (cancel && cancel.size > maxFileSize) {
      console.error('Cancellation file too large:', cancel.size);
      return new Response(JSON.stringify({ ok: false, error: "Cancellation file exceeds 10MB limit" }), {
        status: 413,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    console.log('Payload validated, forwarding to n8n...');

    // Sanitize string fields to prevent injection
    const sanitizeString = (str: string): string => {
      if (typeof str !== 'string') return str;
      return str.replace(/[<>]/g, '').trim().substring(0, 1000);
    };

    if (payload.company?.name) payload.company.name = sanitizeString(payload.company.name);
    if (payload.company?.cnpj) payload.company.cnpj = sanitizeString(payload.company.cnpj);

    // Forward to n8n in multipart
    const outForm = new FormData();
    outForm.append("payload", JSON.stringify(payload));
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
  } catch (e: any) {
    return new Response(JSON.stringify({ ok: false, error: e?.message || String(e) }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
