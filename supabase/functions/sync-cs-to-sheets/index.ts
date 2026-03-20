import { createClient } from "https://esm.sh/@supabase/supabase-js@2.38.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

interface ContactLogPayload {
  type: "contact";
  companyId: string;
  companyName: string;
  csUserId: string;
  csUserName: string;
  csUserEmail: string;
  contactType?: string;
  contactSentiment?: string;
  feedbackNotes?: string;
  happenedAt?: string;
}

interface NPSLogPayload {
  type: "nps";
  companyId: string;
  companyName: string;
  csUserId: string;
  csUserName: string;
  csUserEmail: string;
  npsScore: number;
}

type Payload = ContactLogPayload | NPSLogPayload;

Deno.serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Validate auth
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const n8nWebhookUrl = Deno.env.get("CISC_N8N_WEBHOOK_URL");

    // Verify user token
    const authClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: { user }, error: claimsError } = await authClient.auth.getUser();
    if (claimsError || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (!n8nWebhookUrl) {
      throw new Error("CISC_N8N_WEBHOOK_URL não configurado");
    }

    const supabase = createClient(supabaseUrl, supabaseKey);

    const payload: Payload = await req.json();
    console.log("Payload recebido:", JSON.stringify(payload));

    const now = new Date();

    // Preparar dados para n8n
    let n8nPayload: any = {
      timestamp: now.toISOString(),
      type: payload.type,
      companyId: payload.companyId,
      companyName: payload.companyName,
      csUserId: payload.csUserId,
      csUserName: payload.csUserName,
      csUserEmail: payload.csUserEmail,
    };

    // Inserir no banco de dados
    if (payload.type === "contact") {
      // Usar a data fornecida ou a data atual
      const happenedAt = payload.happenedAt ? new Date(payload.happenedAt) : now;
      const monthKey = `${happenedAt.getFullYear()}-${String(happenedAt.getMonth() + 1).padStart(2, "0")}`;

      const { error: insertError } = await supabase
        .from("cs_contact_logs")
        .insert({
          company_id: payload.companyId,
          company_name: payload.companyName,
          cs_user_id: payload.csUserId,
          cs_user_name: payload.csUserName,
          cs_user_email: payload.csUserEmail,
          happened_at: happenedAt.toISOString(),
          month_key: monthKey,
          contact_type: payload.contactType,
          contact_sentiment: payload.contactSentiment,
          feedback_notes: payload.feedbackNotes,
        });

      if (insertError) {
        console.error("Erro ao inserir log de contato:", insertError);
        throw insertError;
      }

      n8nPayload.monthKey = monthKey;
      n8nPayload.happenedAt = happenedAt.toISOString();
      n8nPayload.contactType = payload.contactType;
      n8nPayload.contactSentiment = payload.contactSentiment;
      n8nPayload.feedbackNotes = payload.feedbackNotes;
      console.log("Log de contato inserido com sucesso");
    } else if (payload.type === "nps") {
      const monthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
      
      const { error: insertError } = await supabase
        .from("cs_nps_logs")
        .insert({
          company_id: payload.companyId,
          company_name: payload.companyName,
          cs_user_id: payload.csUserId,
          cs_user_name: payload.csUserName,
          cs_user_email: payload.csUserEmail,
          nps_score: payload.npsScore,
          happened_at: now.toISOString(),
        });

      if (insertError) {
        console.error("Erro ao inserir log de NPS:", insertError);
        throw insertError;
      }

      n8nPayload.npsScore = payload.npsScore;
      console.log("Log de NPS inserido com sucesso");
    }

    // Enviar para n8n (best-effort, não bloqueia o registro)
    try {
      console.log("Enviando para n8n:", n8nWebhookUrl);
      const n8nResponse = await fetch(n8nWebhookUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(n8nPayload),
      });

      if (!n8nResponse.ok) {
        const errorText = await n8nResponse.text();
        console.error("Aviso: n8n retornou erro (registro salvo no banco):", n8nResponse.status, errorText);
      } else {
        console.log("Sincronização com n8n concluída com sucesso");
      }
    } catch (n8nError) {
      console.error("Aviso: falha ao enviar para n8n (registro salvo no banco):", (n8nError as Error).message);
    }

    return new Response(
      JSON.stringify({
        success: true,
        message: "Dados sincronizados com sucesso",
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (error) {
    console.error("Erro na função sync-cs-to-sheets:", error);
    return new Response(
      JSON.stringify({
        success: false,
        error: (error as Error).message,
      }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
