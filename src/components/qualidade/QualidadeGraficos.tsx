import { useEffect, useMemo, useState } from "react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  LineChart,
  PolarAngleAxis,
  RadialBar,
  RadialBarChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { getTrafficLight, qualityIndicators, trafficLightColors, type TrafficLight } from "@/data/qualidadeMockData";
import { supabase } from "@/integrations/supabase/client";

type DbIndicator = {
  id: string;
  title: string;
  description: string | null;
  unit: string;
  direction: "higher_is_better" | "lower_is_better";
  target_value: number;
  tolerance_lower: number | null;
  area: string | null;
  category: string | null;
};

type DbEntry = {
  indicator_id: string;
  period_reference: string;
  actual_value: number;
};

type DbTarget = {
  indicator_id: string;
  period_reference: string;
  target_value: number;
};

type QualityArea = {
  id: string;
  name: string;
};

type QualityCategory = {
  id: string;
  area_id: string;
  name: string;
};

type IndicatorHistoryPoint = {
  period: string;
  value: number;
  target: number;
};

type UnifiedIndicator = {
  id: string;
  title: string;
  description: string | null;
  unit: string;
  direction: "higher_is_better" | "lower_is_better";
  target: number;
  area: string;
  category: string | null;
  tolerancePct: number;
  history: IndicatorHistoryPoint[];
  trafficLight: TrafficLight | null;
};

type ChartPoint = {
  label: string;
  period: string;
  value: number;
  target: number;
  delta: number;
  previous: number;
  rollingAvg: number;
  achievementPct: number;
  status: TrafficLight;
};

function sortByPeriodAsc<T extends { period_reference: string }>(rows: T[]) {
  return [...rows].sort((a, b) => a.period_reference.localeCompare(b.period_reference));
}

function parsePeriodReference(period: string) {
  const [year, month] = period.split("-").map(Number);
  return new Date(year, (month || 1) - 1, 1);
}

function computeAchievement(value: number, target: number, direction: UnifiedIndicator["direction"]) {
  if (!target && direction === "higher_is_better") return 100;
  if (!value && direction === "lower_is_better") return 100;
  if (direction === "higher_is_better") return (value / Math.max(target, 1)) * 100;
  return (target / Math.max(value, 0.0001)) * 100;
}

function computeTrafficLight(value: number, target: number, direction: UnifiedIndicator["direction"], tolerancePct: number): TrafficLight {
  if (direction === "higher_is_better") {
    if (value >= target) return "green";
    if (value >= target - target * (tolerancePct / 100)) return "yellow";
    return "red";
  }

  if (value <= target) return "green";
  if (value <= target + target * (tolerancePct / 100)) return "yellow";
  return "red";
}

function getStatusClasses(status: TrafficLight) {
  if (status === "green") return "bg-emerald-500/15 text-emerald-700 ring-emerald-500/30 dark:text-emerald-300";
  if (status === "yellow") return "bg-amber-500/15 text-amber-700 ring-amber-500/30 dark:text-amber-300";
  return "bg-rose-500/15 text-rose-700 ring-rose-500/30 dark:text-rose-300";
}

function getStatusFill(status: TrafficLight) {
  return trafficLightColors[status];
}

function formatMetric(value: number, unit: string) {
  return `${Number(value.toFixed(2)).toLocaleString("pt-BR")} ${unit}`;
}

