import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface StatusData {
  status: string;
  valor_total: number;
  valor_pago: number;
  valor_nao_pago: number;
  quantidade: number;
}

interface ClientData {
  cliente_nome: string;
  valor_total: number;
  valor_pago: number;
  valor_nao_pago: number;
  quantidade: number;
}

interface RevenuePayload {
  mes_referencia: string;
  totais: {
    valor_total_em_aberto: number;
    valor_total_recebido: number;
    valor_total_vencido: number;
    valor_total_geral: number;
  };
  por_status: StatusData[];
  por_cliente: ClientData[];
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const payload = await req.json();
    console.log("Webhook receita - payload recebido:", JSON.stringify(payload, null, 2));

    // O n8n envia { dados: [...] } ou um array direto
    let items: RevenuePayload[];
    if (payload.dados && Array.isArray(payload.dados)) {
      // Formato do n8n: { dados: [...] }
      items = payload.dados;
      console.log(`Recebido payload com ${items.length} meses via 'dados'`);
    } else if (Array.isArray(payload)) {
      items = payload;
    } else {
      items = [payload];
    }

    if (items.length === 0) {
      return new Response(
        JSON.stringify({ success: true, message: "Nenhum dado para processar" }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    for (const item of items) {
      const { mes_referencia, totais, por_status, por_cliente } = item;

      if (!mes_referencia) {
        console.warn("Item sem mes_referencia, pulando:", item);
        continue;
      }

      console.log(`Processando dados do mês ${mes_referencia}...`);

      // 1. Upsert resumo mensal
      const { error: summaryError } = await supabase
        .from("revenue_monthly_summary")
        .upsert({
          mes_referencia,
          valor_total_em_aberto: totais?.valor_total_em_aberto || 0,
          valor_total_recebido: totais?.valor_total_recebido || 0,
          valor_total_vencido: totais?.valor_total_vencido || 0,
          valor_total_geral: totais?.valor_total_geral || 0,
        }, { onConflict: "mes_referencia" });

      if (summaryError) {
        console.error("Erro ao inserir resumo mensal:", summaryError);
      }

      // 2. Deletar dados antigos de status e cliente para o mês
      await supabase.from("revenue_by_status").delete().eq("mes_referencia", mes_referencia);
      await supabase.from("revenue_by_client").delete().eq("mes_referencia", mes_referencia);

      // 3. Inserir dados por status
      if (por_status && por_status.length > 0) {
        const statusRecords = por_status.map((s) => ({
          mes_referencia,
          status: s.status,
          valor_total: s.valor_total || 0,
          valor_pago: s.valor_pago || 0,
          valor_nao_pago: s.valor_nao_pago || 0,
          quantidade: s.quantidade || 0,
        }));

        const { error: statusError } = await supabase
          .from("revenue_by_status")
          .insert(statusRecords);

        if (statusError) {
          console.error("Erro ao inserir dados por status:", statusError);
        }
      }

      // 4. Inserir dados por cliente
      if (por_cliente && por_cliente.length > 0) {
        const clientRecords = por_cliente.map((c) => ({
          mes_referencia,
          cliente_nome: c.cliente_nome || "SEM CLIENTE",
          valor_total: c.valor_total || 0,
          valor_pago: c.valor_pago || 0,
          valor_nao_pago: c.valor_nao_pago || 0,
          quantidade: c.quantidade || 0,
        }));

        const { error: clientError } = await supabase
          .from("revenue_by_client")
          .insert(clientRecords);

        if (clientError) {
          console.error("Erro ao inserir dados por cliente:", clientError);
        }
      }

      console.log(`Dados do mês ${mes_referencia} processados com sucesso!`);
    }

    return new Response(
      JSON.stringify({
        success: true,
        message: `Processados ${items.length} mês(es) de dados`,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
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
