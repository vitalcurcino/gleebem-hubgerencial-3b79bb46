import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface RequestBody {
  formData: Record<string, any>;
  fileUrl?: string;
}

async function sendToN8n(webhookUrl: string, payload: RequestBody): Promise<Response> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 15000); // 15 seconds timeout

  try {
    console.log('📡 Connecting to n8n webhook...');
    
    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    clearTimeout(timeoutId);
    
    console.log('📨 n8n responded with status:', response.status);
    
    if (!response.ok) {
      const errorText = await response.text().catch(() => 'No response body');
      console.error('❌ n8n error response:', errorText);
      throw new Error(`n8n webhook responded with status: ${response.status}`);
    }

    console.log('✅ n8n accepted the data');
    return response;
  } catch (error) {
    clearTimeout(timeoutId);
    if (error.name === 'AbortError') {
      throw new Error('Request timeout after 15 seconds');
    }
    throw error;
  }
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Get n8n webhook URL from secrets
    const webhookUrl = Deno.env.get('N8N_WEBHOOK_URL');
    
    if (!webhookUrl) {
      console.error('❌ N8N_WEBHOOK_URL not configured');
      return new Response(
        JSON.stringify({ ok: false, error: 'Webhook URL not configured' }),
        {
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    // Validate webhook URL
    try {
      new URL(webhookUrl);
    } catch (e) {
      console.error('❌ Invalid N8N_WEBHOOK_URL:', webhookUrl);
      return new Response(
        JSON.stringify({ ok: false, error: 'Invalid webhook URL configured' }),
        {
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    // Parse request body
    const body: RequestBody = await req.json();

    if (!body.formData) {
      console.error('❌ Missing formData in request');
      return new Response(
        JSON.stringify({ ok: false, error: 'Missing formData in request body' }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    console.log('📤 Sending to n8n webhook:', webhookUrl.substring(0, 30) + '...');
    console.log('📦 Payload:', { 
      hasFormData: !!body.formData, 
      hasFileUrl: !!body.fileUrl 
    });

    // Try sending to n8n with retry
    let lastError: Error | null = null;
    
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        const response = await sendToN8n(webhookUrl, body);
        const responseData = await response.json().catch(() => ({}));
        
        console.log('✅ Successfully sent to n8n on attempt', attempt);
        
        return new Response(
          JSON.stringify({ ok: true, data: responseData }),
          {
            status: 200,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          }
        );
      } catch (error) {
        lastError = error as Error;
        console.error(`❌ Attempt ${attempt} failed:`, error.message);
        
        if (attempt < 2) {
          console.log('🔄 Retrying in 1 second...');
          await new Promise(resolve => setTimeout(resolve, 1000));
        }
      }
    }

    // All attempts failed
    console.error('❌ All retry attempts failed:', lastError?.message);
    
    // Provide more specific error message
    let errorMessage = lastError?.message || 'Failed to send data to n8n';
    let statusCode = 500;
    
    if (errorMessage.includes('404')) {
      errorMessage = 'Webhook n8n não encontrado (404). Verifique se a URL do webhook está correta e ativa no n8n.';
      statusCode = 404;
    } else if (errorMessage.includes('timeout') || errorMessage.includes('abort')) {
      errorMessage = 'Timeout ao conectar com n8n. Verifique se o webhook está acessível.';
      statusCode = 504;
    }
    
    return new Response(
      JSON.stringify({ 
        ok: false, 
        error: errorMessage
      }),
      {
        status: statusCode,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );

  } catch (error) {
    console.error('❌ Critical error in forward-to-n8n function:', error);
    return new Response(
      JSON.stringify({ 
        ok: false, 
        error: error instanceof Error ? error.message : 'Internal server error'
      }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});
