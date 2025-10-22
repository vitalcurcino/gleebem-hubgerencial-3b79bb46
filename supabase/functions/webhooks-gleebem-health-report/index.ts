// deno-lint-ignore-file no-explicit-any
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const json = (data: any, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
      "Connection": "keep-alive",
    },
  });

export async function handler(req: Request): Promise<Response> {
  if (req.method === "OPTIONS") return json({ ok: true });

  const secret = req.headers.get("x-webhook-secret") ?? "";
  const WEBHOOK_SECRET = Deno.env.get("HEALTH_WEBHOOK_SECRET") ?? "";
  if (!WEBHOOK_SECRET || secret !== WEBHOOK_SECRET) {
    return json({ ok: false, error: "unauthorized" }, 401);
  }

  let body: any;
  try { body = await req.json(); }
  catch { return json({ ok:false, error:"invalid-json" }, 400); }

  const empresa = String(body.empresa || body.company || "").trim();
  const periodo_inicio = body.periodo?.inicio || body.periodo_inicio || body.periodoInicio;
  const periodo_fim    = body.periodo?.fim    || body.periodo_fim    || body.periodoFim;
  if (!empresa || !periodo_inicio || !periodo_fim) {
    return json({ ok:false, error:"missing-fields", details:{empresa, periodo_inicio, periodo_fim} }, 400);
  }

  const url = Deno.env.get("SUPABASE_URL")!;
  const key = Deno.env.get("SUPABASE_ANON_KEY")!;
  const supabase = createClient(url, key, { auth: { persistSession: false } });

  const toNum = (v: any) => (v == null || v === "") ? null : Number(String(v).replace(/\./g,'').replace(',','.'));
  const toDateISO = (s: any) => (s ? new Date(String(s)).toISOString().slice(0,10) : null);

  // Prepara header do relatório (raw resumido, sem campos enormes)
  const header = {
    id: crypto.randomUUID(), // evita select para obter id
    empresa,
    periodo_inicio: toDateISO(periodo_inicio),
    periodo_fim:    toDateISO(periodo_fim),
    total_consultas: Number(body.metricas?.consultas ?? body.total_consultas ?? 0) || 0,
    total_usuarios:  Number(body.metricas?.usuarios  ?? body.total_usuarios  ?? 0) || null,
    media_espera_min: toNum(body.metricas?.espera_min || body.media_espera_min || body.media_espera),
    csat: toNum(body.metricas?.csat ?? body.csat),
    especialidade_principal: body.metricas?.especialidade_principal || body.especialidade_principal || null,
    economia_total_brl: toNum(body.economia?.total_brl || body.economia_total_brl),
    source: body.source || "gleebem",
    // raw resumido (sem campos HTML/markdown longos)
    raw: {
      empresa: body.empresa,
      periodo: body.periodo,
      metricas: body.metricas,
      riscos: body.riscos,
      recomendacoes: body.recomendacoes,
    },
  };

  // Tenta inserir; se já existir, pega o id existente pela UNIQUE (returning minimal)
  const { error: insertErr } = await supabase
    .from("health_reports")
    .insert(header, { returning: "minimal" });

  let report_id = header.id;
  if (insertErr) {
    // conflito: já existe (empresa,periodo_inicio,periodo_fim) — buscarmos o id rapidamente
    const { data: existing, error: qErr } = await supabase
      .from("health_reports")
      .select("id")
      .eq("empresa", empresa)
      .eq("periodo_inicio", header.periodo_inicio)
      .eq("periodo_fim", header.periodo_fim)
      .limit(1)
      .maybeSingle();
    if (qErr || !existing) {
      return json({ ok:false, error:"database-error", step:"find-existing", details: insertErr?.message || qErr?.message }, 500);
    }
    report_id = existing.id;

    // Atualiza cabeçalho (returning minimal)
    const { error: upErr } = await supabase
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
      }, { returning: "minimal" })
      .eq("id", report_id);
    if (upErr) return json({ ok:false, error:"database-error", step:"update-report", details: upErr.message }, 500);
  }

  // Resposta rápida primeiro (para evitar timeout)
  const response = json({ ok: true, report_id });

  // Processa filhas em background
  const processChildren = async () => {
    try {
      const diags = Array.isArray(body.diagnosticos) ? body.diagnosticos : [];
      const diagRows = diags.map((d: any, i: number) => ({
        report_id,
        rank: Number(d.rank ?? i+1),
        code: d.code ?? d.codigo ?? null,
        name: d.name ?? d.nome ?? String(d).replace(/^\d+\.\s*/,''),
      }));

      const ecoArr: any[] = Array.isArray(body.economia?.itens) ? body.economia.itens : (Array.isArray(body.economia) ? body.economia : []);
      const ecoRows = ecoArr.map((r: any) => ({
        report_id,
        especialidade: r.especialidade ?? r.nome ?? r.name,
        n_consultas: Number(r.consultas ?? r.qtd ?? r.n) || 0,
        valor_medio_brl: toNum(r.valor_medio_brl ?? r.v_medio),
        valor_total_brl: toNum(r.valor_total_brl ?? r.v_total),
      }));

      const tasks: Promise<any>[] = [];
      
      if (diagRows.length > 0) {
        tasks.push(
          supabase.from("health_report_diagnoses").delete().eq("report_id", report_id)
            .then(() => supabase.from("health_report_diagnoses").insert(diagRows, { returning: "minimal" }))
        );
      }
      
      if (ecoRows.length > 0) {
        tasks.push(
          supabase.from("health_report_economy").delete().eq("report_id", report_id)
            .then(() => supabase.from("health_report_economy").insert(ecoRows, { returning: "minimal" }))
        );
      }

      if (tasks.length > 0) {
        await Promise.all(tasks);
      }
    } catch (err) {
      console.error("Background processing error:", err);
    }
  };

  // Processa em background sem esperar
  EdgeRuntime.waitUntil(processChildren());

  return response;
}

export default handler;
