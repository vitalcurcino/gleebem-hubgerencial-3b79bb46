// deno-lint-ignore-file no-explicit-any
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

async function processQueueItem(supabase: any, queueItem: any) {
  const body = queueItem.payload;
  
  const toNum = (v: any) => (v == null || v === "") ? null : Number(String(v).replace(/\./g,'').replace(',','.'));
  const toDateISO = (s: any) => (s ? new Date(String(s)).toISOString().slice(0,10) : null);

  const empresa = String(body.empresa || "").trim();
  const periodo_inicio = body.periodo?.inicio || body.periodo_inicio || body.periodoInicio;
  const periodo_fim = body.periodo?.fim || body.periodo_fim || body.periodoFim;

  const header = {
    id: crypto.randomUUID(),
    empresa,
    periodo_inicio: toDateISO(periodo_inicio),
    periodo_fim: toDateISO(periodo_fim),
    total_consultas: Number(body.metricas?.consultas ?? 0) || 0,
    total_usuarios: Number(body.metricas?.usuarios ?? 0) || null,
    media_espera_min: toNum(body.metricas?.espera_min),
    csat: toNum(body.metricas?.csat),
    especialidade_principal: body.metricas?.especialidade_principal || null,
    economia_total_brl: toNum(body.economia?.total_brl),
    source: body.source || "gleebem",
    raw: {
      empresa: body.empresa,
      periodo: body.periodo,
      metricas: body.metricas,
      riscos: body.riscos,
      recomendacoes: body.recomendacoes,
    },
  };

  // Tenta inserir
  const { error: insertErr } = await supabase
    .from("health_reports")
    .insert(header);

  let final_report_id = header.id;

  if (insertErr) {
    console.log("Insert error, checking for existing:", insertErr.message);
    // Já existe: busca e atualiza
    const { data: existing } = await supabase
      .from("health_reports")
      .select("id")
      .eq("empresa", empresa)
      .eq("periodo_inicio", header.periodo_inicio)
      .eq("periodo_fim", header.periodo_fim)
      .limit(1)
      .maybeSingle();

    if (existing) {
      final_report_id = existing.id;
      await supabase
        .from("health_reports")
        .update({
          total_consultas: header.total_consultas,
          total_usuarios: header.total_usuarios,
          media_espera_min: header.media_espera_min,
          csat: header.csat,
          especialidade_principal: header.especialidade_principal,
          economia_total_brl: header.economia_total_brl,
          source: header.source,
          raw: header.raw,
        })
        .eq("id", final_report_id);
    }
  }

  // Processa diagnósticos
  const diags = Array.isArray(body.diagnosticos) ? body.diagnosticos : [];
  if (diags.length > 0) {
    const diagRows = diags.map((d: any, i: number) => ({
      report_id: final_report_id,
      rank: Number(d.rank ?? i+1),
      code: d.code ?? d.codigo ?? null,
      name: d.name ?? d.nome ?? String(d).replace(/^\d+\.\s*/,''),
    }));

    await supabase.from("health_report_diagnoses").delete().eq("report_id", final_report_id);
    await supabase.from("health_report_diagnoses").insert(diagRows);
  }

  // Processa economia
  const ecoArr: any[] = Array.isArray(body.economia?.itens) ? body.economia.itens : [];
  if (ecoArr.length > 0) {
    const ecoRows = ecoArr.map((r: any) => ({
      report_id: final_report_id,
      especialidade: r.especialidade ?? r.nome ?? r.name,
      n_consultas: Number(r.consultas ?? r.qtd ?? r.n) || 0,
      valor_medio_brl: toNum(r.valor_medio_brl ?? r.v_medio),
      valor_total_brl: toNum(r.valor_total_brl ?? r.v_total),
    }));

    await supabase.from("health_report_economy").delete().eq("report_id", final_report_id);
    await supabase.from("health_report_economy").insert(ecoRows);
  }

  return final_report_id;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const url = Deno.env.get("SUPABASE_URL")!;
    const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(url, key);

    // Pega itens pendentes
    const { data: queueItems, error: queueError } = await supabase
      .from("health_reports_queue")
      .select("*")
      .eq("status", "pending")
      .order("created_at", { ascending: true })
      .limit(10);

    if (queueError) {
      console.error("Queue fetch error:", queueError);
      return new Response(
        JSON.stringify({ ok: false, error: "queue-fetch-error", details: queueError.message }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (!queueItems || queueItems.length === 0) {
      return new Response(
        JSON.stringify({ ok: true, processed: 0, message: "No items to process" }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const results = [];

    for (const item of queueItems) {
      try {
        console.log(`Processing queue item ${item.id}...`);
        
        // Marca como processando
        await supabase
          .from("health_reports_queue")
          .update({ status: "processing" })
          .eq("id", item.id);

        // Processa
        const reportId = await processQueueItem(supabase, item);

        // Marca como completo
        await supabase
          .from("health_reports_queue")
          .update({ 
            status: "completed",
            processed_at: new Date().toISOString()
          })
          .eq("id", item.id);

        results.push({ queue_id: item.id, report_id: reportId, status: "success" });
        console.log(`✅ Processed: ${item.id} -> ${reportId}`);
      } catch (err) {
        console.error(`❌ Error processing ${item.id}:`, err);
        
        await supabase
          .from("health_reports_queue")
          .update({ 
            status: "failed",
            error_message: String(err),
            processed_at: new Date().toISOString()
          })
          .eq("id", item.id);

        results.push({ queue_id: item.id, status: "failed", error: String(err) });
      }
    }

    return new Response(
      JSON.stringify({ ok: true, processed: results.length, results }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    console.error("Processor error:", err);
    return new Response(
      JSON.stringify({ ok: false, error: "processor-error", details: String(err) }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
