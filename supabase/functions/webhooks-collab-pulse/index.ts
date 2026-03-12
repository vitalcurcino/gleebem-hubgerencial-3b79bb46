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
    const records: any[] = Array.isArray(body) ? body : [body];

    if (records.length === 0) {
      return new Response(JSON.stringify({ error: "No records provided" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Try to resolve company_id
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
          r.company_name || r.companyName || r.empresa,
          r.company_code || r.companyCode
        );

        // Calculate dimension scores if answers provided but no dimension_scores
        let dimensionScores = r.dimension_scores || r.dimensionScores || [];
        const answers = r.answers || r.respostas || {};

        if (dimensionScores.length === 0 && Object.keys(answers).length > 0) {
          const dimensions = [
            { id: 1, name: "Clima e Bem-estar", questions: [1, 2, 3, 4, 5] },
            { id: 2, name: "Liderança e Gestão", questions: [6, 7, 8, 9, 10] },
            { id: 3, name: "Comunicação e Transparência", questions: [11, 12, 13, 14, 15] },
            { id: 4, name: "Carga e Autonomia", questions: [16, 17, 18, 19, 20] },
            { id: 5, name: "Reconhecimento e Crescimento", questions: [21, 22, 23, 24, 25] },
            { id: 6, name: "Ambiente e Cultura", questions: [26, 27, 28, 29, 30] },
          ];

          dimensionScores = dimensions.map((dim) => {
            const scores = dim.questions
              .map((qId) => answers[qId] || answers[String(qId)])
              .filter((v) => v != null);
            const avg = scores.length > 0
              ? scores.reduce((a: number, b: number) => a + b, 0) / scores.length
              : 0;
            return { name: dim.name, average: Math.round(avg * 100) / 100, count: scores.length };
          });
        }

        // Calculate total score
        const answerValues = Object.values(answers).filter((v) => typeof v === "number") as number[];
        const totalScore = r.total_score || r.totalScore ||
          (answerValues.length > 0
            ? Math.round((answerValues.reduce((a, b) => a + b, 0) / answerValues.length) * 100) / 100
            : 0);

        return {
          company_name: r.company_name || r.companyName || r.empresa || null,
          company_id: companyId,
          company_code: r.company_code || r.companyCode || null,
          sector: r.sector || r.setor || null,
          tenure: r.tenure || r.tempo_casa || null,
          respondent_role: r.role || r.respondent_role || r.cargo || null,
          answers,
          dimension_scores: dimensionScores,
          total_score: totalScore,
          total_questions: r.total_questions || 30,
          source: r.source || "collab_pulse",
        };
      })
    );

    const { data, error } = await supabase
      .from("collab_pulse_responses")
      .insert(rows)
      .select("id, company_name, total_score");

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

    console.log(`Inserted ${data.length} Collab Pulse responses`);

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
