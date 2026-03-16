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

// Remove accents/diacritics from string for consistent matching
function removeAccents(str: string): string {
  return str.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

// Normalize month reference to YYYY-MM format
function normalizeMonthReference(mesRef: string): string {
  const months: Record<string, string> = {
    'janeiro': '01', 'fevereiro': '02', 'março': '03', 'marco': '03',
    'abril': '04', 'maio': '05', 'junho': '06',
    'julho': '07', 'agosto': '08', 'setembro': '09',
    'outubro': '10', 'novembro': '11', 'dezembro': '12'
  };

  // Check if already in YYYY-MM format
  if (/^\d{4}-\d{2}$/.test(mesRef)) {
    return mesRef;
  }

  // Parse "novembro de 2025" format
  const normalizedMesRef = removeAccents(mesRef.toLowerCase());
  const match = normalizedMesRef.match(/(\w+)\s+de\s+(\d{4})/);
  if (match) {
    const monthName = match[1];
    const year = match[2];
    const monthNum = months[monthName];
    if (monthNum) {
      return `${year}-${monthNum}`;
    }
  }

  // Return as-is if can't parse
  return mesRef;
}

// Normalize company grouping: Grupo / CNPJ / Subgrupo
// Also normalizes accents for consistent matching
function normalizeCompanyGrouping(empresaNome: string, subGrupo?: string): {
  empresa_grupo: string;
  cnpj_key: string;
  subgrupo: string | null;
  empresa_normalized: string;
} {
  // Normalize accents from company name
  const empresaNormalized = removeAccents(empresaNome);
  
  // If EMPRESA contains ":"
  if (empresaNome.includes(':')) {
    const colonIndex = empresaNome.indexOf(':');
    const empresaGrupo = empresaNome.substring(0, colonIndex).trim();
    const afterColon = empresaNome.substring(colonIndex + 1).trim();
    
    return {
      empresa_grupo: removeAccents(empresaGrupo),
      cnpj_key: removeAccents(afterColon),
      subgrupo: removeAccents(afterColon), // Overrides SUB GRUPO for consistency
      empresa_normalized: empresaNormalized
    };
  }
  
  // If EMPRESA doesn't contain ":"
  const normalizedSubGrupo = subGrupo ? removeAccents(subGrupo) : null;
  return {
    empresa_grupo: empresaNormalized,
    cnpj_key: normalizedSubGrupo || empresaNormalized,
    subgrupo: normalizedSubGrupo,
    empresa_normalized: empresaNormalized
  };
}

Deno.serve(async (req) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  // Only accept POST
  if (req.method !== "POST") {
    return json({ error: "Method not allowed" }, 405);
  }

  // Validate webhook secret
  const secret = req.headers.get("x-webhook-secret");
  const expectedSecret = Deno.env.get("VIDAS_WEBHOOK_SECRET");
  
  if (!secret || secret !== expectedSecret) {
    console.error("[webhooks-vidas-ativas] Invalid or missing webhook secret");
    return json({ error: "Unauthorized" }, 401);
  }

  try {
    const payload = await req.json();
    console.log("[webhooks-vidas-ativas] Received payload:", JSON.stringify(payload).slice(0, 500));

    // Initialize Supabase client with service role
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Handle array of monthly data or single object
    const dataArray = Array.isArray(payload) ? payload : [payload];
    
    let totalProcessed = 0;
    let totalCompanies = 0;

    for (const monthData of dataArray) {
      const mesReferencia = normalizeMonthReference(monthData.mesReferencia || monthData.mes_referencia || '');
      const totalVidasCobrar = monthData.totalVidasCobrar || monthData.total_vidas || 0;
      const servicosTotais = monthData.servicosTotais || monthData.servicos_totais || {};
      const empresas = monthData.empresas || {};

      if (!mesReferencia) {
        console.warn("[webhooks-vidas-ativas] Skipping record without mesReferencia");
        continue;
      }

      console.log(`[webhooks-vidas-ativas] Processing month: ${mesReferencia}, total lives: ${totalVidasCobrar}`);

      // Upsert monthly summary
      const { error: summaryError } = await supabase
        .from('lives_monthly_summary')
        .upsert({
          mes_referencia: mesReferencia,
          total_vidas: totalVidasCobrar,
          servicos_totais: servicosTotais,
          raw: monthData,
          updated_at: new Date().toISOString()
        }, {
          onConflict: 'mes_referencia'
        });

      if (summaryError) {
        console.error("[webhooks-vidas-ativas] Error upserting summary:", summaryError);
      }

      // Process each company with grouping normalization
      const companyRecords = [];
      for (const [empresaNome, empresaData] of Object.entries(empresas)) {
        const data = empresaData as any;
        const originalSubGrupo = data.subGrupo || data.sub_grupo || null;
        
        // Apply normalization logic (includes accent removal)
        const { empresa_grupo, cnpj_key, subgrupo, empresa_normalized } = normalizeCompanyGrouping(empresaNome, originalSubGrupo);
        
        // Build subgrupos with normalized keys for matching
        let normalizedSubgrupos: Record<string, any> = {};
        if (data.subgrupos && typeof data.subgrupos === 'object') {
          for (const [subKey, subVal] of Object.entries(data.subgrupos)) {
            const normalizedKey = removeAccents(subKey);
            normalizedSubgrupos[normalizedKey] = subVal;
          }
        } else if (subgrupo) {
          normalizedSubgrupos[subgrupo] = data;
        }
        
        companyRecords.push({
          mes_referencia: mesReferencia,
          empresa: empresa_normalized, // Store normalized name for consistent matching
          empresa_grupo: empresa_grupo,
          cnpj_key: cnpj_key,
          vidas_ativas: data.totalVidasCobrar || data.vidas_ativas || 0,
          servicos: data.servicos || {},
          subgrupos: normalizedSubgrupos,
          cnpjs: data.cnpjs || {},
          raw: { ...data, original_empresa: empresaNome }, // Keep original in raw
          updated_at: new Date().toISOString()
        });
      }

      if (companyRecords.length > 0) {
        const { error: companiesError } = await supabase
          .from('company_lives_monthly')
          .upsert(companyRecords, {
            onConflict: 'mes_referencia,empresa'
          });

        if (companiesError) {
          console.error("[webhooks-vidas-ativas] Error upserting companies:", companiesError);
        } else {
          totalCompanies += companyRecords.length;
        }
      }

      totalProcessed++;
    }

    console.log(`[webhooks-vidas-ativas] Successfully processed ${totalProcessed} months, ${totalCompanies} companies`);

    return json({
      success: true,
      processed: {
        months: totalProcessed,
        companies: totalCompanies
      }
    });

  } catch (error) {
    console.error("[webhooks-vidas-ativas] Error:", error);
    return json({ error: (error as Error).message }, 500);
  }
});
