import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-webhook-secret",
};

const WEBHOOK_SECRET = Deno.env.get("RECEITA_WEBHOOK_SECRET");

interface RevenuePayload {
  mes_referencia: string;
  totais?: {
    valor_total_em_aberto?: number;
    valor_total_recebido?: number;
    valor_total_vencido?: number;
    valor_total_geral?: number;
  };
  por_status?: Array<{
    status: string;
    valor_total?: number;
    valor_pago?: number;
    valor_nao_pago?: number;
    quantidade?: number;
  }>;
  por_cliente?: Array<{
    cliente_nome: string;
    valor_total?: number;
    valor_pago?: number;
    valor_nao_pago?: number;
    valor_atrasado?: number;
    valor_em_aberto?: number;
    quantidade?: number;
    data_pagamento?: string; // Data do último pagamento
  }>;
  faturas?: Array<{
    id_evento: string;
    descricao?: string;
    cliente_id?: string;
    cliente_nome?: string;
    data_vencimento?: string;
    mes_referencia?: string;
    data_criacao?: string;
    data_alteracao?: string;
    data_pagamento?: string; // NOVO: data de quando foi pago
    status?: string;
    status_traduzido?: string;
    valor_total?: number;
    valor_pago?: number;
    valor_nao_pago?: number;
    eh_recebido?: boolean;
    eh_pendente?: boolean;
    eh_atrasado?: boolean;
  }>;
}

