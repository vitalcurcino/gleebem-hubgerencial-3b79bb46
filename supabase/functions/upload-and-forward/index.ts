import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.38.0";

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

    // Get environment variables
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    const n8nWebhookUrl = Deno.env.get('N8N_WEBHOOK_URL');

    if (!supabaseUrl || !supabaseServiceKey) {
      console.error('❌ Missing Supabase configuration');
      return new Response(
        JSON.stringify({ ok: false, error: 'Missing Supabase configuration' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (!n8nWebhookUrl) {
      console.error('❌ Missing N8N_WEBHOOK_URL');
      return new Response(
        JSON.stringify({ ok: false, error: 'Missing N8N_WEBHOOK_URL configuration' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Create Supabase client with service role key
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Parse multipart form data
    const formData = await req.formData();
    const payloadString = formData.get('payload') as string;
    const mainFile = formData.get('file') as File | null;
    const cancelFile = formData.get('cancellation_file') as File | null;

    if (!payloadString) {
      console.error('❌ Missing payload in request');
      return new Response(
        JSON.stringify({ ok: false, error: 'Missing payload in request' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const payload = JSON.parse(payloadString);
    console.log('📦 Payload received:', { hasMainFile: !!mainFile, hasCancelFile: !!cancelFile });

    // Ensure bucket exists
    const bucketName = 'registration-files';
    const { data: buckets } = await supabase.storage.listBuckets();
    const bucketExists = buckets?.some(b => b.name === bucketName);

    if (!bucketExists) {
      console.log('🪣 Creating bucket:', bucketName);
      const { error: bucketError } = await supabase.storage.createBucket(bucketName, {
        public: false,
        fileSizeLimit: 52428800, // 50MB
      });
      
      if (bucketError) {
        console.error('❌ Failed to create bucket:', bucketError);
        return new Response(
          JSON.stringify({ ok: false, error: `Failed to create bucket: ${bucketError.message}` }),
          { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
    }

    // Helper to upload file
    const uploadFile = async (file: File): Promise<string> => {
      const today = new Date().toISOString().split('T')[0];
      const ext = file.name.split('.').pop() || 'bin';
      const fileName = `anon/${today}/${crypto.randomUUID()}.${ext}`;

      console.log(`📤 Uploading file: ${fileName} (${file.size} bytes)`);

      const arrayBuffer = await file.arrayBuffer();
      const { data, error } = await supabase.storage
        .from(bucketName)
        .upload(fileName, arrayBuffer, {
          contentType: file.type || 'application/octet-stream',
          upsert: false,
        });

      if (error) {
        console.error('❌ Upload failed:', error);
        throw new Error(`Upload failed: ${error.message}`);
      }

      // Generate signed URL (24 hours)
      const { data: signedData, error: signedError } = await supabase.storage
        .from(bucketName)
        .createSignedUrl(fileName, 86400);

      if (signedError) {
        console.error('❌ Failed to create signed URL:', signedError);
        throw new Error(`Failed to create signed URL: ${signedError.message}`);
      }

      console.log(`✅ File uploaded successfully: ${fileName}`);
      return signedData.signedUrl;
    };

    // Upload files and get signed URLs
    let fileUrl: string | undefined;
    let cancellationFileUrl: string | undefined;

    if (mainFile) {
      fileUrl = await uploadFile(mainFile);
    }

    if (cancelFile) {
      cancellationFileUrl = await uploadFile(cancelFile);
    }

    // Forward to n8n as multipart
    console.log('📡 Forwarding to n8n webhook...');
    const n8nFormData = new FormData();
    n8nFormData.append('payload', JSON.stringify(payload));

    if (mainFile) {
      const mainFileBuffer = await mainFile.arrayBuffer();
      n8nFormData.append('file', new Blob([mainFileBuffer], { type: mainFile.type }), mainFile.name);
    }

    if (cancelFile) {
      const cancelFileBuffer = await cancelFile.arrayBuffer();
      n8nFormData.append('cancellation_file', new Blob([cancelFileBuffer], { type: cancelFile.type }), cancelFile.name);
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

    console.log('✅ Successfully processed and forwarded to n8n');

    return new Response(
      JSON.stringify({ 
        ok: true,
        fileUrl,
        cancellationFileUrl
      }),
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
