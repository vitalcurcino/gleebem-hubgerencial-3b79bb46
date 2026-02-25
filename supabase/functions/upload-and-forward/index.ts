import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3';

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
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

    // =========================================================
    // Enrich payload with company/form metadata before sending to n8n
    // =========================================================
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    let companyName: string | null = null;
    let companyCode: string | null = null;
    let formName: string | null = null;

    try {
      if (payload.formId) {
        const { data: formData } = await supabase
          .from('vida_forms')
          .select('name, company_name, company_id')
          .eq('id', payload.formId)
          .single();

        if (formData) {
          formName = formData.name;
          if (formData.company_name) {
            companyName = formData.company_name;
          } else if (formData.company_id) {
            const { data: co } = await supabase
              .from('companies')
              .select('name, public_code')
              .eq('id', formData.company_id)
              .single();
            if (co) {
              companyName = co.name;
              companyCode = co.public_code;
            }
          }
        }
      } else if (payload.partnerFormId) {
        const { data: pForm } = await supabase
          .from('partner_forms')
          .select('name, partner_companies(name)')
          .eq('id', payload.partnerFormId)
          .single();

        if (pForm) {
          formName = pForm.name;
          const pc = pForm.partner_companies as any;
          companyName = pc?.name || 'Empresa Parceira';
        }
      } else if (payload.companyCode) {
        const { data: co } = await supabase
          .from('companies')
          .select('name, public_code')
          .or(`public_code.eq.${payload.companyCode},cnpj.eq.${payload.companyCode.replace(/\D/g, '')}`)
          .single();
        if (co) {
          companyName = co.name;
          companyCode = co.public_code;
        }
      }
    } catch (lookupErr) {
      console.warn('Metadata lookup error (non-fatal):', lookupErr);
    }

    // Build enriched payload to forward to n8n
    const enrichedPayload = {
      ...payload,
      // Metadata for n8n to identify the source
      source: 'spreadsheet_import',
      companyName: companyName || 'Empresa não identificada',
      companyCode: companyCode || payload.companyCode || null,
      formName: formName || 'Formulário',
      hasFile: !!(main || cancel),
      fileName: main?.name || cancel?.name || null,
      fileSize: main?.size || cancel?.size || null,
      submittedAt: new Date().toISOString(),
    };

    console.log('Enriched payload built. companyName:', companyName, 'hasFile:', enrichedPayload.hasFile);

    // =========================================================
    // Upload file to storage + Save record to vida_registrations
    // =========================================================
    if (main) {
      // Read file bytes immediately (must happen before any other read of the File object)
      const fileBytes = new Uint8Array(await main.arrayBuffer());
      const timestamp = Date.now();
      const safeName = main.name.replace(/[^a-zA-Z0-9._-]/g, '_');
      const storagePath = `imports/${timestamp}_${safeName}`;
      let storedFilePath: string | null = null;

      // Upload file to storage bucket using service_role (bypasses RLS)
      const { data: uploadData, error: uploadErr } = await supabase.storage
        .from('spreadsheet-imports')
        .upload(storagePath, fileBytes, {
          contentType: main.type || 'application/octet-stream',
          upsert: false,
        });

      if (uploadErr) {
        console.error('Storage upload error:', uploadErr.message);
      } else {
        storedFilePath = uploadData?.path || storagePath;
        console.log('File uploaded to storage:', storedFilePath);
      }

      const formId: string | null = payload.formId || null;
      const partnerFormId: string | null = payload.partnerFormId || null;

      const { data: insertedReg, error: insertErr } = await supabase
        .from('vida_registrations')
        .insert({
          action_type: 'cadastro',
          registration_type: 'importacao',
          company_name: companyName || 'Empresa não identificada',
          company_code: companyCode || payload.companyCode || null,
          form_id: formId,
          partner_form_id: partnerFormId,
          file_name: main.name,
          file_url: storedFilePath, // storage path for signed URL generation
          status: 'pendente',
          source: 'spreadsheet_import',
          session_id: payload.sessionId || null,
        })
        .select('id, assigned_to')
        .single();

      if (insertErr) {
        console.error('vida_registrations insert error:', insertErr.message);
      } else {
        console.log('vida_registrations record created for spreadsheet import');

        // Resolve assigned agent profile for n8n routing
        if (insertedReg?.assigned_to) {
          const { data: agentProfile } = await supabase
            .from('profiles')
            .select('id, name, email')
            .eq('id', insertedReg.assigned_to)
            .single();

          if (agentProfile) {
            enrichedPayload.assignedAgent = {
              userId: agentProfile.id,
              name: agentProfile.name,
              email: agentProfile.email,
            };
            console.log('Assigned agent:', agentProfile.name);
          }
        }
      }
    }

    // Forward to n8n in multipart
    const outForm = new FormData();
    outForm.append("payload", JSON.stringify(enrichedPayload));
    if (main) outForm.append("file", main, main.name || "upload.bin");
    if (cancel) outForm.append("cancellation_file", cancel, cancel.name || "cancel.bin");

    const out = await fetch(N8N_WEBHOOK_URL, { method: "POST", body: outForm });
    const txt = await out.text().catch(() => "");

    console.log('n8n response status:', out.status, 'body:', txt.slice(0, 500));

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
    console.error('Unexpected error:', e);
    return new Response(JSON.stringify({ ok: false, error: e?.message || String(e) }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
