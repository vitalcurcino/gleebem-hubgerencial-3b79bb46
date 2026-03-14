import { useMemo } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ShieldCheck, TrendingUp, TrendingDown, Minus, ArrowRight } from "lucide-react";
import { qualityIndicators, getTrafficLight, getTrend, trafficLightColors, type TrafficLight } from "@/data/qualidadeMockData";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { QualidadeAreaChart } from "./QualidadeAreaChart";

const trafficLabels: Record<TrafficLight, string> = {
  green: "Na meta",
  yellow: "Atenção",
  red: "Fora da meta",
};

export function QualidadeOverview() {
  const summary = useMemo(() => {
    let green = 0, yellow = 0, red = 0;
    qualityIndicators.forEach(ind => {
      const tl = getTrafficLight(ind);
      if (tl === "green") green++;
      else if (tl === "yellow") yellow++;
      else red++;
    });
    return { green, yellow, red, total: qualityIndicators.length };
  }, []);

  return (
    <div className="space-y-6">
      {/* Summary cards */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <SummaryCard label="Total de Indicadores" value={summary.total} color="hsl(var(--primary))" icon={<ShieldCheck className="h-5 w-5" />} />
        <SummaryCard label="Na Meta" value={summary.green} color={trafficLightColors.green} />
        <SummaryCard label="Atenção" value={summary.yellow} color={trafficLightColors.yellow} />
        <SummaryCard label="Fora da Meta" value={summary.red} color={trafficLightColors.red} />
      </div>

      {/* Indicator cards with mini charts */}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {qualityIndicators.map(ind => {
          const tl = getTrafficLight(ind);
          const trend = getTrend(ind);
          const current = ind.history[ind.history.length - 1];
          const TrendIcon = trend === "up" ? TrendingUp : trend === "down" ? TrendingDown : Minus;
          const trendIsGood = ind.direction === "higher_is_better" ? trend === "up" : trend === "down";

          return (
            <Card key={ind.id} className="border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900 overflow-hidden">
              <CardContent className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium text-muted-foreground truncate">{ind.category}</p>
                    <h4 className="text-sm font-semibold text-foreground leading-tight mt-0.5">{ind.title}</h4>
                  </div>
                  <div
                    className="h-3 w-3 rounded-full flex-shrink-0 mt-1"
                    style={{ backgroundColor: trafficLightColors[tl] }}
                    title={trafficLabels[tl]}
                  />
                </div>

                <div className="flex items-end justify-between">
                  <div>
                    <span className="text-2xl font-bold text-foreground">{current.value}</span>
                    <span className="text-sm text-muted-foreground ml-1">{ind.unit}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <TrendIcon className={`h-4 w-4 ${trendIsGood ? "text-green-600" : trend === "stable" ? "text-muted-foreground" : "text-red-500"}`} />
                    <Badge variant="outline" className="text-[10px] px-1.5">
                      Meta: {ind.target}{ind.unit}
                    </Badge>
                  </div>
                </div>

                <div className="h-16 -mx-1">
                  <QualidadeAreaChart data={ind.history} color={trafficLightColors[tl]} target={ind.target} compact />
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

function SummaryCard({ label, value, color, icon }: { label: string; value: number; color: string; icon?: React.ReactNode }) {
  return (
    <Card className="border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <CardContent className="p-4 flex items-center gap-3">
        <div className="h-10 w-10 rounded-lg flex items-center justify-center" style={{ backgroundColor: `${color}15` }}>
          {icon || <div className="h-4 w-4 rounded-full" style={{ backgroundColor: color }} />}
        </div>
        <div>
          <p className="text-2xl font-bold text-foreground">{value}</p>
          <p className="text-xs text-muted-foreground">{label}</p>
        </div>
      </CardContent>
    </Card>
  );
}
