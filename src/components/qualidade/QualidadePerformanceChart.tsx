import { useMemo } from "react";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine, ReferenceArea } from "recharts";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { qualityIndicators } from "@/data/qualidadeMockData";

/**
 * Computes a normalized 0–100 "performance score" per month across all indicators.
 * Each indicator contributes its % of target achieved (capped at 120%).
 */
export function QualidadePerformanceChart() {
  const chartData = useMemo(() => {
    const months = qualityIndicators[0].history.map(h => h.period);

    return months.map((period, monthIdx) => {
      let totalScore = 0;
      qualityIndicators.forEach(ind => {
        const val = ind.history[monthIdx]?.value ?? 0;
        let pct: number;
        if (ind.direction === "higher_is_better") {
          pct = ind.target > 0 ? (val / ind.target) * 100 : 100;
        } else {
          pct = val > 0 ? (ind.target / val) * 100 : 100;
        }
        totalScore += Math.min(pct, 120);
      });
      const avg = totalScore / qualityIndicators.length;
      return {
        period,
        label: format(new Date(period + "-01"), "MMM yy", { locale: ptBR }),
        score: Math.round(avg * 10) / 10,
      };
    });
  }, []);

  const target = 100;
  const yellowLow = 85;
  const redLow = 70;

  // Determine Y axis domain
  const minVal = Math.min(...chartData.map(d => d.score));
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

        {/* Tolerance bands */}
        <ReferenceArea y1={target} y2={120} fill="#22c55e" fillOpacity={0.06} />
        <ReferenceArea y1={yellowLow} y2={target} fill="#eab308" fillOpacity={0.06} />
        <ReferenceArea y1={yMin} y2={yellowLow} fill="#ef4444" fillOpacity={0.06} />

        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
        <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
        <YAxis domain={[yMin, 120]} tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
        <Tooltip
          formatter={(val: number) => [`${val}%`, "Performance"]}
          contentStyle={{
            borderRadius: 8,
            border: "1px solid #e2e8f0",
            boxShadow: "0 4px 12px rgba(0,0,0,0.08)",
            fontSize: 12,
          }}
        />

        {/* Reference lines */}
        <ReferenceLine y={target} stroke="#22c55e" strokeDasharray="4 4" strokeWidth={1.5} label={{ value: "Meta 100%", position: "right", fontSize: 10, fill: "#22c55e" }} />
        <ReferenceLine y={yellowLow} stroke="#eab308" strokeDasharray="4 4" strokeWidth={1} label={{ value: "Alerta 85%", position: "right", fontSize: 10, fill: "#eab308" }} />
        <ReferenceLine y={redLow} stroke="#ef4444" strokeDasharray="4 4" strokeWidth={1} label={{ value: "Crítico 70%", position: "right", fontSize: 10, fill: "#ef4444" }} />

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
