import { useEffect, useMemo, useState } from "react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine, ReferenceArea } from "recharts";

import { qualityIndicators } from "../../data/qualidadeMockData";
import { supabase } from "../../integrations/supabase/client";

type DbIndicator = {
  id: string;
  title: string;
  target_value: number;
  direction: "higher_is_better" | "lower_is_better";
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

function parsePeriodReference(period: string) {
  const [year, month] = period.split("-").map(Number);
  return new Date(year, (month || 1) - 1, 1);
}

export function QualidadePerformanceChart() {
  const [dbIndicators, setDbIndicators] = useState<DbIndicator[]>([]);
  const [dbEntries, setDbEntries] = useState<DbEntry[]>([]);
  const [dbTargets, setDbTargets] = useState<DbTarget[]>([]);

  useEffect(() => {
    async function loadData() {
      const [indicatorResponse, entryResponse, targetResponse] = await Promise.all([
        supabase.from("quality_indicators").select("id, title, target_value, direction").eq("is_active", true),
        supabase.from("quality_entries").select("indicator_id, period_reference, actual_value"),
        supabase.from("quality_indicator_targets").select("indicator_id, period_reference, target_value"),
      ]);

      if (indicatorResponse.data) setDbIndicators(indicatorResponse.data as DbIndicator[]);
      if (entryResponse.data) setDbEntries(entryResponse.data as DbEntry[]);
      if (targetResponse.data) setDbTargets(targetResponse.data as DbTarget[]);
    }

    loadData();
  }, []);

  const chartData = useMemo(() => {
    const dbTitles = new Set(dbIndicators.map((indicator) => indicator.title.trim().toLowerCase()));
    const targetMap = new Map(dbTargets.map((target) => [`${target.indicator_id}:${target.period_reference}`, target.target_value]));
    const periodMap = new Map<string, number[]>();

    dbEntries.forEach((entry) => {
      const indicator = dbIndicators.find((item) => item.id === entry.indicator_id);
      if (!indicator) return;

      const target = targetMap.get(`${entry.indicator_id}:${entry.period_reference}`) ?? indicator.target_value;
      let pct: number;
      if (indicator.direction === "higher_is_better") {
        pct = target > 0 ? (entry.actual_value / target) * 100 : 100;
      } else {
        pct = entry.actual_value > 0 ? (target / entry.actual_value) * 100 : 100;
      }

      const list = periodMap.get(entry.period_reference) ?? [];
      list.push(Math.min(pct, 120));
      periodMap.set(entry.period_reference, list);
    });

    qualityIndicators
      .filter((indicator) => !dbTitles.has(indicator.title.trim().toLowerCase()))
      .forEach((indicator) => {
        indicator.history.forEach((historyPoint) => {
          let pct: number;
          if (indicator.direction === "higher_is_better") {
            pct = indicator.target > 0 ? (historyPoint.value / indicator.target) * 100 : 100;
          } else {
            pct = historyPoint.value > 0 ? (indicator.target / historyPoint.value) * 100 : 100;
          }

          const list = periodMap.get(historyPoint.period) ?? [];
          list.push(Math.min(pct, 120));
          periodMap.set(historyPoint.period, list);
        });
      });

    return Array.from(periodMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([period, scores]) => ({
        period,
        label: format(parsePeriodReference(period), "MMM yy", { locale: ptBR }),
        score: Math.round((scores.reduce((sum, value) => sum + value, 0) / scores.length) * 10) / 10,
      }));
  }, [dbEntries, dbIndicators, dbTargets]);

  if (chartData.length === 0) {
    return <div className="flex h-[300px] items-center justify-center text-sm text-muted-foreground">Sem dados suficientes para calcular a performance geral.</div>;
  }

  const target = 100;
  const yellowLow = 85;
  const redLow = 70;
  const minVal = Math.min(...chartData.map((dataPoint) => dataPoint.score));
  const yMin = Math.floor(Math.min(minVal, redLow - 5) / 10) * 10;

  return (
    <ResponsiveContainer width="100%" height={300}>
      <AreaChart data={chartData} margin={{ top: 10, right: 15, bottom: 0, left: -10 }}>
        <defs>
          <linearGradient id="perfGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="hsl(218, 100%, 52%)" stopOpacity={0.2} />
            <stop offset="100%" stopColor="hsl(218, 100%, 52%)" stopOpacity={0.02} />
          </linearGradient>
        </defs>

        <ReferenceArea y1={target} y2={120} fill="#22c55e" fillOpacity={0.06} />
        <ReferenceArea y1={yellowLow} y2={target} fill="#eab308" fillOpacity={0.06} />
        <ReferenceArea y1={yMin} y2={yellowLow} fill="#ef4444" fillOpacity={0.06} />

        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
        <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
        <YAxis domain={[yMin, 120]} tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
        <Tooltip
          formatter={(value: number) => [`${value}%`, "Performance"]}
          contentStyle={{
            borderRadius: 8,
            border: "1px solid #e2e8f0",
            boxShadow: "0 4px 12px rgba(0,0,0,0.08)",
            fontSize: 12,
          }}
        />

        <ReferenceLine y={target} stroke="#22c55e" strokeDasharray="4 4" strokeWidth={1.5} label={{ value: "Meta 100%", position: "right", fontSize: 10, fill: "#22c55e" }} />
        <ReferenceLine y={yellowLow} stroke="#eab308" strokeDasharray="4 4" strokeWidth={1} label={{ value: "Alerta 85%", position: "right", fontSize: 10, fill: "#eab308" }} />
        <ReferenceLine y={redLow} stroke="#ef4444" strokeDasharray="4 4" strokeWidth={1} label={{ value: "Critico 70%", position: "right", fontSize: 10, fill: "#ef4444" }} />

        <Area
          type="monotone"
          dataKey="score"
          stroke="hsl(218, 100%, 52%)"
          strokeWidth={2.5}
          fill="url(#perfGrad)"
          dot={{ r: 4, fill: "hsl(218, 100%, 52%)", strokeWidth: 2, stroke: "#fff" }}
          activeDot={{ r: 6, fill: "hsl(218, 100%, 52%)" }}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}
