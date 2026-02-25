import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Auth check
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authHeader } } }
    );

    const token = authHeader.replace("Bearer ", "");
    const { data: claimsData, error: claimsErr } = await supabase.auth.getClaims(token);
    if (claimsErr || !claimsData?.claims) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const N8N_URL = Deno.env.get("N8N_REGISTRATION_STATUS_WEBHOOK_URL");
    if (!N8N_URL) {
      return new Response(JSON.stringify({ error: "Missing webhook URL config" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const body = await req.json();
    const { registrationId, status, rejectionReason } = body;

    if (!registrationId || !status) {
      return new Response(JSON.stringify({ error: "Missing registrationId or status" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Fetch registration details with service role for full access
    const adminClient = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const { data: reg, error: regErr } = await adminClient
      .from("vida_registrations")
      .select("id, full_name, company_name, company_id, email, status, approved_at, rejection_reason, action_type")
      .eq("id", registrationId)
      .single();

    if (regErr || !reg) {
      console.error("Registration not found:", regErr?.message);
      return new Response(JSON.stringify({ error: "Registration not found" }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Fetch company email - try by company_id first, then fallback to company_name
    let companyEmail: string | null = null;
    if (reg.company_id) {
      const { data: company } = await adminClient
        .from("companies")
        .select("email, name")
        .eq("id", reg.company_id)
        .single();
      if (company?.email) {
        companyEmail = company.email;
      }
    }
    // Fallback: search by company_name if no email found yet
    if (!companyEmail && reg.company_name) {
      const { data: companyByName } = await adminClient
        .from("companies")
        .select("email")
        .ilike("name", reg.company_name)
        .limit(1)
        .maybeSingle();
      if (companyByName?.email) {
        companyEmail = companyByName.email;
      }
    }

    // Format date to Brazilian format
    const formatDateBR = (isoDate: string | null) => {
      if (!isoDate) return null;
      const d = new Date(isoDate);
      return d.toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
    };

    // Build payload for n8n
    const n8nPayload = {
      registrationId: reg.id,
      status: status,
      companyName: reg.company_name || "Empresa não identificada",
      companyEmail: companyEmail,
      beneficiaryName: reg.full_name || "Não informado",
      beneficiaryEmail: reg.email || null,
      rejectionReason: rejectionReason || reg.rejection_reason || null,
      approvedAt: formatDateBR(reg.approved_at),
      actionType: reg.action_type || "cadastro",
    };

    console.log("Sending to n8n:", JSON.stringify(n8nPayload));

    const n8nRes = await fetch(N8N_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(n8nPayload),
    });

    const n8nText = await n8nRes.text();
    console.log("n8n response:", n8nRes.status, n8nText.slice(0, 500));

    return new Response(JSON.stringify({ ok: true, n8nStatus: n8nRes.status }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e: any) {
    console.error("Error:", e);
    return new Response(JSON.stringify({ error: e?.message || String(e) }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
