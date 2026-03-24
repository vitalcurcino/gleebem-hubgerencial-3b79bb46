import { useState, useEffect, useMemo } from "react";
import { supabase } from "../../integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { Progress } from "../ui/progress";
import { Button } from "../ui/button";
import { Calendar } from "../ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "../ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select";
import { Label } from "../ui/label";
import { Badge } from "../ui/badge";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from "recharts";
import { Users, Phone, Calendar as CalendarIcon, TrendingUp, Clock, Target, SlidersHorizontal, X, RotateCcw } from "lucide-react";
import { format, startOfMonth, endOfMonth, isWithinInterval, parseISO, subMonths } from "date-fns";
import { ptBR } from "date-fns/locale";
import { cn } from "../../lib/utils";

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

const QUICK_RANGES = [
  { label: "Este mÃƒÂªs", getRange: () => ({ from: startOfMonth(new Date()), to: endOfMonth(new Date()) }) },
  { label: "MÃƒÂªs passado", getRange: () => ({ from: startOfMonth(subMonths(new Date(), 1)), to: endOfMonth(subMonths(new Date(), 1)) }) },
  { label: "ÃƒÅ¡ltimos 7 dias", getRange: () => ({ from: new Date(Date.now() - 7 * 86400000), to: new Date() }) },
  { label: "ÃƒÅ¡ltimos 30 dias", getRange: () => ({ from: new Date(Date.now() - 30 * 86400000), to: new Date() }) },
];

