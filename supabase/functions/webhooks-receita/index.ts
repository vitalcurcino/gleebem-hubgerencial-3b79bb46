import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface RevenueEntry {
  id_evento: string;
  descricao?: string;
  cliente_id?: string;
  cliente_nome?: string;
  data_vencimento?: string;
  ano_vencimento?: number;
  mes_vencimento?: number;
  dia_vencimento?: number;
  mes_referencia?: string;
  data_criacao?: string;
  data_alteracao?: string;
  status?: string;
  status_traduzido?: string;
  valor_total?: number;
  valor_pago?: number;
  valor_nao_pago?: number;
  eh_recebido?: boolean;
  eh_pendente?: boolean;
  eh_atrasado?: boolean;
}

Deno.serve(async (req) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const payload = await req.json();
    console.log("Webhook receita - payload recebido:", JSON.stringify(payload, null, 2));

    // O n8n pode enviar um único item ou um array de itens
    const entries: RevenueEntry[] = Array.isArray(payload) ? payload : [payload];

    if (entries.length === 0) {
      console.log("Nenhuma entrada para processar");
      return new Response(
        JSON.stringify({ success: true, message: "Nenhuma entrada para processar", count: 0 }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log(`Processando ${entries.length} entradas de receita...`);

    let insertedCount = 0;
    let updatedCount = 0;
    let errorCount = 0;

    for (const entry of entries) {
      if (!entry.id_evento) {
        console.warn("Entrada sem id_evento, pulando:", entry);
        errorCount++;
        continue;
      }

      const record = {
        id_evento: entry.id_evento,
        descricao: entry.descricao || null,
        cliente_id: entry.cliente_id || null,
        cliente_nome: entry.cliente_nome || null,
        data_vencimento: entry.data_vencimento || null,
        ano_vencimento: entry.ano_vencimento || null,
        mes_vencimento: entry.mes_vencimento || null,
        dia_vencimento: entry.dia_vencimento || null,
        mes_referencia: entry.mes_referencia || null,
        data_criacao: entry.data_criacao || null,
        data_alteracao: entry.data_alteracao || null,
        status: entry.status || null,
        status_traduzido: entry.status_traduzido || null,
        valor_total: entry.valor_total || 0,
        valor_pago: entry.valor_pago || 0,
        valor_nao_pago: entry.valor_nao_pago || 0,
        eh_recebido: entry.eh_recebido || false,
        eh_pendente: entry.eh_pendente || false,
        eh_atrasado: entry.eh_atrasado || false,
      };

      // Upsert - atualiza se já existir, insere se não
      const { error } = await supabase
        .from("revenue_entries")
        .upsert(record, { onConflict: "id_evento" });

      if (error) {
        console.error(`Erro ao inserir/atualizar entrada ${entry.id_evento}:`, error);
        errorCount++;
      } else {
        // Verificar se foi insert ou update
        const { data: existing } = await supabase
          .from("revenue_entries")
          .select("created_at, updated_at")
          .eq("id_evento", entry.id_evento)
          .maybeSingle();

        if (existing && existing.created_at !== existing.updated_at) {
          updatedCount++;
        } else {
          insertedCount++;
        }
      }
    }

    const response = {
      success: true,
      message: `Processamento concluído`,
      stats: {
        total: entries.length,
        inserted: insertedCount,
        updated: updatedCount,
        errors: errorCount,
      },
    };

    console.log("Resultado do processamento:", response);

    return new Response(JSON.stringify(response), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Erro no webhook de receita:", error);
    return new Response(
      JSON.stringify({
        success: false,
        error: error instanceof Error ? error.message : "Erro desconhecido",
      }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
