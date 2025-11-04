import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3';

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
    // Verify authentication
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      console.error('Missing Authorization header');
      return new Response(JSON.stringify({ ok: false, error: 'Unauthorized: Missing authentication' }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? ''
    );

    const { data: { user }, error: authError } = await supabase.auth.getUser(
      authHeader.replace('Bearer ', '')
    );

    if (authError || !user) {
      console.error('Invalid authentication token:', authError?.message);
      return new Response(JSON.stringify({ ok: false, error: 'Unauthorized: Invalid token' }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    console.log('Authenticated user:', user.id);
    const N8N_WEBHOOK_URL = Deno.env.get("N8N_WEBHOOK_URL");
    if (!N8N_WEBHOOK_URL) {
      return new Response(JSON.stringify({ ok: false, error: "Missing N8N_WEBHOOK_URL env" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // >>> PEGA MULTIPART DO CLIENTE (arquivo de verdade, não URL)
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
      console.error('Payload too large:', payloadStr.length)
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
      console.error('Invalid JSON payload:', parseError)
      return new Response(JSON.stringify({ ok: false, error: "Invalid JSON in payload" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Validate required fields based on registration form
    const requiredFields = ['desiredAction', 'registrationType'];
    const missingFields = requiredFields.filter(field => !payload[field]);
    
    if (missingFields.length > 0) {
      console.error('Missing required fields:', missingFields)
      return new Response(JSON.stringify({ 
        ok: false, 
        error: `Missing required fields: ${missingFields.join(', ')}` 
      }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Sanitize string fields to prevent injection
    const sanitizeString = (str: string): string => {
      if (typeof str !== 'string') return str;
      return str.replace(/[<>]/g, '').trim().substring(0, 1000);
    };

    // Sanitize payload fields
    if (payload.company?.name) payload.company.name = sanitizeString(payload.company.name);
    if (payload.company?.cnpj) payload.company.cnpj = sanitizeString(payload.company.cnpj);
    if (payload.company?.phone) payload.company.phone = sanitizeString(payload.company.phone);
    if (payload.individual?.name) payload.individual.name = sanitizeString(payload.individual.name);
    if (payload.individual?.cpf) payload.individual.cpf = sanitizeString(payload.individual.cpf);
    if (payload.individual?.email) payload.individual.email = sanitizeString(payload.individual.email);

    // Validate file sizes (max 10MB per file)
    const maxFileSize = 10 * 1024 * 1024;
    if (main && main.size > maxFileSize) {
      console.error('Main file too large:', main.size)
      return new Response(JSON.stringify({ ok: false, error: "File exceeds 10MB limit" }), {
        status: 413,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (cancel && cancel.size > maxFileSize) {
      console.error('Cancellation file too large:', cancel.size)
      return new Response(JSON.stringify({ ok: false, error: "Cancellation file exceeds 10MB limit" }), {
        status: 413,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    console.log('Payload validated successfully')

    // >>> REENCAMINHA AO n8n EM MULTIPART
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
  } catch (e) {
    return new Response(JSON.stringify({ ok: false, error: e?.message || String(e) }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
