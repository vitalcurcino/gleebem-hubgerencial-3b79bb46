import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface RequestBody {
  formData: Record<string, any>;
  fileUrl?: string;
  cancellationFileUrl?: string;
  fileMeta?: { name?: string; type?: string };
  cancellationFileMeta?: { name?: string; type?: string };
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

    console.log('📤 Preparing multipart/form-data for n8n webhook:', webhookUrl.substring(0, 30) + '...');
    console.log('📦 Payload:', { 
      hasFormData: !!body.formData, 
      hasFileUrl: !!body.fileUrl,
      hasCancellationFileUrl: !!body.cancellationFileUrl
    });

    // Create FormData for multipart upload
    const formData = new FormData();

    // Helper function to download and attach file
    const attachFile = async (url: string, fieldName: string, meta?: { name?: string; type?: string }) => {
      try {
        console.log(`📥 Downloading file from: ${url.substring(0, 50)}...`);
        const fileResponse = await fetch(url);
        
        if (!fileResponse.ok) {
          throw new Error(`Failed to download file: ${fileResponse.status} ${fileResponse.statusText}`);
        }

        const arrayBuffer = await fileResponse.arrayBuffer();
        const contentType = meta?.type || fileResponse.headers.get('content-type') || 'application/octet-stream';
        
        // Extract filename from URL or use metadata
        let filename = meta?.name;
        if (!filename) {
          const urlPath = new URL(url).pathname;
          filename = urlPath.split('/').pop() || 'upload.bin';
        }

        console.log(`✅ File downloaded: ${filename} (${arrayBuffer.byteLength} bytes, type: ${contentType})`);
        
        const blob = new Blob([arrayBuffer], { type: contentType });
        formData.append(fieldName, blob, filename);
      } catch (error) {
        console.error(`❌ Error downloading file from ${url}:`, error);
        throw error;
      }
    };

    // Download and attach main file if exists
    if (body.fileUrl) {
      await attachFile(body.fileUrl, 'file', body.fileMeta);
    }

    // Download and attach cancellation file if exists
    if (body.cancellationFileUrl) {
      await attachFile(body.cancellationFileUrl, 'cancellation_file', body.cancellationFileMeta);
    }

    // Add form data as JSON payload
    formData.append('payload', JSON.stringify(body.formData));

    console.log('📡 Sending multipart data to n8n...');

    // Send to n8n with retry
    let lastError: Error | null = null;
    
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 30000); // 30 seconds timeout for file uploads

        const response = await fetch(webhookUrl, {
          method: 'POST',
          body: formData,
          // Do NOT set Content-Type header - let FormData set it with boundary
          signal: controller.signal,
        });

        clearTimeout(timeoutId);
        
        console.log('📨 n8n responded with status:', response.status);
        
        if (!response.ok) {
          const errorText = await response.text().catch(() => 'No response body');
          console.error('❌ n8n error response:', errorText);
          
          if (response.status === 404) {
            return new Response(
              JSON.stringify({ 
                ok: false, 
                error: 'Webhook n8n não encontrado (404). Verifique se a URL do webhook está correta e ativa no n8n.',
                details: errorText.slice(0, 500)
              }),
              {
                status: 404,
                headers: { ...corsHeaders, 'Content-Type': 'application/json' },
              }
            );
          }
          
          throw new Error(`n8n webhook responded with status: ${response.status}`);
        }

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
    
    let errorMessage = lastError?.message || 'Failed to send data to n8n';
    let statusCode = 500;
    
    if (errorMessage.includes('timeout') || errorMessage.includes('abort')) {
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
