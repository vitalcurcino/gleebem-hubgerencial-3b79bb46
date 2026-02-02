import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";
import { Users, Phone, CheckCircle, Calendar, TrendingUp, Clock, Target } from "lucide-react";

interface CallLog {
  id: string;
  prospect_id: string;
  sdr_id: string;
  sdr_name: string | null;
  called_at: string;
  status: string;
  outcome: string | null;
}

interface Prospect {
  id: string;
  segmento: string | null;
}

interface SDRPerformance {
  name: string;
  ligacoes: number;
  atendidos: number;
  reunioes: number;
  conversao: number;
}

export function ProspectingDashboard() {
  const [loading, setLoading] = useState(true);
  const [prospects, setProspects] = useState<Prospect[]>([]);
  const [callLogs, setCallLogs] = useState<CallLog[]>([]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [prospectsRes, logsRes] = await Promise.all([
          supabase.from("outbound_prospects").select("id, segmento"),
          supabase.from("outbound_call_logs").select("*").order("called_at", { ascending: false })
        ]);

        if (prospectsRes.data) setProspects(prospectsRes.data);
        if (logsRes.data) setCallLogs(logsRes.data);
      } catch (error) {
        console.error("Erro ao buscar dados:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  // Calculate funnel metrics
  const totalProspects = prospects.length;
  const contactedProspects = new Set(callLogs.map(l => l.prospect_id)).size;
  const answeredProspects = new Set(
    callLogs.filter(l => l.status === "atendeu").map(l => l.prospect_id)
  ).size;
  const meetingsScheduled = callLogs.filter(l => l.outcome === "agendou_reuniao").length;

  const funnelData = [
    { name: "Total Leads", value: totalProspects, percent: 100 },
    { name: "Contatados", value: contactedProspects, percent: totalProspects > 0 ? (contactedProspects / totalProspects) * 100 : 0 },
    { name: "Atenderam", value: answeredProspects, percent: totalProspects > 0 ? (answeredProspects / totalProspects) * 100 : 0 },
    { name: "Reuniões", value: meetingsScheduled, percent: totalProspects > 0 ? (meetingsScheduled / totalProspects) * 100 : 0 }
  ];

  // Calculate SDR performance
  const sdrPerformance: SDRPerformance[] = [];
  const sdrMap: Record<string, { ligacoes: number; atendidos: Set<string>; reunioes: number }> = {};
  
  callLogs.forEach(log => {
    const name = log.sdr_name || "Desconhecido";
    if (!sdrMap[name]) {
      sdrMap[name] = { ligacoes: 0, atendidos: new Set(), reunioes: 0 };
    }
    sdrMap[name].ligacoes++;
    if (log.status === "atendeu") {
      sdrMap[name].atendidos.add(log.prospect_id);
    }
    if (log.outcome === "agendou_reuniao") {
      sdrMap[name].reunioes++;
    }
  });

  Object.entries(sdrMap).forEach(([name, data]) => {
    sdrPerformance.push({
      name,
      ligacoes: data.ligacoes,
      atendidos: data.atendidos.size,
      reunioes: data.reunioes,
      conversao: data.ligacoes > 0 ? (data.reunioes / data.ligacoes) * 100 : 0
    });
  });

  sdrPerformance.sort((a, b) => b.reunioes - a.reunioes);

  // Calculate calls by day of week
  const callsByDay: Record<string, number> = {
    "Dom": 0, "Seg": 0, "Ter": 0, "Qua": 0, "Qui": 0, "Sex": 0, "Sáb": 0
  };
  const dayNames = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
  
  callLogs.forEach(log => {
    const day = new Date(log.called_at).getDay();
    callsByDay[dayNames[day]]++;
  });

  const callsByDayData = dayNames.map(day => ({ name: day, ligacoes: callsByDay[day] }));

  // Calculate calls by hour
  const callsByHour: Record<number, { total: number; atendeu: number }> = {};
  callLogs.forEach(log => {
    const hour = new Date(log.called_at).getHours();
    if (!callsByHour[hour]) {
      callsByHour[hour] = { total: 0, atendeu: 0 };
    }
    callsByHour[hour].total++;
    if (log.status === "atendeu") {
      callsByHour[hour].atendeu++;
    }
  });

  const bestHours = Object.entries(callsByHour)
    .map(([hour, data]) => ({
      hour: parseInt(hour),
      total: data.total,
      atendeu: data.atendeu,
      taxa: data.total > 0 ? (data.atendeu / data.total) * 100 : 0
    }))
    .sort((a, b) => b.taxa - a.taxa)
    .slice(0, 3);

  // Calculate segments performance
  const segmentPerformance: Record<string, { total: number; atendeu: number }> = {};
  prospects.forEach(prospect => {
    const seg = prospect.segmento || "Sem segmento";
    if (!segmentPerformance[seg]) {
      segmentPerformance[seg] = { total: 0, atendeu: 0 };
    }
    segmentPerformance[seg].total++;
  });

  callLogs.forEach(log => {
    if (log.status === "atendeu") {
      const prospect = prospects.find(p => p.id === log.prospect_id);
      const seg = prospect?.segmento || "Sem segmento";
      if (segmentPerformance[seg]) {
        segmentPerformance[seg].atendeu++;
      }
    }
  });

  const topSegments = Object.entries(segmentPerformance)
    .map(([name, data]) => ({
      name,
      total: data.total,
      taxa: data.total > 0 ? (data.atendeu / data.total) * 100 : 0
    }))
    .sort((a, b) => b.taxa - a.taxa)
    .slice(0, 5);

  const COLORS = ["hsl(var(--primary))", "hsl(var(--chart-2))", "hsl(var(--chart-3))", "hsl(var(--chart-4))", "hsl(var(--chart-5))"];

  if (loading) {
    return (
      <div className="flex justify-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">Dashboard de Prospecção</h2>

      {/* Funnel Metrics */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Target className="h-5 w-5" />
            Funil de Conversão
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {funnelData.map((item, index) => (
              <div key={item.name} className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span>{item.name}</span>
                  <span className="font-medium">{item.value} ({item.percent.toFixed(1)}%)</span>
                </div>
                <Progress value={item.percent} className="h-3" />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <div className="grid md:grid-cols-2 gap-6">
        {/* Calls by Day */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Phone className="h-5 w-5" />
              Ligações por Dia da Semana
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={callsByDayData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="ligacoes" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Best Hours */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5" />
              Melhores Horários
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {bestHours.length === 0 ? (
                <p className="text-muted-foreground text-center py-4">Sem dados suficientes</p>
              ) : (
                bestHours.map((item, index) => (
                  <div key={item.hour} className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                    <div className="flex items-center gap-3">
                      <span className="text-2xl">
                        {index === 0 ? "🏆" : index === 1 ? "🥈" : "🥉"}
                      </span>
                      <span className="font-medium">{item.hour}h - {item.hour + 1}h</span>
                    </div>
                    <span className="text-sm text-muted-foreground">
                      {item.taxa.toFixed(0)}% atendimento
                    </span>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* SDR Performance */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Performance por SDR
          </CardTitle>
        </CardHeader>
        <CardContent>
          {sdrPerformance.length === 0 ? (
            <p className="text-muted-foreground text-center py-4">Nenhuma ligação registrada</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-2 px-3">SDR</th>
                    <th className="text-center py-2 px-3">Ligações</th>
                    <th className="text-center py-2 px-3">Atendidos</th>
                    <th className="text-center py-2 px-3">Reuniões</th>
                    <th className="text-center py-2 px-3">Conversão</th>
                  </tr>
                </thead>
                <tbody>
                  {sdrPerformance.map((sdr, index) => (
                    <tr key={sdr.name} className="border-b last:border-0">
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-2">
                          {index === 0 && <span>⭐</span>}
                          {sdr.name}
                        </div>
                      </td>
                      <td className="text-center py-3 px-3">{sdr.ligacoes}</td>
                      <td className="text-center py-3 px-3">{sdr.atendidos}</td>
                      <td className="text-center py-3 px-3">{sdr.reunioes}</td>
                      <td className="text-center py-3 px-3">{sdr.conversao.toFixed(1)}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Top Segments */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5" />
            Melhores Segmentos
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid md:grid-cols-2 gap-4">
            <div className="space-y-3">
              {topSegments.map((seg, index) => (
                <div key={seg.name} className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                  <span className="font-medium">{index + 1}. {seg.name}</span>
                  <span className="text-sm text-muted-foreground">
                    {seg.taxa.toFixed(0)}% ({seg.total} leads)
                  </span>
                </div>
              ))}
              {topSegments.length === 0 && (
                <p className="text-muted-foreground text-center py-4">Sem dados suficientes</p>
              )}
            </div>
            {topSegments.length > 0 && (
              <div className="h-[200px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={topSegments}
                      cx="50%"
                      cy="50%"
                      outerRadius={80}
                      dataKey="total"
                      nameKey="name"
                      label={({ name, percent }) => `${name.substring(0, 10)}... ${(percent * 100).toFixed(0)}%`}
                    >
                      {topSegments.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
