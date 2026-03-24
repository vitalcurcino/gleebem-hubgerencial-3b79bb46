import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "../../integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { Badge } from "../ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select";
import { Users, FileSpreadsheet, UserPlus, Timer, Clock } from "lucide-react";
import { subDays, startOfMonth, endOfMonth, subMonths } from "date-fns";

type AgentMetrics = {
  user_id: string;
  name: string;
  total: number;
  aprovados: number;
  negados: number;
  pendentes: number;
  sla_avg: number | null;
  planilha: number;
  individual: number;
};

const PERIOD_OPTIONS = [
  { value: "7d", label: "ÃƒÅ¡ltimos 7 dias" },
  { value: "30d", label: "ÃƒÅ¡ltimos 30 dias" },
  { value: "this_month", label: "MÃƒÂªs atual" },
  { value: "last_month", label: "MÃƒÂªs anterior" },
  { value: "all", label: "Todos" },
];

function getDateRange(period: string) {
  const now = new Date();
  switch (period) {
    case "7d":
      return { from: subDays(now, 7).toISOString(), to: now.toISOString() };
    case "30d":
      return { from: subDays(now, 30).toISOString(), to: now.toISOString() };
    case "this_month":
      return { from: startOfMonth(now).toISOString(), to: endOfMonth(now).toISOString() };
    case "last_month": {
      const last = subMonths(now, 1);
      return { from: startOfMonth(last).toISOString(), to: endOfMonth(last).toISOString() };
    }
    default:
      return { from: null, to: null };
  }
}

export function AgentMetricsDashboard() {
  const [period, setPeriod] = useState("30d");

  const { data: slaConfig } = useQuery({
    queryKey: ["sla-config"],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("sla_business_hours")
        .select("sla_target_minutes")
        .limit(1)
        .single();
      if (error) throw error;
      return data as { sla_target_minutes: number };
    },
  });

  const { data: metrics, isLoading } = useQuery({
    queryKey: ["agent-metrics", period],
    queryFn: async () => {
      const range = getDateRange(period);

      // Fetch agents from sla_registration_agents
      const { data: agentRows } = await (supabase as any)
        .from("sla_registration_agents")
        .select("user_id, is_active");

      if (!agentRows || agentRows.length === 0) return [];

      const userIds = agentRows.map((r: any) => r.user_id);

      const { data: profiles } = await supabase
        .from("profiles")
        .select("id, name, email")
        .in("id", userIds);

      const profileMap = new Map(
        profiles?.map((p) => [p.id, p.name || p.email || "Sem nome"]) || []
      );

      let query = (supabase as any)
        .from("vida_registrations")
        .select("assigned_to, status, registration_type, sla_minutes, created_at")
        .in("assigned_to", userIds);

      if (range.from) query = query.gte("created_at", range.from);
      if (range.to) query = query.lte("created_at", range.to);

      const { data: registrations } = await query;
      const regs = (registrations || []) as any[];

      const agentMap = new Map<string, AgentMetrics>();
      for (const row of agentRows) {
        agentMap.set(row.user_id, {
          user_id: row.user_id,
          name: profileMap.get(row.user_id) || "Sem nome",
          total: 0,
          aprovados: 0,
          negados: 0,
          pendentes: 0,
          sla_avg: null,
          planilha: 0,
          individual: 0,
        });
      }

      for (const reg of regs) {
        if (!reg.assigned_to) continue;
        const agent = agentMap.get(reg.assigned_to);
        if (!agent) continue;

        agent.total++;
        if (reg.status === "aprovado") agent.aprovados++;
        else if (reg.status === "negado") agent.negados++;
        else agent.pendentes++;

        if (reg.registration_type === "importacao") agent.planilha++;
        else agent.individual++;

        if (reg.sla_minutes != null) {
          const resolved = agent.aprovados + agent.negados;
          if (resolved > 0) {
            const prevResolved = resolved - 1;
            const currentSum = (agent.sla_avg || 0) * prevResolved;
            agent.sla_avg = (currentSum + reg.sla_minutes) / resolved;
          }
        }
      }

      return Array.from(agentMap.values()).sort((a, b) => b.total - a.total);
    },
  });

  const slaTarget = slaConfig?.sla_target_minutes || 120;

  const formatSLA = (minutes: number | null) => {
    if (minutes == null) return "-";
    if (minutes < 60) return `${Math.round(minutes)}min`;
    const h = Math.floor(minutes / 60);
    const m = Math.round(minutes % 60);
    return m > 0 ? `${h}h ${m}min` : `${h}h`;
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold flex items-center gap-2">
          <Users className="h-5 w-5" />
          MÃƒÂ©tricas por Agente
        </h3>
        <Select value={period} onValueChange={setPeriod}>
          <SelectTrigger className="w-[180px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {PERIOD_OPTIONS.map((opt) => (
              <SelectItem key={opt.value} value={opt.value}>
                {opt.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <div className="text-center py-8 text-muted-foreground">Carregando mÃƒÂ©tricas...</div>
      ) : !metrics || metrics.length === 0 ? (
        <div className="text-center py-8 text-muted-foreground">
          Nenhum agente de cadastro configurado. VÃƒÂ¡ em ConfiguraÃƒÂ§ÃƒÂµes para ativar agentes.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {metrics.map((agent) => (
            <Card key={agent.user_id}>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">{agent.name}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="p-2 rounded-lg bg-muted/50">
                    <p className="text-lg font-bold">{agent.total}</p>
                    <p className="text-xs text-muted-foreground">Total</p>
                  </div>
                  <div className="p-2 rounded-lg bg-primary/10">
                    <p className="text-lg font-bold text-primary">{agent.aprovados}</p>
                    <p className="text-xs text-muted-foreground">Aprovados</p>
                  </div>
                  <div className="p-2 rounded-lg bg-destructive/10">
                    <p className="text-lg font-bold text-destructive">{agent.negados}</p>
                    <p className="text-xs text-muted-foreground">Negados</p>
                  </div>
                </div>

                <div className="flex items-center justify-between p-2 rounded-lg border">
                  <div className="flex items-center gap-2">
                    <Timer className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm">SLA MÃƒÂ©dio</span>
                  </div>
                  <Badge
                    variant={
                      agent.sla_avg == null
                        ? "secondary"
                        : agent.sla_avg <= slaTarget
                        ? "default"
                        : "destructive"
                    }
                  >
                    {formatSLA(agent.sla_avg)}
                  </Badge>
                </div>

                <div className="flex items-center gap-4 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <UserPlus className="h-3 w-3" />
                    {agent.individual} individuais
                  </span>
                  <span className="flex items-center gap-1">
                    <FileSpreadsheet className="h-3 w-3" />
                    {agent.planilha} planilhas
                  </span>
                </div>

                {agent.pendentes > 0 && (
                  <div className="flex items-center gap-2 text-xs">
                    <Clock className="h-3 w-3 text-muted-foreground" />
                    <span className="text-muted-foreground">{agent.pendentes} pendente{agent.pendentes > 1 ? "s" : ""}</span>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