export function ProspectingDashboard() {
  const [loading, setLoading] = useState(true);
  const [prospects, setProspects] = useState<Prospect[]>([]);
  const [callLogs, setCallLogs] = useState<CallLog[]>([]);

  const [dateRange, setDateRange] = useState<{ from: Date; to: Date }>({
    from: startOfMonth(new Date()),
    to: endOfMonth(new Date()),
  });
  const [hourFrom, setHourFrom] = useState<string>("all");
  const [hourTo, setHourTo] = useState<string>("all");
  const [selectedSDR, setSelectedSDR] = useState<string>("all");
  const [activeQuickRange, setActiveQuickRange] = useState("Este mÃƒÂªs");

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

  const sdrNames = useMemo(() => {
    const names = new Set(callLogs.map(l => l.sdr_name || "Desconhecido"));
    return Array.from(names).sort();
  }, [callLogs]);

  const filteredLogs = useMemo(() => {
    return callLogs.filter(log => {
      const logDate = parseISO(log.called_at);
      const end = new Date(dateRange.to);
      end.setHours(23, 59, 59, 999);
      if (!isWithinInterval(logDate, { start: dateRange.from, end })) return false;

      const logHour = logDate.getHours();
      if (hourFrom !== "all" && logHour < parseInt(hourFrom)) return false;
      if (hourTo !== "all" && logHour > parseInt(hourTo)) return false;

      if (selectedSDR !== "all" && (log.sdr_name || "Desconhecido") !== selectedSDR) return false;
      return true;
    });
  }, [callLogs, dateRange, hourFrom, hourTo, selectedSDR]);

  const hasActiveFilters = hourFrom !== "all" || hourTo !== "all" || selectedSDR !== "all";

  // Funnel
  const totalProspects = prospects.length;
  const contactedProspects = new Set(filteredLogs.map(l => l.prospect_id)).size;
  const answeredProspects = new Set(filteredLogs.filter(l => l.status === "atendeu").map(l => l.prospect_id)).size;
  const meetingsScheduled = filteredLogs.filter(l => l.outcome === "agendou_reuniao").length;

  const funnelData = [
    { name: "Total Leads", value: totalProspects, percent: 100 },
    { name: "Contatados", value: contactedProspects, percent: totalProspects > 0 ? (contactedProspects / totalProspects) * 100 : 0 },
    { name: "Atenderam", value: answeredProspects, percent: totalProspects > 0 ? (answeredProspects / totalProspects) * 100 : 0 },
    { name: "ReuniÃƒÂµes", value: meetingsScheduled, percent: totalProspects > 0 ? (meetingsScheduled / totalProspects) * 100 : 0 },
  ];

  // Calls per day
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
        ligacoes: data.total,
        atenderam: data.atendeu,
        reunioes: data.reuniao,
      }));
  }, [filteredLogs]);

  // Calls by day of week
  const callsByDayOfWeek = useMemo(() => {
    const dayNames = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "SÃƒÂ¡b"];
    const counts: Record<string, number> = {};
    dayNames.forEach(d => (counts[d] = 0));
    filteredLogs.forEach(log => {
      counts[dayNames[parseISO(log.called_at).getDay()]]++;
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
        label: `${String(hour).padStart(2, "0")}h`,
        total: data.total,
        atendeu: data.atendeu,
        taxa: data.total > 0 ? Math.round((data.atendeu / data.total) * 100) : 0,
      }))
      .sort((a, b) => a.hour - b.hour);
  }, [filteredLogs]);

  const bestHours = useMemo(() => [...callsByHour].sort((a, b) => b.taxa - a.taxa).slice(0, 3), [callsByHour]);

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
        conversao: data.ligacoes > 0 ? (data.reunioes / data.ligacoes) * 100 : 0,
      }))
      .sort((a, b) => b.reunioes - a.reunioes);
  }, [filteredLogs]);

  // Segments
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
      .map(([name, data]) => ({ name, total: data.total, taxa: data.total > 0 ? (data.atendeu / data.total) * 100 : 0 }))
      .sort((a, b) => b.taxa - a.taxa)
      .slice(0, 5);
  }, [prospects, filteredLogs]);

  const COLORS = ["hsl(var(--primary))", "#0966ff", "#f59e0b", "#ef4444", "#8b5cf6"];

  const clearFilters = () => {
    setHourFrom("all");
    setHourTo("all");
    setSelectedSDR("all");
    setActiveQuickRange("Este mÃƒÂªs");
    setDateRange({ from: startOfMonth(new Date()), to: endOfMonth(new Date()) });
  };

  const handleQuickRange = (label: string, range: { from: Date; to: Date }) => {
    setActiveQuickRange(label);
    setDateRange(range);
  };

  if (loading) {
    return (
      <div className="flex justify-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (!active || !payload?.length) return null;
    return (
      <div className="rounded-lg border bg-background p-3 shadow-lg text-sm">
        <p className="font-medium mb-1.5">{label}</p>
        {payload.map((entry: any, i: number) => (
          <div key={i} className="flex items-center gap-2">
            <div className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: entry.color }} />
            <span className="text-muted-foreground">{entry.name}:</span>
            <span className="font-medium">{entry.value}</span>
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <h2 className="text-2xl font-bold">Dashboard de ProspecÃƒÂ§ÃƒÂ£o</h2>
        <div className="flex items-center gap-2">
          <Badge variant="secondary" className="text-xs font-normal">
            {filteredLogs.length} ligaÃƒÂ§ÃƒÂµes
          </Badge>
          <Badge variant="outline" className="text-xs font-normal">
            {format(dateRange.from, "dd MMM", { locale: ptBR })} Ã¢â‚¬â€ {format(dateRange.to, "dd MMM yyyy", { locale: ptBR })}
          </Badge>
        </div>
      </div>

      {/* Filters Card */}
      <Card>
        <CardHeader className="pb-4">
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2 text-base">
              <SlidersHorizontal className="h-4 w-4" />
              Filtros
            </CardTitle>
            {hasActiveFilters && (
              <Button variant="ghost" size="sm" onClick={clearFilters} className="h-7 text-xs gap-1">
                <RotateCcw className="h-3 w-3" />
                Limpar
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent className="space-y-5">
          {/* Quick date ranges */}
          <div className="space-y-2">
            <Label className="text-xs text-muted-foreground uppercase tracking-wider">PerÃƒÂ­odo</Label>
            <div className="flex flex-wrap gap-2">
              {QUICK_RANGES.map(({ label, getRange }) => (
                <Button
                  key={label}
                  variant={activeQuickRange === label ? "default" : "outline"}
                  size="sm"
                  className="h-8 text-xs"
                  onClick={() => handleQuickRange(label, getRange())}
                >
                  {label}
                </Button>
              ))}
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant={activeQuickRange === "custom" ? "default" : "outline"}
                    size="sm"
                    className="h-8 text-xs gap-1.5"
                  >
                    <CalendarIcon className="h-3.5 w-3.5" />
                    Personalizado
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <div className="p-3 border-b">
                    <p className="text-sm font-medium">Selecione o intervalo</p>
                    <p className="text-xs text-muted-foreground mt-0.5">Clique na data inicial e depois na final</p>
                  </div>
                  <Calendar
                    mode="range"
                    selected={{ from: dateRange.from, to: dateRange.to }}
                    onSelect={(range) => {
                      if (range?.from) {
                        setDateRange({ from: range.from, to: range.to || range.from });
                        setActiveQuickRange("custom");
                      }
                    }}
                    numberOfMonths={2}
                    locale={ptBR}
                    className="p-3 pointer-events-auto"
                  />
                </PopoverContent>
              </Popover>
            </div>
          </div>

          {/* Hour + SDR filters */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground uppercase tracking-wider">HorÃƒÂ¡rio inÃƒÂ­cio</Label>
              <Select value={hourFrom} onValueChange={setHourFrom}>
                <SelectTrigger className="h-9">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos</SelectItem>
                  {Array.from({ length: 14 }, (_, i) => i + 7).map(h => (
                    <SelectItem key={h} value={String(h)}>{String(h).padStart(2, "0")}:00</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground uppercase tracking-wider">HorÃƒÂ¡rio fim</Label>
              <Select value={hourTo} onValueChange={setHourTo}>
                <SelectTrigger className="h-9">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos</SelectItem>
                  {Array.from({ length: 14 }, (_, i) => i + 7).map(h => (
                    <SelectItem key={h} value={String(h)}>{String(h).padStart(2, "0")}:59</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground uppercase tracking-wider">SDR</Label>
              <Select value={selectedSDR} onValueChange={setSelectedSDR}>
                <SelectTrigger className="h-9">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos os SDRs</SelectItem>
                  {sdrNames.map(name => (
                    <SelectItem key={name} value={name}>{name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* KPI Summary */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: "Total Leads", value: totalProspects, icon: Target, color: "text-primary" },
          { label: "Contatados", value: contactedProspects, icon: Phone, color: "text-blue-500" },
          { label: "Atenderam", value: answeredProspects, icon: Users, color: "text-amber-500" },
          { label: "ReuniÃƒÂµes", value: meetingsScheduled, icon: CalendarIcon, color: "text-blue-500" },
        ].map(kpi => (
          <Card key={kpi.label}>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className={cn("p-2 rounded-lg bg-muted", kpi.color)}>
                  <kpi.icon className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{kpi.value}</p>
                  <p className="text-xs text-muted-foreground">{kpi.label}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Funnel */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Target className="h-5 w-5" />
            Funil de ConversÃƒÂ£o
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {funnelData.map(item => (
              <div key={item.name} className="space-y-1.5">
                <div className="flex justify-between text-sm">
                  <span>{item.name}</span>
                  <span className="font-medium">{item.value} ({item.percent.toFixed(1)}%)</span>
                </div>
                <Progress value={item.percent} className="h-2.5" />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Calls per Day */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Phone className="h-5 w-5" />
            LigaÃƒÂ§ÃƒÂµes por Dia
          </CardTitle>
        </CardHeader>
        <CardContent>
          {callsByDate.length === 0 ? (
            <p className="text-muted-foreground text-center py-8">Sem dados no perÃƒÂ­odo selecionado</p>
          ) : (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={callsByDate} barGap={2}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-border/40" />
                <XAxis dataKey="date" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis fontSize={11} tickLine={false} axisLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Legend
                  iconType="circle"
                  iconSize={8}
                  wrapperStyle={{ fontSize: 12, paddingTop: 12 }}
                />
                <Bar dataKey="ligacoes" name="LigaÃƒÂ§ÃƒÂµes" fill="hsl(var(--primary))" radius={[3, 3, 0, 0]} />
                <Bar dataKey="atenderam" name="Atenderam" fill="#f59e0b" radius={[3, 3, 0, 0]} />
                <Bar dataKey="reunioes" name="ReuniÃƒÂµes" fill="#0966ff" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>

      <div className="grid md:grid-cols-2 gap-6">
        {/* Day of Week */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <CalendarIcon className="h-4 w-4" />
              Por Dia da Semana
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={callsByDayOfWeek}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-border/40" />
                <XAxis dataKey="name" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis fontSize={11} tickLine={false} axisLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="ligacoes" name="LigaÃƒÂ§ÃƒÂµes" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* By Hour */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Clock className="h-4 w-4" />
              Por HorÃƒÂ¡rio
            </CardTitle>
          </CardHeader>
          <CardContent>
            {callsByHour.length === 0 ? (
              <p className="text-muted-foreground text-center py-8">Sem dados</p>
            ) : (
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={callsByHour}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border/40" />
                  <XAxis dataKey="label" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis fontSize={11} tickLine={false} axisLine={false} />
                  <Tooltip content={<CustomTooltip />} />
                  <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12, paddingTop: 8 }} />
                  <Bar dataKey="total" name="Total" fill="hsl(var(--primary))" radius={[3, 3, 0, 0]} />
                  <Bar dataKey="atendeu" name="Atendeu" fill="#f59e0b" radius={[3, 3, 0, 0]} />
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
            Melhores HorÃƒÂ¡rios
            <span className="text-xs font-normal text-muted-foreground">(taxa de atendimento)</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid sm:grid-cols-3 gap-3">
            {bestHours.length === 0 ? (
              <p className="text-muted-foreground text-center py-4 col-span-3">Sem dados suficientes</p>
            ) : (
              bestHours.map((item, index) => (
                <div key={item.hour} className="flex items-center justify-between p-4 bg-muted/50 rounded-xl border">
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">{index === 0 ? "Ã°Å¸Ââ€ " : index === 1 ? "Ã°Å¸Â¥Ë†" : "Ã°Å¸Â¥â€°"}</span>
                    <div>
                      <span className="font-semibold">{item.label} Ã¢â‚¬â€œ {String(item.hour + 1).padStart(2, "0")}h</span>
                      <p className="text-xs text-muted-foreground">{item.total} ligaÃƒÂ§ÃƒÂµes Ã‚Â· {item.atendeu} atendidas</p>
                    </div>
                  </div>
                  <Badge variant="secondary" className="text-sm font-semibold">{item.taxa}%</Badge>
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
            <p className="text-muted-foreground text-center py-4">Nenhuma ligaÃƒÂ§ÃƒÂ£o registrada</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-2.5 px-3 font-medium text-muted-foreground">SDR</th>
                    <th className="text-center py-2.5 px-3 font-medium text-muted-foreground">LigaÃƒÂ§ÃƒÂµes</th>
                    <th className="text-center py-2.5 px-3 font-medium text-muted-foreground">Atendidos</th>
                    <th className="text-center py-2.5 px-3 font-medium text-muted-foreground">ReuniÃƒÂµes</th>
                    <th className="text-center py-2.5 px-3 font-medium text-muted-foreground">ConversÃƒÂ£o</th>
                  </tr>
                </thead>
                <tbody>
                  {sdrPerformance.map((sdr, index) => (
                    <tr key={sdr.name} className="border-b last:border-0 hover:bg-muted/30 transition-colors">
                      <td className="py-3 px-3 font-medium">
                        <div className="flex items-center gap-2">
                          {index === 0 && <span>Ã¢Â­Â</span>}
                          {sdr.name}
                        </div>
                      </td>
                      <td className="text-center py-3 px-3">{sdr.ligacoes}</td>
                      <td className="text-center py-3 px-3">{sdr.atendidos}</td>
                      <td className="text-center py-3 px-3">{sdr.reunioes}</td>
                      <td className="text-center py-3 px-3">
                        <Badge variant={sdr.conversao > 5 ? "default" : "secondary"} className="text-xs">
                          {sdr.conversao.toFixed(1)}%
                        </Badge>
                      </td>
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
                    <Pie data={topSegments} cx="50%" cy="50%" outerRadius={80} dataKey="total" nameKey="name"
                      label={({ name, percent }) => `${name.substring(0, 10)}Ã¢â‚¬Â¦ ${(percent * 100).toFixed(0)}%`}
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
