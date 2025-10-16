import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-webhook-secret',
};

interface RFMSItem {
  customer_id: string;
  recency_days: number;
  frequency: number;
  monetary: number;
  score?: string | null;
  segment?: string | null;
  raw?: any;
}

interface RFMSPayload {
  source: string;
  generated_at: string;
  items: RFMSItem[];
}

Deno.serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  // Only allow POST
  if (req.method !== 'POST') {
    return new Response(
      JSON.stringify({ error: 'Method not allowed' }),
      { status: 405, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }

  try {
    // Validate webhook secret
    const webhookSecret = req.headers.get('x-webhook-secret');
    const expectedSecret = Deno.env.get('RFMS_WEBHOOK_SECRET');

    if (!expectedSecret || webhookSecret !== expectedSecret) {
      console.error('Invalid webhook secret');
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Parse and validate payload
    const payload: RFMSPayload = await req.json();

    if (!payload.source || !payload.generated_at || !Array.isArray(payload.items)) {
      return new Response(
        JSON.stringify({ error: 'Invalid payload structure' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Validate generated_at is a valid ISO date
    const generatedAt = new Date(payload.generated_at);
    if (isNaN(generatedAt.getTime())) {
      return new Response(
        JSON.stringify({ error: 'Invalid generated_at date format' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Initialize Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Prepare records for insertion
    const records = payload.items.map((item: RFMSItem) => {
      // Validate required fields
      if (!item.customer_id || typeof item.recency_days !== 'number' || 
          typeof item.frequency !== 'number' || typeof item.monetary !== 'number') {
        throw new Error('Invalid item structure');
      }

      return {
        source: payload.source,
        generated_at: payload.generated_at,
        customer_id: String(item.customer_id),
        recency_days: Number(item.recency_days),
        frequency: Number(item.frequency),
        monetary: Number(item.monetary),
        score: item.score || null,
        segment: item.segment || null,
        raw: item.raw || null,
      };
    });

    console.log(`Processing ${records.length} RFMS records from ${payload.source}`);

    // Upsert records with conflict resolution
    const { data, error } = await supabase
      .from('rfms_analyses')
      .upsert(records, {
        onConflict: 'customer_id,generated_at',
        ignoreDuplicates: false,
      })
      .select();

    if (error) {
      console.error('Database error:', error);
      return new Response(
        JSON.stringify({ error: 'Database operation failed' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const inserted = data?.length || 0;
    
    console.log(`Successfully processed: ${inserted} records`);

    return new Response(
      JSON.stringify({
        ok: true,
        inserted: inserted,
        upserted: inserted,
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error processing webhook:', error);
    
    // Don't leak sensitive information
    const errorMessage = error instanceof Error ? 'Invalid request' : 'Internal server error';
    
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
