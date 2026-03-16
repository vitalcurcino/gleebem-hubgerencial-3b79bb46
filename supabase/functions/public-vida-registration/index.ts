import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3';

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  // CORS preflight
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Service role client para inserir sem autenticação
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const N8N_WEBHOOK_URL = Deno.env.get("N8N_WEBHOOK_URL");
    
    // Aceita JSON ou FormData
    const contentType = req.headers.get('content-type') || '';
    let payload: any;
    let mainFile: File | null = null;
    
    if (contentType.includes('multipart/form-data')) {
      const formData = await req.formData();
      const payloadStr = formData.get("payload");
      mainFile = formData.get("file") as File | null;
      
      if (!payloadStr || typeof payloadStr !== "string") {
        return new Response(JSON.stringify({ ok: false, error: "Missing payload" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      payload = JSON.parse(payloadStr);
    } else {
      payload = await req.json();
    }

    // Validação do código da empresa ou form_id
    const { companyCode, formId, partnerFormId, registrations } = payload;
    
    let company: any = null;
    let resolvedFormId: string | null = formId || null;
    let resolvedPartnerFormId: string | null = partnerFormId || null;
    let resolvedPartnerUserId: string | null = null;
    let resolvedPartnerCompanyId: string | null = null;
    let resolvedSource: string = 'direct';
    
    // Se tem partnerFormId, buscar o formulário de parceiro
    if (partnerFormId) {
      const { data: pFormData, error: pFormError } = await supabase
        .from('partner_forms')
        .select('id, partner_user_id, partner_company_id, partner_companies(name, cnpj)')
        .eq('id', partnerFormId)
        .eq('is_active', true)
        .single();
      
      if (pFormError || !pFormData) {
        console.error('Partner form lookup error:', pFormError);
        return new Response(JSON.stringify({ ok: false, error: "Formulário de parceiro não encontrado" }), {
          status: 404,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      
      resolvedPartnerUserId = pFormData.partner_user_id;
      resolvedPartnerCompanyId = pFormData.partner_company_id;
      resolvedSource = 'partner';
      
      const partnerCompany = pFormData.partner_companies as any;
      // company_id must be null for partner registrations — partner_company_id is tracked separately
      // using pFormData.partner_company_id as company_id would violate the FK to the `companies` table
      company = { 
        id: null, 
        name: partnerCompany?.name || 'Empresa Parceira', 
        public_code: null, 
        cnpj: partnerCompany?.cnpj || null 
      };
    } else if (formId) {
      // Se tem formId, buscar o form e a empresa (vida_forms)
      const { data: formData, error: formError } = await supabase
        .from('vida_forms')
        .select('id, company_id, company_name')
        .eq('id', formId)
        .eq('is_active', true)
        .single();
      
      if (formError || !formData) {
        console.error('Form lookup error:', formError);
        return new Response(JSON.stringify({ ok: false, error: "Formulário não encontrado" }), {
          status: 404,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      
      if (formData.company_id) {
        const { data: companyData } = await supabase
          .from('companies')
          .select('id, name, public_code, cnpj')
          .eq('id', formData.company_id)
          .single();
        company = companyData;
      } else {
        company = { id: null, name: formData.company_name, public_code: null, cnpj: null };
      }
    } else if (companyCode) {
      // Buscar empresa pelo código público ou CNPJ
      const { data: companyData, error: companyError } = await supabase
        .from('companies')
        .select('id, name, public_code, cnpj')
        .or(`public_code.eq.${companyCode},cnpj.eq.${companyCode.replace(/\D/g, '')}`)
        .single();

      if (companyError || !companyData) {
        console.error('Company lookup error:', companyError);
        return new Response(JSON.stringify({ ok: false, error: "Empresa não encontrada" }), {
          status: 404,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      company = companyData;
    } else {
      return new Response(JSON.stringify({ ok: false, error: "Código da empresa ou formulário é obrigatório" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Gerar session_id para agrupar múltiplos cadastros
    const sessionId = payload.sessionId || crypto.randomUUID();
    
    // Metadados da requisição
    const ipAddress = req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || '';
    const userAgent = req.headers.get('user-agent') || '';

    // Processar cada registro
    const results = [];
    const regsToProcess = Array.isArray(registrations) ? registrations : [payload];

    for (const reg of regsToProcess) {
      // Sanitizar strings
      const sanitize = (str: string | undefined | null): string | null => {
        if (!str) return null;
        return String(str).replace(/[<>]/g, '').trim().substring(0, 500);
      };

      const registrationData = {
        company_id: company.id,
        company_code: company.public_code || company.cnpj,
        company_name: company.name,
        action_type: reg.actionType || 'cadastro',
        registration_type: reg.registrationType || 'individual',
        full_name: sanitize(reg.fullName),
        cpf: sanitize(reg.cpf)?.replace(/\D/g, ''),
        birth_date: reg.birthDate
          ? reg.birthDate.replace(/^(\d{2})\/(\d{2})\/(\d{4})$/, '$3-$2-$1')
          : null,
        mother_name: sanitize(reg.motherName),
        gender: sanitize(reg.gender),
        cellphone: sanitize(reg.cellphone)?.replace(/\D/g, ''),
        email: sanitize(reg.email),
        address: [sanitize(reg.address), sanitize(reg.addressNumber)].filter(Boolean).join(', '),
        neighborhood: sanitize(reg.neighborhood),
        city: sanitize(reg.city),
        state: sanitize(reg.state),
        zip_code: sanitize(reg.zipCode)?.replace(/\D/g, ''),
        holder_type: sanitize(reg.holderType),
        holder_cpf: sanitize(reg.holderCpf)?.replace(/\D/g, ''),
        service_type: sanitize(reg.serviceType),
        selected_services: reg.selectedServices || [],
        observations: sanitize(reg.observations),
        file_url: reg.fileUrl || null,
        file_name: reg.fileName || null,
        form_id: resolvedFormId,
        partner_form_id: resolvedPartnerFormId,
        partner_user_id: resolvedPartnerUserId,
        partner_company_id: resolvedPartnerCompanyId,
        source: resolvedSource,
        status: 'pendente',
        session_id: sessionId,
        ip_address: ipAddress.substring(0, 45),
        user_agent: userAgent.substring(0, 500),
        n8n_sent: false,
      };

      // Inserir no banco
      const { data: insertedReg, error: insertError } = await supabase
        .from('vida_registrations')
        .insert(registrationData)
        .select()
        .single();

      if (insertError) {
        console.error('Insert error:', insertError);
        results.push({ success: false, error: insertError.message, cpf: reg.cpf });
        continue;
      }

      // Resolve assigned agent for n8n routing
      let assignedAgent: { userId: string; name: string | null; email: string | null } | null = null;
      if (insertedReg?.assigned_to) {
        const { data: agentProfile } = await supabase
          .from('profiles')
          .select('id, name, email')
          .eq('id', insertedReg.assigned_to)
          .single();
        if (agentProfile) {
          assignedAgent = { userId: agentProfile.id, name: agentProfile.name, email: agentProfile.email };
        }
      }

      // Enviar para n8n (se configurado)
      if (N8N_WEBHOOK_URL) {
        try {
          const n8nPayload = {
            source: 'public_registration',
            registration_id: insertedReg.id,
            assignedAgent,
            company: {
              id: company.id,
              name: company.name,
              code: company.public_code,
              cnpj: company.cnpj,
            },
            action_type: registrationData.action_type,
            registration_type: registrationData.registration_type,
            beneficiary: {
              full_name: registrationData.full_name,
              cpf: registrationData.cpf,
              birth_date: registrationData.birth_date,
              mother_name: registrationData.mother_name,
              gender: registrationData.gender,
              cellphone: registrationData.cellphone,
              email: registrationData.email,
              address: registrationData.address,
              neighborhood: registrationData.neighborhood,
              city: registrationData.city,
              state: registrationData.state,
              zip_code: registrationData.zip_code,
              holder_type: registrationData.holder_type,
              holder_cpf: registrationData.holder_cpf,
            },
            services: {
              type: registrationData.service_type,
              selected: registrationData.selected_services,
            },
            observations: registrationData.observations,
            session_id: sessionId,
            created_at: new Date().toISOString(),
          };

          const n8nResponse = await fetch(N8N_WEBHOOK_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(n8nPayload),
          });

          if (n8nResponse.ok) {
            // Atualizar registro com status de envio n8n
            await supabase
              .from('vida_registrations')
              .update({ n8n_sent: true, n8n_sent_at: new Date().toISOString() })
              .eq('id', insertedReg.id);
          }
        } catch (n8nError) {
          console.error('n8n send error:', n8nError);
          // Não falha o cadastro se n8n falhar
        }
      }

      results.push({ 
        success: true, 
        id: insertedReg.id, 
        name: registrationData.full_name,
        cpf: registrationData.cpf 
      });
    }

    const allSuccess = results.every(r => r.success);
    const successCount = results.filter(r => r.success).length;

    return new Response(JSON.stringify({ 
      ok: allSuccess,
      sessionId,
      results,
      summary: {
        total: results.length,
        success: successCount,
        failed: results.length - successCount,
      }
    }), {
      status: allSuccess ? 200 : 207, // 207 Multi-Status if partial
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  } catch (e) {
    console.error('Unexpected error:', e);
    return new Response(JSON.stringify({ ok: false, error: (e as Error)?.message || String(e) }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
