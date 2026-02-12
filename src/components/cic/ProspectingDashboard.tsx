import { useState, useEffect, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line } from "recharts";
import { Users, Phone, Calendar as CalendarIcon, TrendingUp, Clock, Target, Filter } from "lucide-react";
import { format, startOfMonth, endOfMonth, isWithinInterval, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { cn } from "@/lib/utils";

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

  // Filters
  const [dateFrom, setDateFrom] = useState<Date | undefined>(startOfMonth(new Date()));
  const [dateTo, setDateTo] = useState<Date | undefined>(endOfMonth(new Date()));
  const [hourFrom, setHourFrom] = useState<string>("all");
  const [hourTo, setHourTo] = useState<string>("all");
  const [selectedSDR, setSelectedSDR] = useState<string>("all");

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

  // Get unique SDR names
  const sdrNames = useMemo(() => {
    const names = new Set(callLogs.map(l => l.sdr_name || "Desconhecido"));
    return Array.from(names).sort();
  }, [callLogs]);

  // Filtered call logs
  const filteredLogs = useMemo(() => {
    return callLogs.filter(log => {
      const logDate = parseISO(log.called_at);
      
      // Date range filter
      if (dateFrom && dateTo) {
        const end = new Date(dateTo);
        end.setHours(23, 59, 59, 999);
        if (!isWithinInterval(logDate, { start: dateFrom, end })) return false;
      } else if (dateFrom && logDate < dateFrom) return false;
      else if (dateTo) {
        const end = new Date(dateTo);
        end.setHours(23, 59, 59, 999);
        if (logDate > end) return false;
      }

      // Hour range filter
      const logHour = logDate.getHours();
      if (hourFrom !== "all" && logHour < parseInt(hourFrom)) return false;
      if (hourTo !== "all" && logHour > parseInt(hourTo)) return false;

      // SDR filter
      if (selectedSDR !== "all" && (log.sdr_name || "Desconhecido") !== selectedSDR) return false;

      return true;
    });
  }, [callLogs, dateFrom, dateTo, hourFrom, hourTo, selectedSDR]);

  // Funnel metrics from filtered logs
  const totalProspects = prospects.length;
  const contactedProspects = new Set(filteredLogs.map(l => l.prospect_id)).size;
  const answeredProspects = new Set(
    filteredLogs.filter(l => l.status === "atendeu").map(l => l.prospect_id)
  ).size;
  const meetingsScheduled = filteredLogs.filter(l => l.outcome === "agendou_reuniao").length;

  const funnelData = [
    { name: "Total Leads", value: totalProspects, percent: 100 },
    { name: "Contatados", value: contactedProspects, percent: totalProspects > 0 ? (contactedProspects / totalProspects) * 100 : 0 },
    { name: "Atenderam", value: answeredProspects, percent: totalProspects > 0 ? (answeredProspects / totalProspects) * 100 : 0 },
    { name: "Reuniões", value: meetingsScheduled, percent: totalProspects > 0 ? (meetingsScheduled / totalProspects) * 100 : 0 }
  ];

  // Calls per day (line chart)
  const callsByDate = useMemo(() => {
    const map: Record<string, { total: number; atendeu: number; reuniao: number }> = {};
    filteredLogs.forEach(log => {
      const day = format(parseISO(log.called_at), "yyyy-MM-dd");
      if (!map[day]) map[day] = { total: 0, atendeu: 0, reuniao: 0 };
      map[day].total++;
      if (log.status === "atendeu") map[day].atendeu++;
      if (log.outcome === "agendou_reuniao") map[day].reuniao++;
    });
    return Object.entries(map)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, data]) => ({
        date: format(parseISO(date), "dd/MM"),
        fullDate: date,
        ligacoes: data.total,
        atenderam: data.atendeu,
        reunioes: data.reuniao,
      }));
  }, [filteredLogs]);

  // Calls by day of week
  const callsByDayOfWeek = useMemo(() => {
    const dayNames = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
    const counts: Record<string, number> = {};
    dayNames.forEach(d => counts[d] = 0);
    filteredLogs.forEach(log => {
      const day = parseISO(log.called_at).getDay();
      counts[dayNames[day]]++;
    });
    return dayNames.map(day => ({ name: day, ligacoes: counts[day] }));
  }, [filteredLogs]);

  // Calls by hour
  const callsByHour = useMemo(() => {
    const hours: Record<number, { total: number; atendeu: number }> = {};
    filteredLogs.forEach(log => {
      const hour = parseISO(log.called_at).getHours();
      if (!hours[hour]) hours[hour] = { total: 0, atendeu: 0 };
      hours[hour].total++;
      if (log.status === "atendeu") hours[hour].atendeu++;
    });
    return Object.entries(hours)
      .map(([hour, data]) => ({
        hour: parseInt(hour),
        total: data.total,
        atendeu: data.atendeu,
        taxa: data.total > 0 ? (data.atendeu / data.total) * 100 : 0
      }))
      .sort((a, b) => a.hour - b.hour);
  }, [filteredLogs]);

  const bestHours = useMemo(() => {
    return [...callsByHour].sort((a, b) => b.taxa - a.taxa).slice(0, 3);
  }, [callsByHour]);

  // SDR Performance
  const sdrPerformance = useMemo(() => {
    const sdrMap: Record<string, { ligacoes: number; atendidos: Set<string>; reunioes: number }> = {};
    filteredLogs.forEach(log => {
      const name = log.sdr_name || "Desconhecido";
      if (!sdrMap[name]) sdrMap[name] = { ligacoes: 0, atendidos: new Set(), reunioes: 0 };
      sdrMap[name].ligacoes++;
      if (log.status === "atendeu") sdrMap[name].atendidos.add(log.prospect_id);
      if (log.outcome === "agendou_reuniao") sdrMap[name].reunioes++;
    });

    return Object.entries(sdrMap)
      .map(([name, data]): SDRPerformance => ({
        name,
        ligacoes: data.ligacoes,
        atendidos: data.atendidos.size,
        reunioes: data.reunioes,
        conversao: data.ligacoes > 0 ? (data.reunioes / data.ligacoes) * 100 : 0
      }))
      .sort((a, b) => b.reunioes - a.reunioes);
  }, [filteredLogs]);

  // Segment performance
  const topSegments = useMemo(() => {
    const segMap: Record<string, { total: number; atendeu: number }> = {};
    prospects.forEach(p => {
      const seg = p.segmento || "Sem segmento";
      if (!segMap[seg]) segMap[seg] = { total: 0, atendeu: 0 };
      segMap[seg].total++;
    });
    filteredLogs.forEach(log => {
      if (log.status === "atendeu") {
        const prospect = prospects.find(p => p.id === log.prospect_id);
        const seg = prospect?.segmento || "Sem segmento";
        if (segMap[seg]) segMap[seg].atendeu++;
      }
    });
    return Object.entries(segMap)
      .map(([name, data]) => ({
        name,
        total: data.total,
        taxa: data.total > 0 ? (data.atendeu / data.total) * 100 : 0
      }))
      .sort((a, b) => b.taxa - a.taxa)
      .slice(0, 5);
  }, [prospects, filteredLogs]);

  const COLORS = ["hsl(var(--primary))", "hsl(var(--chart-2))", "hsl(var(--chart-3))", "hsl(var(--chart-4))", "hsl(var(--chart-5))"];

  const clearFilters = () => {
    setDateFrom(startOfMonth(new Date()));
    setDateTo(endOfMonth(new Date()));
    setHourFrom("all");
    setHourTo("all");
    setSelectedSDR("all");
  };

  if (loading) {
    return (
      <div className="flex justify-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <h2 className="text-2xl font-bold">Dashboard de Prospecção</h2>
        <span className="text-sm text-muted-foreground">
          {filteredLogs.length} ligações no período
        </span>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <Filter className="h-4 w-4" />
            Filtros
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {/* Date From */}
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline" className={cn("justify-start text-left font-normal text-sm", !dateFrom && "text-muted-foreground")}>
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {dateFrom ? format(dateFrom, "dd/MM/yyyy") : "Data início"}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar mode="single" selected={dateFrom} onSelect={setDateFrom} locale={ptBR} className="p-3 pointer-events-auto" />
              </PopoverContent>
            </Popover>

            {/* Date To */}
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline" className={cn("justify-start text-left font-normal text-sm", !dateTo && "text-muted-foreground")}>
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {dateTo ? format(dateTo, "dd/MM/yyyy") : "Data fim"}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar mode="single" selected={dateTo} onSelect={setDateTo} locale={ptBR} className="p-3 pointer-events-auto" />
              </PopoverContent>
            </Popover>

            {/* Hour From */}
            <Select value={hourFrom} onValueChange={setHourFrom}>
              <SelectTrigger className="text-sm">
                <SelectValue placeholder="Horário início" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Qualquer horário</SelectItem>
                {Array.from({ length: 24 }, (_, i) => (
                  <SelectItem key={i} value={String(i)}>{String(i).padStart(2, "0")}:00</SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Hour To */}
            <Select value={hourTo} onValueChange={setHourTo}>
              <SelectTrigger className="text-sm">
                <SelectValue placeholder="Horário fim" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Qualquer horário</SelectItem>
                {Array.from({ length: 24 }, (_, i) => (
                  <SelectItem key={i} value={String(i)}>{String(i).padStart(2, "0")}:59</SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* SDR Filter */}
            <Select value={selectedSDR} onValueChange={setSelectedSDR}>
              <SelectTrigger className="text-sm">
                <SelectValue placeholder="SDR" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos os SDRs</SelectItem>
                {sdrNames.map(name => (
                  <SelectItem key={name} value={name}>{name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="mt-3 flex justify-end">
            <Button variant="ghost" size="sm" onClick={clearFilters}>Limpar filtros</Button>
          </div>
        </CardContent>
      </Card>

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
            {funnelData.map((item) => (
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

      {/* Calls per Day (line chart) */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Phone className="h-5 w-5" />
            Ligações por Dia
          </CardTitle>
        </CardHeader>
        <CardContent>
          {callsByDate.length === 0 ? (
            <p className="text-muted-foreground text-center py-4">Sem dados no período selecionado</p>
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={callsByDate}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" fontSize={12} />
                <YAxis />
                <Tooltip
                  formatter={(value: number, name: string) => {
                    const labels: Record<string, string> = { ligacoes: "Ligações", atenderam: "Atenderam", reunioes: "Reuniões" };
                    return [value, labels[name] || name];
                  }}
                />
                <Bar dataKey="ligacoes" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} name="ligacoes" />
                <Bar dataKey="atenderam" fill="hsl(var(--chart-2))" radius={[4, 4, 0, 0]} name="atenderam" />
                <Bar dataKey="reunioes" fill="hsl(var(--chart-3))" radius={[4, 4, 0, 0]} name="reunioes" />
              </BarChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>

      <div className="grid md:grid-cols-2 gap-6">
        {/* Calls by Day of Week */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CalendarIcon className="h-5 w-5" />
              Ligações por Dia da Semana
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={callsByDayOfWeek}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="ligacoes" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Calls by Hour */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5" />
              Ligações por Horário
            </CardTitle>
          </CardHeader>
          <CardContent>
            {callsByHour.length === 0 ? (
              <p className="text-muted-foreground text-center py-4">Sem dados</p>
            ) : (
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={callsByHour}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="hour" tickFormatter={(h) => `${h}h`} />
                  <YAxis />
                  <Tooltip
                    labelFormatter={(h) => `${h}:00 - ${h}:59`}
                    formatter={(value: number, name: string) => {
                      const labels: Record<string, string> = { total: "Total", atendeu: "Atendeu" };
                      return [value, labels[name] || name];
                    }}
                  />
                  <Bar dataKey="total" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="atendeu" fill="hsl(var(--chart-2))" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Best Hours */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5" />
            Melhores Horários (Taxa de Atendimento)
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid sm:grid-cols-3 gap-3">
            {bestHours.length === 0 ? (
              <p className="text-muted-foreground text-center py-4 col-span-3">Sem dados suficientes</p>
            ) : (
              bestHours.map((item, index) => (
                <div key={item.hour} className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">{index === 0 ? "🏆" : index === 1 ? "🥈" : "🥉"}</span>
                    <div>
                      <span className="font-medium">{item.hour}h - {item.hour + 1}h</span>
                      <p className="text-xs text-muted-foreground">{item.total} ligações</p>
                    </div>
                  </div>
                  <span className="text-sm font-semibold">{item.taxa.toFixed(0)}%</span>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>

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
                      {topSegments.map((_, index) => (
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
