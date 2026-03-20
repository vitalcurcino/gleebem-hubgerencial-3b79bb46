import { createClient } from "https://esm.sh/@supabase/supabase-js@2.38.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // 1. Extract and validate token
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      console.error("Auth: token ausente");
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const token = authHeader.replace("Bearer ", "");
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    const authClient = createClient(supabaseUrl, anonKey);
    const { data: { user }, error: authError } = await authClient.auth.getUser(token);

    if (authError || !user) {
      console.error("Auth: token inválido", authError?.message);
      return new Response(JSON.stringify({ error: "Sessão expirada" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    console.log("Auth OK, userId:", user.id);

    const N8N_URL = Deno.env.get("N8N_REGISTRATION_STATUS_WEBHOOK_URL");
    if (!N8N_URL) {
      console.error("N8N_REGISTRATION_STATUS_WEBHOOK_URL não configurado");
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

    // Fetch registration details with service role
    const adminClient = createClient(supabaseUrl, serviceKey);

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

    // Fetch company email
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

    const formatDateBR = (isoDate: string | null) => {
      if (!isoDate) return null;
      const d = new Date(isoDate);
      return d.toLocaleString("pt-BR", {
        timeZone: "America/Sao_Paulo",
        day: "2-digit", month: "2-digit", year: "numeric",
        hour: "2-digit", minute: "2-digit",
      });
    };

    const n8nPayload = {
      registrationId: reg.id,
      status,
      companyName: reg.company_name || "Empresa não identificada",
      companyEmail,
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
  } catch (e) {
    console.error("Error:", (e as Error).message);
    return new Response(JSON.stringify({ error: (e as Error).message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
