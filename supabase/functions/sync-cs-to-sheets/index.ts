import { createClient } from "https://esm.sh/@supabase/supabase-js@2.38.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

interface ContactPayload {
  type: "contact";
  companyId: string;
  companyName: string;
  contactType?: string;
  contactSentiment?: string;
  feedbackNotes?: string;
  happenedAt?: string;
}

interface NPSPayload {
  type: "nps";
  companyId: string;
  companyName: string;
  npsScore: number;
}

type Payload = ContactPayload | NPSPayload;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // 1. Extract and validate token
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      console.error("Auth: token ausente ou malformado");
      return new Response(JSON.stringify({ error: "Token ausente" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const token = authHeader.replace("Bearer ", "");
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const n8nWebhookUrl = Deno.env.get("CISC_N8N_WEBHOOK_URL");

    // 2. Validate user with explicit token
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

    // 3. Fetch profile from DB (don't trust client-sent data)
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const { data: profile } = await supabase
      .from("profiles")
      .select("name, email")
      .eq("id", user.id)
      .single();

    const userName = profile?.name || user.email || "Sem nome";
    const userEmail = profile?.email || user.email || "";

    const payload: Payload = await req.json();
    console.log("Payload type:", payload.type, "company:", payload.companyName);

    const now = new Date();

    // 4. Build n8n payload base
    const n8nPayload: Record<string, unknown> = {
      timestamp: now.toISOString(),
      type: payload.type,
      companyId: payload.companyId,
      companyName: payload.companyName,
      csUserId: user.id,
      csUserName: userName,
      csUserEmail: userEmail,
    };

    // 5. Insert into DB
    if (payload.type === "contact") {
      const happenedAt = payload.happenedAt ? new Date(payload.happenedAt) : now;
      const monthKey = `${happenedAt.getFullYear()}-${String(happenedAt.getMonth() + 1).padStart(2, "0")}`;

      const { error: insertError } = await supabase
        .from("cs_contact_logs")
        .insert({
          company_id: payload.companyId,
          company_name: payload.companyName,
          cs_user_id: user.id,
          cs_user_name: userName,
          cs_user_email: userEmail,
          happened_at: happenedAt.toISOString(),
          month_key: monthKey,
          contact_type: payload.contactType,
          contact_sentiment: payload.contactSentiment,
          feedback_notes: payload.feedbackNotes,
        });

      if (insertError) {
        console.error("DB insert error:", insertError);
        throw insertError;
      }

      n8nPayload.monthKey = monthKey;
      n8nPayload.happenedAt = happenedAt.toISOString();
      n8nPayload.contactType = payload.contactType;
      n8nPayload.contactSentiment = payload.contactSentiment;
      n8nPayload.feedbackNotes = payload.feedbackNotes;
      console.log("Contact log inserted");
    } else if (payload.type === "nps") {
      const monthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;

      const { error: insertError } = await supabase
        .from("cs_nps_logs")
        .insert({
          company_id: payload.companyId,
          company_name: payload.companyName,
          cs_user_id: user.id,
          cs_user_name: userName,
          cs_user_email: userEmail,
          nps_score: payload.npsScore,
          happened_at: now.toISOString(),
        });

      if (insertError) {
        console.error("DB insert error:", insertError);
        throw insertError;
      }

      n8nPayload.npsScore = payload.npsScore;
      console.log("NPS log inserted");
    }

    // 6. Best-effort n8n sync
    if (n8nWebhookUrl) {
      try {
        const n8nResponse = await fetch(n8nWebhookUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(n8nPayload),
        });
        if (!n8nResponse.ok) {
          console.error("n8n warning:", n8nResponse.status, await n8nResponse.text());
        } else {
          console.log("n8n sync OK");
        }
      } catch (n8nErr) {
        console.error("n8n unreachable:", (n8nErr as Error).message);
      }
    }

    return new Response(
      JSON.stringify({ success: true, message: "Dados sincronizados" }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("sync-cs-to-sheets error:", (error as Error).message);
    return new Response(
      JSON.stringify({ success: false, error: (error as Error).message }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