export function QualidadeGraficos() {
  const [dbIndicators, setDbIndicators] = useState<DbIndicator[]>([]);
  const [dbEntries, setDbEntries] = useState<DbEntry[]>([]);
  const [dbTargets, setDbTargets] = useState<DbTarget[]>([]);
  const [configuredAreas, setConfiguredAreas] = useState<QualityArea[]>([]);
  const [configuredCategories, setConfiguredCategories] = useState<QualityCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState("");
  const [filterArea, setFilterArea] = useState("Todas");
  const [filterCategory, setFilterCategory] = useState("Todas");
  const [chartType, setChartType] = useState<"area" | "bar" | "line">("area");

  useEffect(() => {
    async function loadData() {
      setLoading(true);

      const [indicatorResponse, entryResponse, targetResponse, areaResponse, categoryResponse] = await Promise.all([
        supabase.from("quality_indicators" as any).select("id, title, description, unit, direction, target_value, tolerance_lower, area, category").eq("is_active", true).order("title"),
        supabase.from("quality_entries").select("indicator_id, period_reference, actual_value").order("period_reference", { ascending: true }),
        supabase.from("quality_indicator_targets").select("indicator_id, period_reference, target_value"),
        supabase.from("quality_areas").select("id, name").order("name"),
        supabase.from("quality_area_categories" as any).select("id, area_id, name").order("name"),
      ]);

      if (indicatorResponse.data) setDbIndicators(indicatorResponse.data as unknown as DbIndicator[]);
      if (entryResponse.data) setDbEntries(entryResponse.data as DbEntry[]);
      if (targetResponse.data) setDbTargets(targetResponse.data as DbTarget[]);
      if (areaResponse.data) setConfiguredAreas(areaResponse.data as QualityArea[]);
      if (categoryResponse.data) setConfiguredCategories(categoryResponse.data as unknown as QualityCategory[]);

      setLoading(false);
    }

    loadData();
  }, []);

  const allIndicators = useMemo<UnifiedIndicator[]>(() => {
    const dbTitles = new Set(dbIndicators.map((indicator) => indicator.title.trim().toLowerCase()));
    const targetsByKey = new Map(dbTargets.map((target) => [`${target.indicator_id}:${target.period_reference}`, target.target_value]));
    const entriesByIndicator = dbEntries.reduce<Map<string, DbEntry[]>>((acc, entry) => {
      const list = acc.get(entry.indicator_id) ?? [];
      list.push(entry);
      acc.set(entry.indicator_id, list);
      return acc;
    }, new Map());

    const fromDb = dbIndicators.map((indicator) => {
      const history = sortByPeriodAsc(entriesByIndicator.get(indicator.id) ?? []).map((entry) => ({
        period: entry.period_reference,
        value: entry.actual_value,
        target: targetsByKey.get(`${indicator.id}:${entry.period_reference}`) ?? indicator.target_value,
      }));
      const current = history[history.length - 1];
      const tolerancePct = indicator.tolerance_lower ?? 15;

      return {
        id: indicator.id,
        title: indicator.title,
        description: indicator.description,
        unit: indicator.unit,
        direction: indicator.direction,
        target: indicator.target_value,
        area: indicator.area || "Sem area",
        category: indicator.category,
        tolerancePct,
        history,
        trafficLight: current ? computeTrafficLight(current.value, current.target, indicator.direction, tolerancePct) : null,
      };
    });

    const fromMock = qualityIndicators
      .filter((indicator) => !dbTitles.has(indicator.title.trim().toLowerCase()))
      .map((indicator) => ({
        id: indicator.id,
        title: indicator.title,
        description: indicator.description,
        unit: indicator.unit,
        direction: indicator.direction,
        target: indicator.target,
        area: indicator.category,
        category: null,
        tolerancePct: indicator.warningThreshold,
        history: indicator.history.map((point) => ({
          period: point.period,
          value: point.value,
          target: indicator.target,
        })),
        trafficLight: getTrafficLight(indicator),
      }));

    return [...fromDb, ...fromMock];
  }, [dbEntries, dbIndicators, dbTargets]);

  const areas = useMemo(() => {
    const configuredAreaNames = configuredAreas.map((area) => area.name);
    const indicatorAreaNames = allIndicators.map((indicator) => indicator.area).filter((area) => !configuredAreaNames.includes(area));
    return ["Todas", ...configuredAreaNames, ...new Set(indicatorAreaNames)];
  }, [allIndicators, configuredAreas]);

  const availableCategories = useMemo(() => {
    if (filterArea !== "Todas") {
      const areaDefinition = configuredAreas.find((area) => area.name === filterArea);
      if (areaDefinition) {
        const configuredCategoryNames = configuredCategories
          .filter((category) => category.area_id === areaDefinition.id)
          .map((category) => category.name);
        const indicatorCategoryNames = allIndicators
          .filter((indicator) => indicator.area === filterArea)
          .map((indicator) => indicator.category)
          .filter((category): category is string => Boolean(category) && !configuredCategoryNames.includes(category));

        return ["Todas", ...configuredCategoryNames, ...new Set(indicatorCategoryNames)];
      }
    }

    return ["Todas", ...new Set(allIndicators.map((indicator) => indicator.category).filter((category): category is string => Boolean(category)))];
  }, [allIndicators, configuredAreas, configuredCategories, filterArea]);

  useEffect(() => {
    if (!availableCategories.includes(filterCategory)) {
      setFilterCategory("Todas");
    }
  }, [availableCategories, filterCategory]);

  const filteredIndicators = useMemo(() => {
    return allIndicators.filter((indicator) => {
      if (filterArea !== "Todas" && indicator.area !== filterArea) return false;
      if (filterCategory !== "Todas" && indicator.category !== filterCategory) return false;
      return true;
    });
  }, [allIndicators, filterArea, filterCategory]);

  useEffect(() => {
    if (filteredIndicators.length === 0) {
      setSelectedId("");
      return;
    }

    if (!filteredIndicators.some((indicator) => indicator.id === selectedId)) {
      setSelectedId(filteredIndicators[0].id);
    }
  }, [filteredIndicators, selectedId]);

  const indicator = filteredIndicators.find((item) => item.id === selectedId) ?? null;

  const chartData = useMemo<ChartPoint[]>(() => {
    if (!indicator) return [];

    return indicator.history.map((point, index, history) => {
      const previous = history[Math.max(0, index - 1)]?.value ?? point.value;
      const rollingSlice = history.slice(Math.max(0, index - 2), index + 1);
      const rollingAvg = rollingSlice.reduce((sum, item) => sum + item.value, 0) / rollingSlice.length;
      const delta = indicator.direction === "higher_is_better" ? point.value - point.target : point.target - point.value;
      const status = computeTrafficLight(point.value, point.target, indicator.direction, indicator.tolerancePct);

      return {
        label: format(parsePeriodReference(point.period), "MMM yy", { locale: ptBR }),
        period: point.period,
        value: point.value,
        target: point.target,
        delta,
        previous,
        rollingAvg,
        achievementPct: computeAchievement(point.value, point.target, indicator.direction),
        status,
      };
    });
  }, [indicator]);

  const latestPoint = chartData[chartData.length - 1] ?? null;
  const currentTrafficLight = latestPoint?.status ?? indicator?.trafficLight ?? null;
  const mainValues = [...chartData.map((point) => point.value), ...chartData.map((point) => point.target)];
  const mainMin = mainValues.length ? Math.min(...mainValues) : 0;
  const mainMax = mainValues.length ? Math.max(...mainValues) : 1;
  const yMin = Math.floor(mainMin * 0.9);
  const yMax = Math.ceil(mainMax * 1.1 || 1);

  const deltaValues = chartData.map((point) => point.delta);
  const deltaLimit = deltaValues.length ? Math.max(...deltaValues.map((value) => Math.abs(value))) : 1;

  const averageValue = chartData.length ? chartData.reduce((sum, point) => sum + point.value, 0) / chartData.length : 0;
  const bestPoint = chartData.length
    ? [...chartData].sort((a, b) => (indicator?.direction === "lower_is_better" ? a.value - b.value : b.value - a.value))[0]
    : null;
  const worstPoint = chartData.length
    ? [...chartData].sort((a, b) => (indicator?.direction === "lower_is_better" ? b.value - a.value : a.value - b.value))[0]
    : null;
  const trendDelta = latestPoint ? latestPoint.value - latestPoint.previous : 0;
  const achievementGaugeValue = Math.max(0, Math.min(160, latestPoint?.achievementPct ?? 0));

  if (loading) {
    return <p className="text-sm text-muted-foreground">Carregando graficos...</p>;
  }

  if (allIndicators.length === 0) {
    return <p className="text-sm text-muted-foreground">Nenhum indicador disponivel para exibicao.</p>;
  }

  if (!indicator) {
    return <p className="text-sm text-muted-foreground">Nenhum indicador encontrado para o filtro selecionado.</p>;
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-2 md:flex-row md:items-center">
        <Select value={selectedId} onValueChange={setSelectedId}>
          <SelectTrigger className="h-9 w-[300px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {filteredIndicators.map((item) => (
              <SelectItem key={item.id} value={item.id}>
                {item.title}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={filterArea} onValueChange={setFilterArea}>
          <SelectTrigger className="h-9 w-[180px]">
            <SelectValue placeholder="Area" />
          </SelectTrigger>
          <SelectContent>
            {areas.map((area) => (
              <SelectItem key={area} value={area}>
                {area}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={filterCategory} onValueChange={setFilterCategory} disabled={availableCategories.length <= 1}>
          <SelectTrigger className="h-9 w-[180px]">
            <SelectValue placeholder="Categoria" />
          </SelectTrigger>
          <SelectContent>
            {availableCategories.map((category) => (
              <SelectItem key={category} value={category}>
                {category}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={chartType} onValueChange={(value) => setChartType(value as "area" | "bar" | "line")}>
          <SelectTrigger className="h-9 w-[170px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="area">Area</SelectItem>
            <SelectItem value="bar">Barras</SelectItem>
            <SelectItem value="line">Linha</SelectItem>
          </SelectContent>
        </Select>

        {currentTrafficLight ? (
          <Badge
            variant="outline"
            className="h-7 border px-2 text-xs"
            style={{ color: trafficLightColors[currentTrafficLight], borderColor: trafficLightColors[currentTrafficLight] }}
          >
            {currentTrafficLight === "green" ? "Na meta" : currentTrafficLight === "yellow" ? "Atencao" : "Fora da meta"}
          </Badge>
        ) : (
          <Badge variant="outline" className="h-7 px-2 text-xs">
            Sem lancamentos
          </Badge>
        )}
      </div>

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        <Card className="border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <CardContent className="p-4">
            <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">Ultimo valor</p>
            <p className="mt-2 text-2xl font-semibold text-foreground">{latestPoint ? formatMetric(latestPoint.value, indicator.unit) : "--"}</p>
            <p className="mt-1 text-xs text-muted-foreground">Meta atual: {latestPoint ? formatMetric(latestPoint.target, indicator.unit) : "--"}</p>
          </CardContent>
        </Card>

        <Card className="border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <CardContent className="p-4">
            <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">Atingimento</p>
            <p className="mt-2 text-2xl font-semibold text-foreground">{latestPoint ? `${latestPoint.achievementPct.toFixed(1)}%` : "--"}</p>
            <p className="mt-1 text-xs text-muted-foreground">Comparado com a meta do periodo</p>
          </CardContent>
        </Card>

        <Card className="border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <CardContent className="p-4">
            <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">Media historica</p>
            <p className="mt-2 text-2xl font-semibold text-foreground">{chartData.length ? formatMetric(averageValue, indicator.unit) : "--"}</p>
            <p className="mt-1 text-xs text-muted-foreground">Baseado em {chartData.length} periodo(s)</p>
          </CardContent>
        </Card>

        <Card className="border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <CardContent className="p-4">
            <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">Variacao recente</p>
            <p className="mt-2 text-2xl font-semibold text-foreground">{latestPoint ? formatMetric(trendDelta, indicator.unit) : "--"}</p>
            <p className="mt-1 text-xs text-muted-foreground">Contra o periodo imediatamente anterior</p>
          </CardContent>
        </Card>
      </div>

      <Card className="border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <CardHeader className="pb-2">
          <CardTitle className="text-base">{indicator.title}</CardTitle>
          <p className="text-xs text-muted-foreground">
            {indicator.description || "Sem descricao cadastrada"} | Area: {indicator.area}{indicator.category ? ` | Categoria: ${indicator.category}` : ""}
          </p>
        </CardHeader>
        <CardContent>
          {chartData.length === 0 ? (
            <div className="flex h-[320px] items-center justify-center text-sm text-muted-foreground">
              Este indicador ainda nao possui lancamentos para gerar grafico.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={320}>
              {chartType === "area" ? (
                <AreaChart data={chartData} margin={{ top: 10, right: 15, bottom: 0, left: -10 }}>
                  <defs>
                    <linearGradient id="quality-area-grad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="hsl(218,100%,52%)" stopOpacity={0.2} />
                      <stop offset="100%" stopColor="hsl(218,100%,52%)" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                  <YAxis domain={[yMin, yMax]} tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ borderRadius: 8, border: "1px solid #e2e8f0", boxShadow: "0 4px 12px rgba(0,0,0,0.08)", fontSize: 12 }} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Line type="monotone" dataKey="target" stroke="#94a3b8" strokeDasharray="6 3" strokeWidth={2} dot={false} name="Meta" />
                  <Area type="monotone" dataKey="value" stroke="hsl(218,100%,52%)" strokeWidth={2.5} fill="url(#quality-area-grad)" name="Resultado" />
                </AreaChart>
              ) : chartType === "bar" ? (
                <BarChart data={chartData} margin={{ top: 10, right: 15, bottom: 0, left: -10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                  <YAxis domain={[yMin, yMax]} tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ borderRadius: 8, border: "1px solid #e2e8f0", boxShadow: "0 4px 12px rgba(0,0,0,0.08)", fontSize: 12 }} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Line type="monotone" dataKey="target" stroke="#94a3b8" strokeDasharray="6 3" strokeWidth={2} dot={false} name="Meta" />
                  <Bar dataKey="value" radius={[4, 4, 0, 0]} name="Resultado">
                    {chartData.map((point) => (
                      <Cell key={point.period} fill={getStatusFill(point.status)} />
                    ))}
                  </Bar>
                </BarChart>
              ) : (
                <LineChart data={chartData} margin={{ top: 10, right: 15, bottom: 0, left: -10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                  <YAxis domain={[yMin, yMax]} tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ borderRadius: 8, border: "1px solid #e2e8f0", boxShadow: "0 4px 12px rgba(0,0,0,0.08)", fontSize: 12 }} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Line type="monotone" dataKey="target" stroke="#94a3b8" strokeDasharray="6 3" strokeWidth={2} dot={false} name="Meta" />
                  <Line type="monotone" dataKey="value" stroke="hsl(218,100%,52%)" strokeWidth={3} dot={{ r: 4, fill: "hsl(218,100%,52%)" }} name="Resultado" />
                </LineChart>
              )}
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-5 xl:grid-cols-2">
        <Card className="border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Comparacao com Periodo Anterior</CardTitle>
            <p className="text-xs text-muted-foreground">Leitura de continuidade mes a mes</p>
          </CardHeader>
          <CardContent>
            {chartData.length === 0 ? (
              <div className="flex h-[260px] items-center justify-center text-sm text-muted-foreground">Sem historico suficiente para comparacao.</div>
            ) : (
              <ResponsiveContainer width="100%" height={260}>
                <ComposedChart data={chartData} margin={{ top: 10, right: 15, bottom: 0, left: -10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ borderRadius: 8, border: "1px solid #e2e8f0", fontSize: 12 }} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="previous" fill="#cbd5e1" radius={[3, 3, 0, 0]} name="Periodo anterior" />
                  <Line type="monotone" dataKey="value" stroke="hsl(218,100%,52%)" strokeWidth={2.5} dot={{ r: 3 }} name="Periodo atual" />
                </ComposedChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card className="border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Desvio vs Meta</CardTitle>
            <p className="text-xs text-muted-foreground">Barras positivas significam desempenho favoravel para a regra do indicador</p>
          </CardHeader>
          <CardContent>
            {chartData.length === 0 ? (
              <div className="flex h-[260px] items-center justify-center text-sm text-muted-foreground">Sem historico suficiente para analise de desvio.</div>
            ) : (
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={chartData} margin={{ top: 10, right: 15, bottom: 0, left: -10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                  <YAxis domain={[-Math.ceil(deltaLimit * 1.2), Math.ceil(deltaLimit * 1.2)]} tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ borderRadius: 8, border: "1px solid #e2e8f0", fontSize: 12 }} formatter={(value: number) => [formatMetric(value, indicator.unit), "Desvio"]} />
                  <ReferenceLine y={0} stroke="#94a3b8" strokeDasharray="4 4" />
                  <Bar dataKey="delta" radius={[4, 4, 0, 0]} name="Desvio">
                    {chartData.map((point) => (
                      <Cell key={point.period} fill={getStatusFill(point.status)} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.3fr_0.9fr]">
        <Card className="border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Media Movel de 3 Periodos</CardTitle>
            <p className="text-xs text-muted-foreground">Suaviza oscilacoes e destaca tendencia de medio prazo</p>
          </CardHeader>
          <CardContent>
            {chartData.length === 0 ? (
              <div className="flex h-[260px] items-center justify-center text-sm text-muted-foreground">Sem historico suficiente para media movel.</div>
            ) : (
              <ResponsiveContainer width="100%" height={260}>
                <LineChart data={chartData} margin={{ top: 10, right: 15, bottom: 0, left: -10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ borderRadius: 8, border: "1px solid #e2e8f0", fontSize: 12 }} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Line type="monotone" dataKey="value" stroke="#cbd5e1" strokeWidth={2} dot={false} name="Serie bruta" />
                  <Line type="monotone" dataKey="rollingAvg" stroke="hsl(218,100%,52%)" strokeWidth={3} dot={{ r: 3 }} name="Media movel" />
                  <Line type="monotone" dataKey="target" stroke="#94a3b8" strokeDasharray="6 3" strokeWidth={2} dot={false} name="Meta" />
                </LineChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card className="border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Gauge de Atingimento</CardTitle>
            <p className="text-xs text-muted-foreground">Leitura instantanea do ultimo periodo</p>
          </CardHeader>
          <CardContent className="flex flex-col items-center gap-4">
            {latestPoint ? (
              <>
                <div className="relative h-[220px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <RadialBarChart
                      data={[{ name: "atingimento", value: achievementGaugeValue, fill: currentTrafficLight ? getStatusFill(currentTrafficLight) : "#94a3b8" }]}
                      innerRadius="62%"
                      outerRadius="100%"
                      startAngle={210}
                      endAngle={-30}
                      barSize={18}
                    >
                      <PolarAngleAxis type="number" domain={[0, 160]} tick={false} />
                      <RadialBar background clockWise dataKey="value" cornerRadius={12} />
                    </RadialBarChart>
                  </ResponsiveContainer>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-3xl font-semibold text-foreground">{latestPoint.achievementPct.toFixed(0)}%</span>
                    <span className="text-xs text-muted-foreground">do objetivo atual</span>
                  </div>
                </div>
                <div className="grid w-full gap-2 text-sm">
                  <div className="flex items-center justify-between rounded-lg border border-border/70 px-3 py-2">
                    <span className="text-muted-foreground">Melhor ponto</span>
                    <span className="font-medium text-foreground">{bestPoint ? formatMetric(bestPoint.value, indicator.unit) : "--"}</span>
                  </div>
                  <div className="flex items-center justify-between rounded-lg border border-border/70 px-3 py-2">
                    <span className="text-muted-foreground">Pior ponto</span>
                    <span className="font-medium text-foreground">{worstPoint ? formatMetric(worstPoint.value, indicator.unit) : "--"}</span>
                  </div>
                </div>
              </>
            ) : (
              <div className="flex h-[260px] items-center justify-center text-sm text-muted-foreground">Sem historico para gauge.</div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card className="border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Matriz Mensal de Status</CardTitle>
          <p className="text-xs text-muted-foreground">Mapa rapido de desempenho por periodo</p>
        </CardHeader>
        <CardContent>
          {chartData.length === 0 ? (
            <div className="flex h-[140px] items-center justify-center text-sm text-muted-foreground">Sem historico para matriz mensal.</div>
          ) : (
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
              {chartData.map((point) => (
                <div key={point.period} className={`rounded-xl p-3 ring-1 ${getStatusClasses(point.status)}`}>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium uppercase tracking-[0.18em]">{point.label}</span>
                    <span className="rounded-full bg-white/70 px-2 py-0.5 text-[10px] font-semibold dark:bg-slate-900/50">
                      {point.status === "green" ? "OK" : point.status === "yellow" ? "ALERTA" : "CRITICO"}
                    </span>
                  </div>
                  <p className="mt-3 text-lg font-semibold">{formatMetric(point.value, indicator.unit)}</p>
                  <p className="mt-1 text-xs opacity-80">Meta: {formatMetric(point.target, indicator.unit)}</p>
                  <p className="mt-2 text-xs opacity-80">Atingimento: {point.achievementPct.toFixed(1)}%</p>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
