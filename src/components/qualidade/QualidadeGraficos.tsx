import { useState, useMemo, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine, ReferenceArea, Legend, ComposedChart, Line } from "recharts";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";

interface AreaOption { id: string; name: string; }
interface CategoryOption { id: string; name: string; area_id: string; }
interface Indicator {
  id: string; title: string; description: string | null; unit: string;
  direction: string; target_value: number; area: string | null;
  tolerance_lower: number | null; tolerance_upper: number | null;
}
interface Entry { indicator_id: string; actual_value: number; period_reference: string; }

const trafficLightColors = { green: "#22c55e", yellow: "#eab308", red: "#ef4444" };

function getTrafficLight(value: number, target: number, direction: string): "green" | "yellow" | "red" {
  const ratio = direction === "higher_is_better" ? value / target : target / value;
  if (ratio >= 1) return "green";
  if (ratio >= 0.85) return "yellow";
  return "red";
}

export function QualidadeGraficos() {
  const [areas, setAreas] = useState<AreaOption[]>([]);
  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [indicators, setIndicators] = useState<Indicator[]>([]);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [loading, setLoading] = useState(true);

  const [filterArea, setFilterArea] = useState("Todas");
  const [filterCategory, setFilterCategory] = useState("Todas");
  const [selectedId, setSelectedId] = useState<string>("");
  const [chartType, setChartType] = useState<"area" | "bar">("area");

  // Load areas, categories, indicators, entries
  useEffect(() => {
    async function load() {
      setLoading(true);
      const [areasRes, catsRes, indRes, entriesRes] = await Promise.all([
        supabase.from("quality_areas").select("id, name").order("name"),
        supabase.from("quality_area_categories").select("id, name, area_id").order("name"),
        supabase.from("quality_indicators").select("id, title, description, unit, direction, target_value, area, tolerance_lower, tolerance_upper").eq("is_active", true).order("title"),
        supabase.from("quality_entries").select("indicator_id, actual_value, period_reference").order("period_reference", { ascending: true }),
      ]);
      setAreas(areasRes.data || []);
      setCategories(catsRes.data || []);
      setIndicators((indRes.data as Indicator[]) || []);
      setEntries((entriesRes.data as Entry[]) || []);
      if (indRes.data && indRes.data.length > 0) {
        setSelectedId(indRes.data[0].id);
      }
      setLoading(false);
    }
    load();
  }, []);

  // Categories filtered by selected area
  const filteredCategories = useMemo(() => {
    if (filterArea === "Todas") return categories;
    const area = areas.find(a => a.name === filterArea);
    if (!area) return categories;
    return categories.filter(c => c.area_id === area.id);
  }, [filterArea, areas, categories]);

  // Reset category when area changes
  useEffect(() => {
    setFilterCategory("Todas");
  }, [filterArea]);

  // Filter indicators by area & category
  const filteredIndicators = useMemo(() => {
    let list = indicators;
    if (filterArea !== "Todas") {
      list = list.filter(i => i.area === filterArea);
    }
    if (filterCategory !== "Todas") {
      const cat = categories.find(c => c.name === filterCategory);
      // Indicators don't have a category_id column directly — filter by area matching the category's area
      // For now, category filter narrows by area implicitly; if indicator.area matches category's area
      if (cat) {
        const area = areas.find(a => a.id === cat.area_id);
        if (area) {
          list = list.filter(i => i.area === area.name);
        }
      }
    }
    return list;
  }, [filterArea, filterCategory, indicators, categories, areas]);

  // Auto-select first indicator when filter changes
  useEffect(() => {
    if (filteredIndicators.length > 0 && !filteredIndicators.find(i => i.id === selectedId)) {
      setSelectedId(filteredIndicators[0].id);
    }
  }, [filteredIndicators, selectedId]);

  const ind = indicators.find(i => i.id === selectedId);

  // Entries for selected indicator
  const indicatorEntries = useMemo(() => {
    if (!ind) return [];
    return entries.filter(e => e.indicator_id === ind.id);
  }, [ind, entries]);

  const chartData = useMemo(() => {
    return indicatorEntries.map(e => ({
      label: format(new Date(e.period_reference + "-01"), "MMM yy", { locale: ptBR }),
      value: Number(e.actual_value),
      period: e.period_reference,
    }));
  }, [indicatorEntries]);

  // Comparison: current vs 6 periods ago
  const comparisonData = useMemo(() => {
    return indicatorEntries.map((e, idx) => {
      const prevIdx = Math.max(0, idx - 6);
      return {
        label: format(new Date(e.period_reference + "-01"), "MMM yy", { locale: ptBR }),
        atual: Number(e.actual_value),
        anterior: Number(indicatorEntries[prevIdx].actual_value),
      };
    });
  }, [indicatorEntries]);

  if (loading) {
    return (
      <div className="space-y-5">
        <Skeleton className="h-9 w-full max-w-lg" />
        <Skeleton className="h-[320px] w-full" />
        <Skeleton className="h-[260px] w-full" />
      </div>
    );
  }

  if (!ind || chartData.length === 0) {
    return (
      <Card className="border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <CardContent className="flex flex-col items-center justify-center py-16">
          <p className="text-muted-foreground text-sm">Nenhum indicador ou lançamento encontrado.</p>
          <p className="text-muted-foreground text-xs mt-1">Cadastre indicadores e faça lançamentos para visualizar os gráficos.</p>
        </CardContent>
      </Card>
    );
  }

  const target = Number(ind.target_value);
  const lastValue = chartData[chartData.length - 1]?.value ?? 0;
  const tl = getTrafficLight(lastValue, target, ind.direction);

  const toleranceLower = ind.tolerance_lower != null ? Number(ind.tolerance_lower) : target * (ind.direction === "higher_is_better" ? 0.85 : 1);
  const toleranceUpper = ind.tolerance_upper != null ? Number(ind.tolerance_upper) : target * (ind.direction === "higher_is_better" ? 1 : 1.15);

  const allValues = chartData.map(d => d.value);
  const yMin = Math.floor(Math.min(...allValues, toleranceLower, target * 0.7) * 0.9);
  const yMax = Math.ceil(Math.max(...allValues, toleranceUpper, target * 1.1) * 1.1);

  // Resolve area & category labels for header
  const areaLabel = ind.area || "—";
  const categoryLabel = filterCategory !== "Todas" ? filterCategory : "—";

  return (
    <div className="space-y-5">
      {/* Filters */}
      <div className="flex flex-col gap-2 md:flex-row md:items-center md:flex-wrap">
        <Select value={filterArea} onValueChange={setFilterArea}>
          <SelectTrigger className="w-[180px] h-9"><SelectValue placeholder="Área" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="Todas">Todas as Áreas</SelectItem>
            {areas.map(a => <SelectItem key={a.id} value={a.name}>{a.name}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={filterCategory} onValueChange={setFilterCategory}>
          <SelectTrigger className="w-[180px] h-9"><SelectValue placeholder="Categoria" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="Todas">Todas as Categorias</SelectItem>
            {filteredCategories.map(c => <SelectItem key={c.id} value={c.name}>{c.name}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={selectedId} onValueChange={setSelectedId}>
          <SelectTrigger className="w-[300px] h-9"><SelectValue /></SelectTrigger>
          <SelectContent>
            {filteredIndicators.map(i => (
              <SelectItem key={i.id} value={i.id}>{i.title}</SelectItem>
            ))}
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

      {/* Main chart */}
      <Card className="border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <CardHeader className="pb-2">
          <CardTitle className="text-base">{ind.title}</CardTitle>
          <p className="text-xs text-muted-foreground">
            Área: <span className="font-medium text-foreground">{areaLabel}</span>
            {categoryLabel !== "—" && (
              <> · Categoria: <span className="font-medium text-foreground">{categoryLabel}</span></>
            )}
            {" "}· Meta: {target} {ind.unit}
          </p>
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
                {ind.direction === "higher_is_better" ? (
                  <>
                    <ReferenceArea y1={target} y2={yMax} fill="#22c55e" fillOpacity={0.06} />
                    <ReferenceArea y1={toleranceLower} y2={target} fill="#eab308" fillOpacity={0.06} />
                    <ReferenceArea y1={yMin} y2={toleranceLower} fill="#ef4444" fillOpacity={0.06} />
                  </>
                ) : (
                  <>
                    <ReferenceArea y1={yMin} y2={target} fill="#22c55e" fillOpacity={0.06} />
                    <ReferenceArea y1={target} y2={toleranceUpper} fill="#eab308" fillOpacity={0.06} />
                    <ReferenceArea y1={toleranceUpper} y2={yMax} fill="#ef4444" fillOpacity={0.06} />
                  </>
                )}
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                <YAxis domain={[yMin, yMax]} tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: 8, border: "1px solid #e2e8f0", boxShadow: "0 4px 12px rgba(0,0,0,0.08)", fontSize: 12 }} />
                <ReferenceLine y={target} stroke="hsl(218,100%,52%)" strokeDasharray="6 3" strokeWidth={2} label={{ value: `Meta ${target}`, position: "right", fontSize: 10, fill: "hsl(218,100%,52%)" }} />
                <Area type="monotone" dataKey="value" stroke="hsl(218,100%,52%)" strokeWidth={2.5} fill="url(#areaGrad)" dot={{ r: 4, fill: "hsl(218,100%,52%)", strokeWidth: 2, stroke: "#fff" }} activeDot={{ r: 6 }} name={ind.title} />
              </AreaChart>
            ) : (
              <BarChart data={chartData} margin={{ top: 10, right: 15, bottom: 0, left: -10 }}>
                {ind.direction === "higher_is_better" ? (
                  <>
                    <ReferenceArea y1={target} y2={yMax} fill="#22c55e" fillOpacity={0.06} />
                    <ReferenceArea y1={toleranceLower} y2={target} fill="#eab308" fillOpacity={0.06} />
                    <ReferenceArea y1={yMin} y2={toleranceLower} fill="#ef4444" fillOpacity={0.06} />
                  </>
                ) : (
                  <>
                    <ReferenceArea y1={yMin} y2={target} fill="#22c55e" fillOpacity={0.06} />
                    <ReferenceArea y1={target} y2={toleranceUpper} fill="#eab308" fillOpacity={0.06} />
                    <ReferenceArea y1={toleranceUpper} y2={yMax} fill="#ef4444" fillOpacity={0.06} />
                  </>
                )}
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                <YAxis domain={[yMin, yMax]} tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: 8, border: "1px solid #e2e8f0", boxShadow: "0 4px 12px rgba(0,0,0,0.08)", fontSize: 12 }} />
                <ReferenceLine y={target} stroke="hsl(218,100%,52%)" strokeDasharray="6 3" strokeWidth={2} />
                <Bar dataKey="value" fill="hsl(218,100%,52%)" radius={[4, 4, 0, 0]} name={ind.title} />
              </BarChart>
            )}
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Comparison chart */}
      {comparisonData.length > 0 && (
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
                <ReferenceLine y={target} stroke="#94a3b8" strokeDasharray="4 4" strokeWidth={1} />
              </ComposedChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
