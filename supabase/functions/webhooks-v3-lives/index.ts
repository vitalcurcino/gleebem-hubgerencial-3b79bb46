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

// Validação: retorna true se o registro deve ser IGNORADO
function shouldSkipCompany(emp: Record<string, unknown>): boolean {
  const empresa = String(emp.empresa || "").trim();
  const empresaKey = String(emp.empresa_key || "").trim();
  const observacao = String(emp.observacao || "").trim();
  
  // Ignorar se empresa ou empresa_key vazios
  if (!empresa || !empresaKey) {
    return true;
  }
  
  // Ignorar se observacao indica empresa não encontrada
  if (observacao === "Empresa não encontrada na planilha de contratadas/potencial") {
    return true;
  }
  
  return false;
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
    const rawPayload = await req.json();
    
    // O payload pode vir como array (do n8n) ou objeto único
    const payloadArray = Array.isArray(rawPayload) ? rawPayload : [rawPayload];
    
    if (payloadArray.length === 0) {
      return json({ error: "Empty payload" }, 400);
    }
    
    // Pegar o primeiro item do array
    const payload = payloadArray[0];
    
    console.log("Received V3 lives payload:", JSON.stringify(payload).slice(0, 500));

    const { gerado_em, resumo, por_empresa } = payload;

    if (!gerado_em || !resumo || !por_empresa) {
      return json({ error: "Invalid payload structure. Required: gerado_em, resumo, por_empresa" }, 400);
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

    // Filtrar empresas válidas e preparar registros
    const validCompanies: Record<string, unknown>[] = [];
    const skippedCompanies: string[] = [];
    
    for (const emp of (por_empresa || [])) {
      if (shouldSkipCompany(emp)) {
        const reason = !String(emp.empresa || "").trim() ? "empresa vazia" :
                      !String(emp.empresa_key || "").trim() ? "empresa_key vazia" :
                      "empresa não encontrada na planilha";
        skippedCompanies.push(`${emp.empresa || "(sem nome)"}: ${reason}`);
        continue;
      }
      
      validCompanies.push({
        summary_id: summaryId,
        empresa: String(emp.empresa).trim(),
        empresa_key: String(emp.empresa_key).trim(),
        vidas_contratadas: Number(emp.vidas_contratadas) || 0,
        potencial_vidas: Number(emp.potencial_vidas) || 0,
        vidas_cadastradas: Number(emp.vidas_cadastradas) || 0,
        gap_contratadas: Number(emp.gap_contratadas) || 0,
        ocupacao_contratadas: emp.ocupacao_contratadas != null ? Number(emp.ocupacao_contratadas) : null,
        ocupacao_potencial: emp.ocupacao_potencial != null ? Number(emp.ocupacao_potencial) : null,
        observacao: emp.observacao ? String(emp.observacao).trim() : null,
      });
    }

    console.log(`Valid companies: ${validCompanies.length}, Skipped: ${skippedCompanies.length}`);
    if (skippedCompanies.length > 0) {
      console.log("Skipped companies:", skippedCompanies.slice(0, 10).join("; "));
    }

    let insertedCount = 0;
    let upsertedCount = 0;

    if (validCompanies.length > 0) {
      // UPSERT: on conflict (empresa_key, summary_id) do update
      const { data: upsertData, error: companyError } = await supabase
        .from("v3_lives_by_company")
        .upsert(validCompanies, {
          onConflict: "empresa_key,summary_id",
          ignoreDuplicates: false,
        })
        .select("id");

      if (companyError) {
        console.error("Error upserting companies:", companyError);
        return json({ 
          error: "Failed to upsert companies", 
          details: companyError.message,
          summary_id: summaryId 
        }, 500);
      }
      
      upsertedCount = upsertData?.length || 0;
      insertedCount = validCompanies.length;
      console.log(`Upserted ${upsertedCount} company records`);
    }

    return json({
      success: true,
      summary_id: summaryId,
      companies_processed: insertedCount,
      companies_skipped: skippedCompanies.length,
      skipped_reasons: skippedCompanies.slice(0, 5), // Primeiros 5 motivos
    });
  } catch (error) {
    console.error("Error processing webhook:", error);
    return json({ error: "Internal server error", details: String(error) }, 500);
  }
});
