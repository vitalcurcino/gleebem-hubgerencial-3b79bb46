// deno-lint-ignore-file no-explicit-any
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const json = (data: any, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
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
    return json({ ok:false, error:"missing-fields", details: {empresa, periodo_inicio, periodo_fim} }, 400);
  }

  const url = Deno.env.get("SUPABASE_URL")!;
  const key = Deno.env.get("SUPABASE_ANON_KEY")!;
  const supabase = createClient(url, key, { auth: { persistSession: false } });

  const toNum = (v: any) => (v == null || v === "") ? null : Number(String(v).replace(/\./g,'').replace(',','.'));
  const toDate = (s: any) => (s ? new Date(String(s)) : null);

  const header = {
    empresa,
    periodo_inicio: toDate(periodo_inicio)?.toISOString().slice(0,10),
    periodo_fim:    toDate(periodo_fim)?.toISOString().slice(0,10),
    total_consultas: Number(body.metricas?.consultas ?? body.total_consultas ?? 0) || 0,
    total_usuarios:  Number(body.metricas?.usuarios  ?? body.total_usuarios  ?? 0) || null,
    media_espera_min: toNum(body.metricas?.espera_min || body.media_espera_min || body.media_espera),
    csat: toNum(body.metricas?.csat ?? body.csat),
    especialidade_principal: body.metricas?.especialidade_principal || body.especialidade_principal || null,
    economia_total_brl: toNum(body.economia?.total_brl || body.economia_total_brl),
    source: body.source || "gleebem",
    raw: body,
  };

  const { data: report, error: e1 } = await supabase
    .from("health_reports")
    .upsert(header, { onConflict: "empresa,periodo_inicio,periodo_fim" })
    .select("*")
    .single();
  if (e1) return json({ ok:false, error:"database-error", step:"upsert-report", details:e1.message }, 500);

  const report_id = report.id;

  await supabase.from("health_report_diagnoses").delete().eq("report_id", report_id);
  await supabase.from("health_report_economy").delete().eq("report_id", report_id);

  const diags: any[] = Array.isArray(body.diagnosticos) ? body.diagnosticos : [];
  if (diags.length) {
    const rows = diags.map((d: any, i: number) => ({
      report_id,
      rank: Number(d.rank ?? i+1),
      code: d.code ?? d.codigo ?? null,
      name: d.name ?? d.nome ?? String(d).replace(/^\d+\.\s*/,''),
    }));
    const { error: e2 } = await supabase.from("health_report_diagnoses").insert(rows);
    if (e2) return json({ ok:false, error:"database-error", step:"insert-diags", details:e2.message }, 500);
  }

  const eco: any[] = Array.isArray(body.economia?.itens) ? body.economia.itens : (Array.isArray(body.economia) ? body.economia : []);
  if (eco.length) {
    const rows = eco.map((r: any) => ({
      report_id,
      especialidade: r.especialidade ?? r.nome ?? r.name,
      n_consultas: Number(r.consultas ?? r.qtd ?? r.n) || 0,
      valor_medio_brl: toNum(r.valor_medio_brl ?? r.v_medio),
      valor_total_brl: toNum(r.valor_total_brl ?? r.v_total),
    }));
    const { error: e3 } = await supabase.from("health_report_economy").insert(rows);
    if (e3) return json({ ok:false, error:"database-error", step:"insert-economy", details:e3.message }, 500);
  }

  return json({ ok: true, report_id });
}

export default handler;
