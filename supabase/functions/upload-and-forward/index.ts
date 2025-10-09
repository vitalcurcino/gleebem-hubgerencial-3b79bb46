import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    console.log('📥 Received upload and forward request');

    const n8nWebhookUrl = Deno.env.get('N8N_WEBHOOK_URL');

    if (!n8nWebhookUrl) {
      console.error('❌ Missing N8N_WEBHOOK_URL');
      return new Response(
        JSON.stringify({ ok: false, error: 'Missing N8N_WEBHOOK_URL configuration' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Parse multipart form data from client
    const incomingFormData = await req.formData();
    const payloadString = incomingFormData.get('payload') as string;
    const mainFile = incomingFormData.get('file') as File | null;
    const cancelFile = incomingFormData.get('cancellation_file') as File | null;

    if (!payloadString || typeof payloadString !== 'string') {
      console.error('❌ Missing or invalid payload in request');
      return new Response(
        JSON.stringify({ ok: false, error: 'Missing payload string in multipart' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log('📦 Payload received:', { 
      hasMainFile: !!mainFile, 
      hasCancelFile: !!cancelFile,
      mainFileSize: mainFile?.size,
      cancelFileSize: cancelFile?.size
    });

    // Forward to n8n as multipart (no Storage involved)
    console.log('📡 Forwarding to n8n webhook...');
    const n8nFormData = new FormData();
    n8nFormData.append('payload', payloadString);

    if (mainFile) {
      n8nFormData.append('file', mainFile, mainFile.name || 'upload.bin');
      console.log(`📎 Attached main file: ${mainFile.name} (${mainFile.size} bytes)`);
    }

    if (cancelFile) {
      n8nFormData.append('cancellation_file', cancelFile, cancelFile.name || 'cancel.bin');
      console.log(`📎 Attached cancellation file: ${cancelFile.name} (${cancelFile.size} bytes)`);
    }

    const n8nResponse = await fetch(n8nWebhookUrl, {
      method: 'POST',
      body: n8nFormData,
    });

    const n8nText = await n8nResponse.text().catch(() => '');
    console.log('📨 n8n responded with status:', n8nResponse.status);

    if (!n8nResponse.ok) {
      console.error('❌ n8n error response:', n8nText.slice(0, 500));
      return new Response(
        JSON.stringify({ 
          ok: false, 
          error: `n8n responded ${n8nResponse.status}`,
          details: n8nText.slice(0, 4000)
        }),
        { status: 502, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log('✅ Successfully forwarded to n8n');

    return new Response(
      JSON.stringify({ ok: true }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('❌ Critical error:', error);
    return new Response(
      JSON.stringify({ 
        ok: false, 
        error: error instanceof Error ? error.message : String(error)
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
