import { useState, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { qualityIndicators, getTrafficLight, trafficLightColors, type TrafficLight } from "@/data/qualidadeMockData";
import { AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine, ReferenceArea, Legend, ComposedChart, Line } from "recharts";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

const categories = ["Todas", ...new Set(qualityIndicators.map(i => i.category))];

export function QualidadeGraficos() {
  const [selectedId, setSelectedId] = useState(qualityIndicators[0].id);
  const [filterCategory, setFilterCategory] = useState("Todas");
  const [chartType, setChartType] = useState<"area" | "bar">("area");

  const filteredIndicators = useMemo(() => {
    if (filterCategory === "Todas") return qualityIndicators;
    return qualityIndicators.filter(i => i.category === filterCategory);
  }, [filterCategory]);

  const ind = qualityIndicators.find(i => i.id === selectedId)!;
  const tl = getTrafficLight(ind);

  // Build chart data with tolerance zones
  const chartData = useMemo(() => {
    return ind.history.map((h, idx) => ({
      label: format(new Date(h.period + "-01"), "MMM yy", { locale: ptBR }),
      value: h.value,
      period: h.period,
    }));
  }, [ind]);

  // Compute comparison: current vs same period last year (simulated by shifting 6 months)
  const comparisonData = useMemo(() => {
    return ind.history.map((h, idx) => {
      const prevIdx = Math.max(0, idx - 6);
      return {
        label: format(new Date(h.period + "-01"), "MMM yy", { locale: ptBR }),
        atual: h.value,
        anterior: ind.history[prevIdx].value,
      };
    });
  }, [ind]);

  // Tolerance bounds
  const toleranceLower = ind.target * (ind.direction === "higher_is_better" ? 0.85 : 1);
  const toleranceUpper = ind.target * (ind.direction === "higher_is_better" ? 1 : 1.15);
  const criticalLower = ind.target * (ind.direction === "higher_is_better" ? 0.7 : 1);
  const criticalUpper = ind.target * (ind.direction === "higher_is_better" ? 1 : 1.3);

  const allValues = chartData.map(d => d.value);
  const yMin = Math.floor(Math.min(...allValues, ind.direction === "higher_is_better" ? criticalLower : ind.target * 0.7) * 0.9);
  const yMax = Math.ceil(Math.max(...allValues, ind.direction === "higher_is_better" ? ind.target * 1.1 : criticalUpper) * 1.1);

  return (
    <div className="space-y-5">
      {/* Filters */}
      <div className="flex flex-col gap-2 md:flex-row md:items-center">
        <Select value={selectedId} onValueChange={setSelectedId}>
          <SelectTrigger className="w-[300px] h-9"><SelectValue /></SelectTrigger>
          <SelectContent>
            {filteredIndicators.map(i => (
              <SelectItem key={i.id} value={i.id}>{i.title}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={filterCategory} onValueChange={v => { setFilterCategory(v); }}>
          <SelectTrigger className="w-[160px] h-9"><SelectValue /></SelectTrigger>
          <SelectContent>
            {categories.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={chartType} onValueChange={v => setChartType(v as "area" | "bar")}>
          <SelectTrigger className="w-[140px] h-9"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="area">Gráfico de Área</SelectItem>
            <SelectItem value="bar">Gráfico de Barras</SelectItem>
          </SelectContent>
        </Select>
        <Badge variant="outline" className="text-xs border h-7 px-2" style={{ color: trafficLightColors[tl], borderColor: trafficLightColors[tl] }}>
          {tl === "green" ? "Na meta" : tl === "yellow" ? "Atenção" : "Fora da meta"}
        </Badge>
      </div>

      {/* Main chart with tolerance bands */}
      <Card className="border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <CardHeader className="pb-2">
          <CardTitle className="text-base">{ind.title}</CardTitle>
          <p className="text-xs text-muted-foreground">{ind.description} · Meta: {ind.target} {ind.unit}</p>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={320}>
            {chartType === "area" ? (
              <AreaChart data={chartData} margin={{ top: 10, right: 15, bottom: 0, left: -10 }}>
                <defs>
                  <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="hsl(218,100%,52%)" stopOpacity={0.2} />
                    <stop offset="100%" stopColor="hsl(218,100%,52%)" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                {/* Tolerance bands */}
                {ind.direction === "higher_is_better" ? (
                  <>
                    <ReferenceArea y1={ind.target} y2={yMax} fill="#22c55e" fillOpacity={0.06} />
                    <ReferenceArea y1={toleranceLower} y2={ind.target} fill="#eab308" fillOpacity={0.06} />
                    <ReferenceArea y1={yMin} y2={toleranceLower} fill="#ef4444" fillOpacity={0.06} />
                  </>
                ) : (
                  <>
                    <ReferenceArea y1={yMin} y2={ind.target} fill="#22c55e" fillOpacity={0.06} />
                    <ReferenceArea y1={ind.target} y2={toleranceUpper} fill="#eab308" fillOpacity={0.06} />
                    <ReferenceArea y1={toleranceUpper} y2={yMax} fill="#ef4444" fillOpacity={0.06} />
                  </>
                )}
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                <YAxis domain={[yMin, yMax]} tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: 8, border: "1px solid #e2e8f0", boxShadow: "0 4px 12px rgba(0,0,0,0.08)", fontSize: 12 }} />
                <ReferenceLine y={ind.target} stroke="hsl(218,100%,52%)" strokeDasharray="6 3" strokeWidth={2} label={{ value: `Meta ${ind.target}`, position: "right", fontSize: 10, fill: "hsl(218,100%,52%)" }} />
                <Area type="monotone" dataKey="value" stroke="hsl(218,100%,52%)" strokeWidth={2.5} fill="url(#areaGrad)" dot={{ r: 4, fill: "hsl(218,100%,52%)", strokeWidth: 2, stroke: "#fff" }} activeDot={{ r: 6 }} name={ind.title} />
              </AreaChart>
            ) : (
              <BarChart data={chartData} margin={{ top: 10, right: 15, bottom: 0, left: -10 }}>
                {ind.direction === "higher_is_better" ? (
                  <>
                    <ReferenceArea y1={ind.target} y2={yMax} fill="#22c55e" fillOpacity={0.06} />
                    <ReferenceArea y1={toleranceLower} y2={ind.target} fill="#eab308" fillOpacity={0.06} />
                    <ReferenceArea y1={yMin} y2={toleranceLower} fill="#ef4444" fillOpacity={0.06} />
                  </>
                ) : (
                  <>
                    <ReferenceArea y1={yMin} y2={ind.target} fill="#22c55e" fillOpacity={0.06} />
                    <ReferenceArea y1={ind.target} y2={toleranceUpper} fill="#eab308" fillOpacity={0.06} />
                    <ReferenceArea y1={toleranceUpper} y2={yMax} fill="#ef4444" fillOpacity={0.06} />
                  </>
                )}
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                <YAxis domain={[yMin, yMax]} tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: 8, border: "1px solid #e2e8f0", boxShadow: "0 4px 12px rgba(0,0,0,0.08)", fontSize: 12 }} />
                <ReferenceLine y={ind.target} stroke="hsl(218,100%,52%)" strokeDasharray="6 3" strokeWidth={2} />
                <Bar dataKey="value" fill="hsl(218,100%,52%)" radius={[4, 4, 0, 0]} name={ind.title} />
              </BarChart>
            )}
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Comparison chart */}
      <Card className="border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Comparação com Período Anterior</CardTitle>
          <p className="text-xs text-muted-foreground">Período atual vs. 6 meses atrás</p>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={260}>
            <ComposedChart data={comparisonData} margin={{ top: 10, right: 15, bottom: 0, left: -10 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ borderRadius: 8, border: "1px solid #e2e8f0", fontSize: 12 }} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="anterior" fill="#cbd5e1" radius={[3, 3, 0, 0]} name="Período Anterior" />
              <Line type="monotone" dataKey="atual" stroke="hsl(218,100%,52%)" strokeWidth={2.5} dot={{ r: 3 }} name="Período Atual" />
              <ReferenceLine y={ind.target} stroke="#94a3b8" strokeDasharray="4 4" strokeWidth={1} />
            </ComposedChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
}
