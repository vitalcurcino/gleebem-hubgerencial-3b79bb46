import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const body = await req.json();

    // Accept both single object and array
    const records: any[] = Array.isArray(body) ? body : [body];

    if (records.length === 0) {
      return new Response(JSON.stringify({ error: "No records provided" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Try to resolve company_id from company_name or company_code
    const resolveCompanyId = async (companyName?: string, companyCode?: string): Promise<string | null> => {
      if (!companyName && !companyCode) return null;

      if (companyCode) {
        const { data } = await supabase
          .from("companies")
          .select("id")
          .eq("public_code", companyCode)
          .single();
        if (data) return data.id;
      }

      if (companyName) {
        const { data } = await supabase
          .from("companies")
          .select("id")
          .ilike("name", companyName)
          .limit(1)
          .single();
        if (data) return data.id;
      }

      return null;
    };

    const rows = await Promise.all(
      records.map(async (r) => {
        const companyId = await resolveCompanyId(
          r.company_name || r.companyName,
          r.company_code || r.companyCode
        );

        return {
          company_name: r.company_name || r.companyName || r.empresa || "Não informado",
          segment: r.segment || r.segmento || null,
          headcount: r.headcount || r.porte || null,
          respondent_role: r.role || r.respondent_role || r.cargo || null,
          respondent_email: r.email || r.respondent_email || null,
          total_score: r.total_score || r.totalScore || 0,
          score_label: r.score_label || r.scoreLabel || null,
          dimension_scores: r.dimension_scores || r.dimensionScores || [],
          answers: r.answers || r.respostas || {},
          company_id: companyId,
          company_code: r.company_code || r.companyCode || null,
          source: r.source || "pulso_rh",
        };
      })
    );

    const { data, error } = await supabase
      .from("pulse_rh_diagnostics")
      .insert(rows)
      .select("id, company_name, total_score, score_label");

    if (error) {
      console.error("Insert error:", error);
      return new Response(
        JSON.stringify({ error: error.message, details: error.details }),
        {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    console.log(`Inserted ${data.length} Pulso RH diagnostics`);

    return new Response(
      JSON.stringify({ success: true, inserted: data.length, records: data }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (err) {
    console.error("Webhook error:", err);
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : "Unknown error" }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