// Função para calcular mes_pagamento a partir de data_pagamento
function calcularMesPagamento(dataPagamento: string | null | undefined): string | null {
  if (!dataPagamento) return null;
  
  try {
    const date = new Date(dataPagamento);
    if (isNaN(date.getTime())) return null;
    
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    return `${year}-${month}`;
  } catch {
    return null;
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Validar segredo do webhook
    const secret = req.headers.get("x-webhook-secret") ?? "";
    if (!WEBHOOK_SECRET || secret !== WEBHOOK_SECRET) {
      console.error("Webhook receita - unauthorized request");
      return new Response(
        JSON.stringify({ success: false, error: "unauthorized" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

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
      const { mes_referencia, totais, por_status, por_cliente, faturas } = item;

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
      // IMPORTANTE: Se o cliente pagou (valor_pago > 0), usa data_pagamento do payload
      // Caso contrário, não há data de pagamento
      if (por_cliente && por_cliente.length > 0) {
        const clientRecords = por_cliente.map((c) => {
          // Se tem data_pagamento explícita, usa ela
          // Se não tem mas tem valor_pago > 0, significa que pagou mas não temos a data específica
          const dataPagamento = c.data_pagamento || null;
          const mesPagamento = calcularMesPagamento(dataPagamento);
          
          return {
            mes_referencia,
            cliente_nome: c.cliente_nome || "SEM CLIENTE",
            valor_total: c.valor_total || 0,
            valor_pago: c.valor_pago || 0,
            valor_nao_pago: c.valor_nao_pago || 0,
            valor_atrasado: c.valor_atrasado || 0,
            valor_em_aberto: c.valor_em_aberto || 0,
            quantidade: c.quantidade || 0,
            data_pagamento: dataPagamento,
            mes_pagamento: mesPagamento,
          };
        });

        const { error: clientError } = await supabase
          .from("revenue_by_client")
          .insert(clientRecords);

        if (clientError) {
          console.error("Erro ao inserir dados por cliente:", clientError);
        }
      }

      // 5. Processar faturas individuais
      // IMPORTANTE: Usa data_alteracao como data_pagamento quando a fatura foi recebida
      if (faturas && faturas.length > 0) {
        console.log(`Processando ${faturas.length} faturas individuais...`);
        
        for (const fatura of faturas) {
          if (!fatura.id_evento) {
            console.warn("Fatura sem id_evento, pulando");
            continue;
          }

          // Se a fatura foi recebida (eh_recebido = true), usa data_alteracao como data de pagamento
          const ehRecebido = fatura.eh_recebido || false;
          const dataPagamento = fatura.data_pagamento || (ehRecebido && fatura.data_alteracao ? fatura.data_alteracao : null);
          const mesPagamento = calcularMesPagamento(dataPagamento);

          const faturaData = {
            id_evento: fatura.id_evento,
            descricao: fatura.descricao || null,
            cliente_id: fatura.cliente_id || null,
            cliente_nome: fatura.cliente_nome || "SEM CLIENTE",
            data_vencimento: fatura.data_vencimento ? new Date(fatura.data_vencimento).toISOString().split('T')[0] : null,
            ano_vencimento: fatura.data_vencimento ? new Date(fatura.data_vencimento).getFullYear() : null,
            mes_vencimento: fatura.data_vencimento ? new Date(fatura.data_vencimento).getMonth() + 1 : null,
            dia_vencimento: fatura.data_vencimento ? new Date(fatura.data_vencimento).getDate() : null,
            mes_referencia: fatura.mes_referencia || mes_referencia,
            data_criacao: fatura.data_criacao || null,
            data_alteracao: fatura.data_alteracao || null,
            data_pagamento: dataPagamento,
            mes_pagamento: mesPagamento,
            status: fatura.status || null,
            status_traduzido: fatura.status_traduzido || null,
            valor_total: fatura.valor_total || 0,
            valor_pago: fatura.valor_pago || 0,
            valor_nao_pago: fatura.valor_nao_pago || 0,
            eh_recebido: ehRecebido,
            eh_pendente: fatura.eh_pendente || false,
            eh_atrasado: fatura.eh_atrasado || false,
          };

          const { error: faturaError } = await supabase
            .from("revenue_entries")
            .upsert(faturaData, { onConflict: "id_evento" });

          if (faturaError) {
            console.error(`Erro ao inserir fatura ${fatura.id_evento}:`, faturaError);
          }
        }

        // 6. Atualizar revenue_by_client com dados de pagamento agregados das faturas
        // Busca a última data de pagamento por cliente das faturas recebidas do mês
        console.log("Atualizando revenue_by_client com datas de pagamento das faturas...");
        
        const { data: entriesWithPayment } = await supabase
          .from("revenue_entries")
          .select("cliente_nome, data_pagamento, mes_pagamento")
          .eq("mes_referencia", mes_referencia)
          .eq("eh_recebido", true)
          .not("data_pagamento", "is", null);

        if (entriesWithPayment && entriesWithPayment.length > 0) {
          // Agrupa por cliente e pega a data mais recente de pagamento
          const clientPaymentDates: Record<string, { data_pagamento: string; mes_pagamento: string | null }> = {};
          
          for (const entry of entriesWithPayment) {
            const clienteNome = entry.cliente_nome || "SEM CLIENTE";
            const currentDate = clientPaymentDates[clienteNome]?.data_pagamento;
            
            if (!currentDate || new Date(entry.data_pagamento) > new Date(currentDate)) {
              clientPaymentDates[clienteNome] = {
                data_pagamento: entry.data_pagamento,
                mes_pagamento: entry.mes_pagamento,
              };
            }
          }

          // Atualiza cada cliente em revenue_by_client
          for (const [clienteNome, paymentInfo] of Object.entries(clientPaymentDates)) {
            const { error: updateError } = await supabase
              .from("revenue_by_client")
              .update({
                data_pagamento: paymentInfo.data_pagamento,
                mes_pagamento: paymentInfo.mes_pagamento,
              })
              .eq("mes_referencia", mes_referencia)
              .eq("cliente_nome", clienteNome);

            if (updateError) {
              console.error(`Erro ao atualizar data_pagamento para ${clienteNome}:`, updateError);
            }
          }

          console.log(`Atualizado data_pagamento para ${Object.keys(clientPaymentDates).length} clientes`);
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
