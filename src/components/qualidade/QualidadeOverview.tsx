import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ShieldCheck, CheckCircle2, AlertTriangle, XCircle, Wrench, TrendingUp, TrendingDown, Minus, ChevronRight } from "lucide-react";

import { getTrafficLight, getTrend, qualityIndicators, trafficLightColors, type TrafficLight } from "@/data/qualidadeMockData";
import { supabase } from "@/integrations/supabase/client";
import { QualidadePerformanceChart } from "./QualidadePerformanceChart";
import { QualidadeStatCard } from "./QualidadeStatCard";

type DbIndicator = {
  id: string;
  title: string;
  description: string | null;
  unit: string;
  direction: "higher_is_better" | "lower_is_better";
  target_value: number;
  owner_email: string | null;
  owner_id: string | null;
  area: string | null;
  tolerance_lower: number | null;
  is_active: boolean;
};

type DbEntry = {
  indicator_id: string;
  period_reference: string;
  actual_value: number;
};

type Profile = {
  id: string;
  email: string | null;
  name: string | null;
};

type UnifiedIndicator = {
  id: string;
  title: string;
  owner: string | null;
  area: string | null;
  target: number;
  unit: string;
  currentValue: number | null;
  trafficLight: TrafficLight | null;
  trend: "up" | "down" | "stable" | null;
};

const trafficLabels: Record<TrafficLight, string> = { green: "Na meta", yellow: "Atencao", red: "Fora da meta" };

function computeDbTrafficLight(indicator: DbIndicator, currentValue: number | null): TrafficLight | null {
  if (currentValue == null) return null;

  const target = indicator.target_value;
  const tolerancePct = indicator.tolerance_lower ?? 15;

  if (indicator.direction === "higher_is_better") {
    if (currentValue >= target) return "green";
    if (currentValue >= target - target * (tolerancePct / 100)) return "yellow";
    return "red";
  }

  if (currentValue <= target) return "green";
  if (currentValue <= target + target * (tolerancePct / 100)) return "yellow";
  return "red";
}

function computeDbTrend(history: DbEntry[]): "up" | "down" | "stable" | null {
  if (history.length < 2) return null;
  const sorted = [...history].sort((a, b) => a.period_reference.localeCompare(b.period_reference));
  const previous = sorted[sorted.length - 2]?.actual_value;
  const current = sorted[sorted.length - 1]?.actual_value;
  if (previous == null || current == null || previous === 0) return "stable";
  const diff = ((current - previous) / previous) * 100;
  if (Math.abs(diff) < 1) return "stable";
  return diff > 0 ? "up" : "down";
}

