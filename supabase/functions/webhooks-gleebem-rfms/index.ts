// webhooks-gleebem-rfms
// Webhook para processar análises RFMS com campos completos

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const WEBHOOK_SECRET = Deno.env.get("RFMS_WEBHOOK_SECRET")!;
const db = createClient(SUPABASE_URL, SERVICE_KEY);

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-webhook-secret',
};

// Utility functions
function toNum(v: any, d: number | null = null): number | null {
  if (v === undefined || v === null || v === "") return d;
  const n = Number(v);
  return Number.isFinite(n) ? n : d;
}

function toBool(v: any): boolean | null {
  if (typeof v === "boolean") return v;
  if (typeof v === "string") return v.toLowerCase() === "true";
  return null;
}

function normStr(v: any): string | null {
  return (v ?? null)?.toString()?.trim() || null;
}

function json(obj: unknown, status = 200) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" }
  });
}

Deno.serve(async (req) => {
  const requestId = crypto.randomUUID();

  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    console.log(`[webhooks-gleebem-rfms] ${req.method} request received - RequestID: ${requestId}`);

    if (req.method !== "POST") {
      return json({ ok: false, error: "not-found" }, 404);
    }

    const secret = req.headers.get("x-webhook-secret") ?? "";
    if (!WEBHOOK_SECRET || secret !== WEBHOOK_SECRET) {
      console.log(`[webhooks-gleebem-rfms] Unauthorized attempt - RequestID: ${requestId}`);
      return json({ ok: false, error: "unauthorized", requestId }, 401);
    }

    let body: any;
    try {
      body = await req.json();
    } catch {
      console.log(`[webhooks-gleebem-rfms] Invalid JSON - RequestID: ${requestId}`);
      return json({ ok: false, error: "invalid-json", requestId }, 400);
    }

    const generated_at = new Date(body.generated_at ?? new Date()).toISOString();
    const items = Array.isArray(body.items) ? body.items : [];

    if (items.length === 0) {
      console.log(`[webhooks-gleebem-rfms] No items in payload - RequestID: ${requestId}`);
      return json({ ok: false, error: "no-items", requestId }, 400);
    }

    const rows = items
      .map((item: any) => {
        const raw = item.raw ?? {};
        const customer_id = normStr(item.customer_id ?? raw.EMPRESA);
        if (!customer_id) return null;

        const recency_days = toNum(item.recency_days ?? raw.recencyDias ?? raw.R ?? null);
        const frequency = toNum(item.frequency ?? raw.F ?? raw.freq30d ?? null);
        const monetary = toNum(item.monetary ?? raw.M ?? raw.valor_total_mes ?? null);
        const score = normStr(item.score ?? raw.rfm);
        const segment = normStr(item.segment ?? raw.status);

        return {
          source: body.source ?? "gleebem",
          generated_at,
          customer_id,
          recency_days,
          frequency,
          monetary,
          score,
          segment,
          raw: item.raw ?? {},

          // Campos de negócio
          empresa: normStr(raw.EMPRESA),
          status: normStr(raw.status),
          motivo: normStr(raw.motivo),
          prioridade_int: toNum(raw.prioridade),
          recomendacao: normStr(raw.recomendacao),

          // RFM e variações
          r: toNum(raw.R),
          f: toNum(raw.F),
          m: toNum(raw.M),
          rfm: normStr(raw.rfm),
          recency_dias: toNum(raw.recencyDias),

          // Métricas operacionais/comerciais
          freq30d: toNum(raw.freq30d),
          sinistralidade30: toNum(raw.sinistralidade30),
          sinistralidade: toNum(raw.sinistralidade),
          csat_medio: toNum(raw.csatMedio),
          tempo_medio_espera_s: toNum(raw.tempoMedioEsperaS),
          especialidade_principal: normStr(raw.especialidadePrincipal),
          vidas_ativas: toNum(raw.vidasAtivas),

          // Financeiro / cobrança
          mes_referencia: normStr(raw.mes_referencia),
          pagamento_status_mes: normStr(raw.pagamentoStatusMes),
          valor_total_mes: toNum(raw.valor_total_mes),
          valor_pago_mes: toNum(raw.valor_pago_mes),
          valor_em_aberto_mes: toNum(raw.valor_em_aberto_mes),
          faturas_mes: toNum(raw.faturas_mes),
          faturas_pagas_mes: toNum(raw.faturas_pagas_mes),
          pagante: toBool(raw.pagante),
          needs_ids: toBool(raw.needs_ids)
        };
      })
      .filter(Boolean);

    if (rows.length === 0) {
      console.log(`[webhooks-gleebem-rfms] No valid items after filtering - RequestID: ${requestId}`);
      return json({ ok: false, error: "no-valid-items", requestId }, 400);
    }

    console.log(`[webhooks-gleebem-rfms] Processing ${rows.length} items - RequestID: ${requestId}`);

    const { data, error } = await db
      .from("rfms_analyses")
      .upsert(rows, { onConflict: "customer_id,generated_at", ignoreDuplicates: false })
      .select();

    if (error) {
      console.error(`[webhooks-gleebem-rfms] DB error - RequestID: ${requestId}:`, error);
      return json({ ok: false, error: "database-error", details: error.message, requestId }, 500);
    }

    console.log(`[webhooks-gleebem-rfms] Successfully upserted ${data?.length ?? 0} records - RequestID: ${requestId}`);
    return json({ ok: true, upserted: data?.length ?? 0, requestId });
    
  } catch (e) {
    console.error(`[webhooks-gleebem-rfms] Unhandled error - RequestID: ${requestId}:`, e);
    return json({ ok: false, error: "unhandled", details: String(e), requestId }, 500);
  }
});
