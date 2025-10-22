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

  // Valida secret
  const secret = req.headers.get("x-webhook-secret") ?? "";
  const WEBHOOK_SECRET = Deno.env.get("HEALTH_WEBHOOK_SECRET") ?? "";
  if (!WEBHOOK_SECRET || secret !== WEBHOOK_SECRET) {
    return json({ ok: false, error: "unauthorized" }, 401);
  }

  // Valida JSON
  let body: any;
  try { 
    body = await req.json(); 
  } catch { 
    return json({ ok: false, error: "invalid-json" }, 400); 
  }

  // Valida campos mínimos
  const empresa = String(body.empresa || "").trim();
  if (!empresa) {
    return json({ ok: false, error: "missing-empresa" }, 400);
  }

  // Insere na fila RAPIDAMENTE
  try {
    const url = Deno.env.get("SUPABASE_URL")!;
    const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(url, key);

    const { data, error } = await supabase
      .from("health_reports_queue")
      .insert({ payload: body })
      .select("id")
      .single();

    if (error) {
      console.error("Queue insert error:", error);
      return json({ ok: false, error: "queue-error" }, 500);
    }

    return json({ ok: true, queue_id: data.id, status: "queued" }, 202);
  } catch (err) {
    console.error("Unexpected error:", err);
    return json({ ok: false, error: "server-error" }, 500);
  }
}

export default handler;
