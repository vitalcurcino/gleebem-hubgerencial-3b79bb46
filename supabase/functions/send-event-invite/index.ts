import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { Resend } from "https://esm.sh/resend@2.0.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

const EVENT_TYPE_LABELS: Record<string, string> = {
  general: "Geral",
  meeting: "Reunião",
  deadline: "Prazo",
  celebration: "Celebração",
  training: "Treinamento",
};

function formatDate(dateStr: string): string {
  const date = new Date(dateStr + "T12:00:00");
  return date.toLocaleDateString("pt-BR", {
    weekday: "long",
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

function formatTime(timeStr: string | null): string {
  if (!timeStr) return "";
  return timeStr.slice(0, 5);
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const resendApiKey = Deno.env.get("RESEND_API_KEY");
    if (!resendApiKey) {
      throw new Error("RESEND_API_KEY not configured");
    }

    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(
        JSON.stringify({ error: "Unauthorized" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    
    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    // Validate user
    const token = authHeader.replace("Bearer ", "");
    const { data: claimsData, error: claimsError } = await supabase.auth.getClaims(token);
    if (claimsError || !claimsData?.claims) {
      return new Response(
        JSON.stringify({ error: "Unauthorized" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const { event_id } = await req.json();
    if (!event_id) {
      throw new Error("event_id is required");
    }

    // Fetch event details
    const { data: event, error: eventError } = await supabase
      .from("company_events")
      .select("*")
      .eq("id", event_id)
      .single();

    if (eventError || !event) {
      throw new Error("Event not found");
    }

    // Fetch attendees
    const { data: attendees, error: attendeesError } = await supabase
      .from("event_attendees")
      .select("id, email, name")
      .eq("event_id", event_id);

    if (attendeesError) {
      throw new Error("Failed to fetch attendees");
    }

    if (!attendees || attendees.length === 0) {
      return new Response(
        JSON.stringify({ success: false, message: "Nenhum participante para enviar convite" }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const resend = new Resend(resendApiKey);

    // Build email content
    const eventDate = formatDate(event.event_date);
    const eventTime = formatTime(event.event_time);
    const endTime = formatTime(event.end_time);
    const eventType = EVENT_TYPE_LABELS[event.event_type] || event.event_type;

    let timeInfo = "";
    if (eventTime) {
      timeInfo = endTime ? `${eventTime} - ${endTime}` : `às ${eventTime}`;
    }

    const emailHtml = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
      </head>
      <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; margin: 0; padding: 0; background-color: #f4f4f5;">
        <div style="max-width: 600px; margin: 0 auto; padding: 40px 20px;">
          <div style="background: white; border-radius: 12px; padding: 32px; box-shadow: 0 1px 3px rgba(0,0,0,0.1);">
            <div style="text-align: center; margin-bottom: 24px;">
              <div style="display: inline-block; background: #3b82f6; color: white; padding: 8px 16px; border-radius: 20px; font-size: 12px; font-weight: 600; text-transform: uppercase;">
                ${eventType}
              </div>
            </div>
            
            <h1 style="margin: 0 0 24px 0; font-size: 24px; font-weight: 700; color: #18181b; text-align: center;">
              ${event.title}
            </h1>
            
            <div style="background: #f4f4f5; border-radius: 8px; padding: 16px; margin-bottom: 24px;">
              <div style="display: flex; align-items: center; margin-bottom: 8px;">
                <span style="font-size: 16px; margin-right: 8px;">📅</span>
                <span style="color: #18181b; font-weight: 500;">${eventDate}</span>
              </div>
              ${timeInfo ? `
              <div style="display: flex; align-items: center;">
                <span style="font-size: 16px; margin-right: 8px;">🕐</span>
                <span style="color: #18181b; font-weight: 500;">${timeInfo}</span>
              </div>
              ` : ""}
            </div>
            
            ${event.description ? `
            <div style="margin-bottom: 24px;">
              <h3 style="margin: 0 0 8px 0; font-size: 14px; color: #71717a; text-transform: uppercase; font-weight: 600;">Descrição</h3>
              <p style="margin: 0; color: #3f3f46; line-height: 1.6;">${event.description}</p>
            </div>
            ` : ""}
            
            <div style="text-align: center; padding-top: 16px; border-top: 1px solid #e4e4e7;">
              <p style="margin: 0; color: #71717a; font-size: 14px;">
                Você foi convidado para este evento pela Gleebem.
              </p>
            </div>
          </div>
        </div>
      </body>
      </html>
    `;

    // Send emails to all attendees
    const emailPromises = attendees.map((attendee) =>
      resend.emails.send({
        from: "Gleebem <eventos@gleebem.com.br>",
        to: [attendee.email],
        subject: `Convite: ${event.title}`,
        html: emailHtml,
      })
    );

    const results = await Promise.allSettled(emailPromises);
    
    // Update invite_sent_at for successful sends
    const now = new Date().toISOString();
    const successfulIds = attendees
      .filter((_, index) => results[index].status === "fulfilled")
      .map((a) => a.id);

    if (successfulIds.length > 0) {
      await supabase
        .from("event_attendees")
        .update({ invite_sent_at: now })
        .in("id", successfulIds);
    }

    const successCount = results.filter((r) => r.status === "fulfilled").length;
    const failCount = results.filter((r) => r.status === "rejected").length;

    return new Response(
      JSON.stringify({
        success: true,
        sent: successCount,
        failed: failCount,
        message: failCount > 0
          ? `${successCount} convite(s) enviado(s), ${failCount} falha(s)`
          : `${successCount} convite(s) enviado(s) com sucesso!`,
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: any) {
    console.error("Error in send-event-invite:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