export function QualidadeOverview() {
  const navigate = useNavigate();
  const [dbIndicators, setDbIndicators] = useState<DbIndicator[]>([]);
  const [dbEntries, setDbEntries] = useState<DbEntry[]>([]);
  const [profiles, setProfiles] = useState<Profile[]>([]);

  useEffect(() => {
    async function loadData() {
      const [indicatorResponse, entryResponse, profileResponse] = await Promise.all([
        supabase.from("quality_indicators").select("id, title, description, unit, direction, target_value, owner_email, owner_id, area, tolerance_lower, is_active").eq("is_active", true),
        supabase.from("quality_entries").select("indicator_id, period_reference, actual_value"),
        supabase.from("profiles").select("id, email, name"),
      ]);

      if (indicatorResponse.data) setDbIndicators(indicatorResponse.data as DbIndicator[]);
      if (entryResponse.data) setDbEntries(entryResponse.data as DbEntry[]);
      if (profileResponse.data) setProfiles(profileResponse.data as Profile[]);
    }

    loadData();
  }, []);

  const indicators = useMemo<UnifiedIndicator[]>(() => {
    const dbTitles = new Set(dbIndicators.map((indicator) => indicator.title.trim().toLowerCase()));

    const fromDb = dbIndicators.map((indicator) => {
      const history = dbEntries.filter((entry) => entry.indicator_id === indicator.id);
      const sorted = [...history].sort((a, b) => a.period_reference.localeCompare(b.period_reference));
      const currentValue = sorted[sorted.length - 1]?.actual_value ?? null;
      const ownerProfile = profiles.find((profile) => profile.id === indicator.owner_id);

      return {
        id: indicator.id,
        title: indicator.title,
        owner: ownerProfile?.name || ownerProfile?.email || indicator.owner_email || null,
        area: indicator.area,
        target: indicator.target_value,
        unit: indicator.unit,
        currentValue,
        trafficLight: computeDbTrafficLight(indicator, currentValue),
        trend: computeDbTrend(sorted),
      };
    });

    const fromMock = qualityIndicators
      .filter((indicator) => !dbTitles.has(indicator.title.trim().toLowerCase()))
      .map((indicator) => {
        const current = indicator.history[indicator.history.length - 1];
        return {
          id: indicator.id,
          title: indicator.title,
          owner: indicator.owner,
          area: indicator.category,
          target: indicator.target,
          unit: indicator.unit,
          currentValue: current?.value ?? null,
          trafficLight: getTrafficLight(indicator),
          trend: getTrend(indicator),
        };
      });

    return [...fromDb, ...fromMock].sort((a, b) => a.title.localeCompare(b.title));
  }, [dbEntries, dbIndicators, profiles]);

  const summary = useMemo(() => {
    let green = 0;
    let yellow = 0;
    let red = 0;

    indicators.forEach((indicator) => {
      if (indicator.trafficLight === "green") green += 1;
      else if (indicator.trafficLight === "yellow") yellow += 1;
      else if (indicator.trafficLight === "red") red += 1;
    });

    return { green, yellow, red, total: indicators.length };
  }, [indicators]);

  const ncAbertas = 2;
  const planosAndamento = 3;

  const kpiCards = [
    { label: "Total de Indicadores", value: summary.total, icon: ShieldCheck, bgClass: "bg-blue-50 dark:bg-blue-500/15", textClass: "text-blue-600 dark:text-blue-400" },
    { label: "Na Meta", value: summary.green, icon: CheckCircle2, bgClass: "bg-emerald-50 dark:bg-emerald-500/15", textClass: "text-emerald-600 dark:text-emerald-400" },
    { label: "Em Alerta", value: summary.yellow, icon: AlertTriangle, bgClass: "bg-amber-50 dark:bg-amber-500/15", textClass: "text-amber-600 dark:text-amber-400" },
    { label: "NC Abertas", value: ncAbertas, icon: XCircle, bgClass: "bg-red-50 dark:bg-red-500/15", textClass: "text-red-600 dark:text-red-400" },
    { label: "Planos de Acao", value: planosAndamento, icon: Wrench, bgClass: "bg-violet-50 dark:bg-violet-500/15", textClass: "text-violet-600 dark:text-violet-400" },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5">
        {kpiCards.map((card) => (
          <QualidadeStatCard
            key={card.label}
            icon={card.icon}
            count={card.value}
            label={card.label}
            colorClass={card.bgClass}
            iconClassName={`h-5 w-5 ${card.textClass}`}
            iconWrapperClassName="h-10 w-10 flex-shrink-0"
            countClassName="text-2xl"
            labelClassName="leading-tight"
          />
        ))}
      </div>

      <Card className="border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Performance Geral - Media dos Indicadores</CardTitle>
          <p className="text-xs text-muted-foreground">Evolucao mensal consolidada com indicadores do banco e modelos legados.</p>
        </CardHeader>
        <CardContent>
          <QualidadePerformanceChart />
        </CardContent>
      </Card>

      <Card className="border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="text-base">Indicadores</CardTitle>
          <button
            onClick={() => navigate("/qualidade/indicadores")}
            className="flex items-center gap-1 text-xs text-muted-foreground transition-colors hover:text-foreground"
          >
            Ver todos <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </CardHeader>
        <CardContent className="p-0">
          <div className="divide-y divide-border md:hidden">
            {indicators.map((indicator) => {
              const TrendIcon = indicator.trend === "up" ? TrendingUp : indicator.trend === "down" ? TrendingDown : Minus;

              return (
                <div key={indicator.id} className="cursor-pointer p-3 hover:bg-muted/50" onClick={() => navigate("/qualidade/indicadores")}>
                  <div className="flex items-start gap-2.5">
                    <div
                      className="mt-1 h-3 w-3 shrink-0 rounded-full"
                      style={{ backgroundColor: indicator.trafficLight ? trafficLightColors[indicator.trafficLight] : "#cbd5e1" }}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-foreground">{indicator.title}</p>
                      <p className="text-[11px] text-muted-foreground">{indicator.area || "Sem area"} • {indicator.owner || "Sem responsavel"}</p>
                      <div className="mt-1.5 flex items-center gap-3">
                        <span className="text-xs text-muted-foreground">Meta: {indicator.target} {indicator.unit}</span>
                        <span className="text-sm font-bold" style={{ color: indicator.trafficLight ? trafficLightColors[indicator.trafficLight] : undefined }}>
                          {indicator.currentValue != null ? `${indicator.currentValue} ${indicator.unit}` : "--"}
                        </span>
                        <TrendIcon className="h-3.5 w-3.5 text-muted-foreground" />
                        <Badge
                          variant="outline"
                          className="ml-auto border text-[10px]"
                          style={{
                            color: indicator.trafficLight ? trafficLightColors[indicator.trafficLight] : "#64748b",
                            borderColor: indicator.trafficLight ? trafficLightColors[indicator.trafficLight] : "#cbd5e1",
                          }}
                        >
                          {indicator.trafficLight ? trafficLabels[indicator.trafficLight] : "Sem lancamento"}
                        </Badge>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="hidden md:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-8"></TableHead>
                  <TableHead>Indicador</TableHead>
                  <TableHead>Responsavel</TableHead>
                  <TableHead className="text-right">Meta</TableHead>
                  <TableHead className="text-right">Atual</TableHead>
                  <TableHead className="text-center">Tendencia</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {indicators.map((indicator) => {
                  const TrendIcon = indicator.trend === "up" ? TrendingUp : indicator.trend === "down" ? TrendingDown : Minus;

                  return (
                    <TableRow key={indicator.id} className="cursor-pointer hover:bg-muted/50" onClick={() => navigate("/qualidade/indicadores")}>
                      <TableCell>
                        <div
                          className="mx-auto h-3 w-3 rounded-full"
                          style={{ backgroundColor: indicator.trafficLight ? trafficLightColors[indicator.trafficLight] : "#cbd5e1" }}
                        />
                      </TableCell>
                      <TableCell>
                        <p className="text-sm font-medium text-foreground">{indicator.title}</p>
                        <p className="text-[11px] text-muted-foreground">{indicator.area || "Sem area"}</p>
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">{indicator.owner || "Sem responsavel"}</TableCell>
                      <TableCell className="text-right text-sm text-muted-foreground">{indicator.target} {indicator.unit}</TableCell>
                      <TableCell className="text-right">
                        <span className="text-sm font-bold" style={{ color: indicator.trafficLight ? trafficLightColors[indicator.trafficLight] : undefined }}>
                          {indicator.currentValue != null ? `${indicator.currentValue} ${indicator.unit}` : "--"}
                        </span>
                      </TableCell>
                      <TableCell className="text-center">
                        <TrendIcon className="mx-auto h-4 w-4 text-muted-foreground" />
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant="outline"
                          className="border text-[10px]"
                          style={{
                            color: indicator.trafficLight ? trafficLightColors[indicator.trafficLight] : "#64748b",
                            borderColor: indicator.trafficLight ? trafficLightColors[indicator.trafficLight] : "#cbd5e1",
                          }}
                        >
                          {indicator.trafficLight ? trafficLabels[indicator.trafficLight] : "Sem lancamento"}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
