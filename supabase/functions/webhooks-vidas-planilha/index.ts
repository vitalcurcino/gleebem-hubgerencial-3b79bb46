import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const body = await req.json();

    // Accept both single object and array
    const records: any[] = Array.isArray(body) ? body : [body];

    if (records.length === 0) {
      return new Response(JSON.stringify({ error: "No records provided" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const rows = records.map((r) => {
      // Convert DD/MM/YYYY to YYYY-MM-DD if needed
      let birthDate = r.birth_date || r.data_nascimento || null;
      if (birthDate && /^\d{2}\/\d{2}\/\d{4}$/.test(birthDate)) {
        const [dd, mm, yyyy] = birthDate.split("/");
        birthDate = `${yyyy}-${mm}-${dd}`;
      }

      return {
        full_name: r.full_name || r.nome_completo || r.nome || null,
        cpf: r.cpf || null,
        birth_date: birthDate,
        mother_name: r.mother_name || r.nome_mae || null,
        gender: r.gender || r.genero || null,
        cellphone: r.cellphone || r.telefone || null,
        email: r.email || null,
        zip_code: r.zip_code || r.cep || null,
        address: r.address || r.endereco || null,
        neighborhood: r.neighborhood || r.bairro || null,
        city: r.city || r.cidade || null,
        state: r.state || r.estado || r.uf || null,
        holder_type: r.holder_type || r.tipo_titular || "titular",
        holder_cpf: r.holder_cpf || r.cpf_titular || null,
        company_name: r.company_name || r.empresa || null,
        company_code: r.company_code || r.codigo_empresa || null,
        company_id: r.company_id || null,
        action_type: r.action_type || r.tipo_acao || "cadastro",
        registration_type: r.registration_type || "planilha_n8n",
        selected_services: r.selected_services || r.servicos
          ? (typeof (r.selected_services || r.servicos) === "string"
            ? (r.selected_services || r.servicos).split(",").map((s: string) => s.trim())
            : (r.selected_services || r.servicos))
          : [],
        status: "pendente",
        source: r.source || "n8n_planilha",
        observations: r.observations || r.observacoes || null,
      };
    });

    const { data, error } = await supabase
      .from("vida_registrations")
      .insert(rows)
      .select("id, full_name, status");

    if (error) {
      console.error("Insert error:", error);
      return new Response(
        JSON.stringify({ error: error.message, details: error.details }),
        {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    console.log(`Inserted ${data.length} records from spreadsheet webhook`);

    return new Response(
      JSON.stringify({
        success: true,
        inserted: data.length,
        records: data,
      }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (err) {
    console.error("Webhook error:", err);
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : "Unknown error" }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
