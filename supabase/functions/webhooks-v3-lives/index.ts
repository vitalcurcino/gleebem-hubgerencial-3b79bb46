import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-webhook-secret",
};

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return json({ error: "Method not allowed" }, 405);
  }

  // Validate webhook secret
  const secret = req.headers.get("x-webhook-secret");
  const expectedSecret = Deno.env.get("WEBHOOK_SECRET");
  if (expectedSecret && secret !== expectedSecret) {
    console.error("Invalid webhook secret");
    return json({ error: "Unauthorized" }, 401);
  }

  try {
    const payload = await req.json();
    console.log("Received V3 lives payload:", JSON.stringify(payload).slice(0, 500));

    // Payload esperado:
    // {
    //   gerado_em: string (ISO timestamp),
    //   resumo: { empresas, total_contratadas, total_potencial, total_cadastradas },
    //   por_empresa: Array<{ empresa, empresa_key, vidas_contratadas, potencial_vidas, vidas_cadastradas, gap_contratadas, ocupacao_contratadas, ocupacao_potencial, observacao? }>
    // }

    const { gerado_em, resumo, por_empresa } = payload;

    if (!gerado_em || !resumo || !por_empresa) {
      return json({ error: "Invalid payload structure" }, 400);
    }

    // Initialize Supabase client with service role
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Insert summary
    const { data: summaryData, error: summaryError } = await supabase
      .from("v3_lives_summary")
      .insert({
        gerado_em: gerado_em,
        total_empresas: resumo.empresas || 0,
        total_contratadas: resumo.total_contratadas || 0,
        total_potencial: resumo.total_potencial || 0,
        total_cadastradas: resumo.total_cadastradas || 0,
      })
      .select("id")
      .single();

    if (summaryError) {
      console.error("Error inserting summary:", summaryError);
      return json({ error: "Failed to insert summary", details: summaryError.message }, 500);
    }

    const summaryId = summaryData.id;
    console.log("Summary inserted with ID:", summaryId);

    // Insert company data in batches
    const companyRecords = (por_empresa || []).map((emp: Record<string, unknown>) => ({
      summary_id: summaryId,
      empresa: emp.empresa || "",
      empresa_key: emp.empresa_key || "",
      vidas_contratadas: emp.vidas_contratadas || 0,
      potencial_vidas: emp.potencial_vidas || 0,
      vidas_cadastradas: emp.vidas_cadastradas || 0,
      gap_contratadas: emp.gap_contratadas || 0,
      ocupacao_contratadas: emp.ocupacao_contratadas != null ? Number(emp.ocupacao_contratadas) : null,
      ocupacao_potencial: emp.ocupacao_potencial != null ? Number(emp.ocupacao_potencial) : null,
      observacao: emp.observacao || null,
    }));

    if (companyRecords.length > 0) {
      const { error: companyError } = await supabase
        .from("v3_lives_by_company")
        .insert(companyRecords);

      if (companyError) {
        console.error("Error inserting companies:", companyError);
        return json({ error: "Failed to insert companies", details: companyError.message }, 500);
      }
      console.log(`Inserted ${companyRecords.length} company records`);
    }

    return json({
      success: true,
      summary_id: summaryId,
      companies_count: companyRecords.length,
    });
  } catch (error) {
    console.error("Error processing webhook:", error);
    return json({ error: "Internal server error", details: String(error) }, 500);
  }
});
