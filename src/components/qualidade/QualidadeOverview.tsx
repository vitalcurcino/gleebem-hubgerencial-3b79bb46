import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ShieldCheck, CheckCircle2, AlertTriangle, XCircle, ClipboardList, Wrench, TrendingUp, TrendingDown, Minus, ChevronRight } from "lucide-react";
import { qualityIndicators, getTrafficLight, getTrend, trafficLightColors, type TrafficLight, type QualityIndicatorMock } from "@/data/qualidadeMockData";
import { QualidadePerformanceChart } from "./QualidadePerformanceChart";

const trafficLabels: Record<TrafficLight, string> = { green: "Na meta", yellow: "Atenção", red: "Fora da meta" };

export function QualidadeOverview() {
  const navigate = useNavigate();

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

  // Mock values for NC and action plans
  const ncAbertas = 2;
  const planosAndamento = 3;

  const kpiCards = [
    { label: "Total de Indicadores", value: summary.total, icon: ShieldCheck, color: "hsl(var(--primary))", bgClass: "bg-blue-50 dark:bg-blue-500/15", textClass: "text-blue-600 dark:text-blue-400" },
    { label: "Na Meta", value: summary.green, icon: CheckCircle2, color: trafficLightColors.green, bgClass: "bg-emerald-50 dark:bg-emerald-500/15", textClass: "text-emerald-600 dark:text-emerald-400" },
    { label: "Em Alerta", value: summary.yellow, icon: AlertTriangle, color: trafficLightColors.yellow, bgClass: "bg-amber-50 dark:bg-amber-500/15", textClass: "text-amber-600 dark:text-amber-400" },
    { label: "NC Abertas", value: ncAbertas, icon: XCircle, color: trafficLightColors.red, bgClass: "bg-red-50 dark:bg-red-500/15", textClass: "text-red-600 dark:text-red-400" },
    { label: "Planos de Ação", value: planosAndamento, icon: Wrench, color: "#8b5cf6", bgClass: "bg-violet-50 dark:bg-violet-500/15", textClass: "text-violet-600 dark:text-violet-400" },
  ];

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5">
        {kpiCards.map(card => (
          <Card key={card.label} className="border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <CardContent className="p-4 flex items-center gap-3">
              <div className={`h-10 w-10 rounded-lg flex items-center justify-center flex-shrink-0 ${card.bgClass}`}>
                <card.icon className={`h-5 w-5 ${card.textClass}`} />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">{card.value}</p>
                <p className="text-[11px] text-muted-foreground leading-tight">{card.label}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Performance chart */}
      <Card className="border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Performance Geral — Média dos Indicadores</CardTitle>
          <p className="text-xs text-muted-foreground">Evolução mensal com faixa de tolerância (verde/amarelo/vermelho)</p>
        </CardHeader>
        <CardContent>
          <QualidadePerformanceChart />
        </CardContent>
      </Card>

      {/* Indicator table */}
      <Card className="border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <CardHeader className="pb-2 flex flex-row items-center justify-between">
          <CardTitle className="text-base">Indicadores</CardTitle>
          <button
            onClick={() => navigate("/qualidade/indicadores")}
            className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
          >
            Ver todos <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </CardHeader>
        <CardContent className="p-0">
          {/* Mobile card view */}
          <div className="md:hidden divide-y divide-border">
            {qualityIndicators.map(ind => {
              const tl = getTrafficLight(ind);
              const trend = getTrend(ind);
              const current = ind.history[ind.history.length - 1];
              const TrendIcon = trend === "up" ? TrendingUp : trend === "down" ? TrendingDown : Minus;
              const trendIsGood = ind.direction === "higher_is_better" ? trend === "up" : trend === "down";

              return (
                <div key={ind.id} className="p-3 cursor-pointer hover:bg-muted/50" onClick={() => navigate("/qualidade/detalhes")}>
                  <div className="flex items-start gap-2.5">
                    <div className="h-3 w-3 rounded-full mt-1 shrink-0" style={{ backgroundColor: trafficLightColors[tl] }} />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">{ind.title}</p>
                      <p className="text-[11px] text-muted-foreground">{ind.category} • {ind.owner}</p>
                      <div className="flex items-center gap-3 mt-1.5">
                        <span className="text-xs text-muted-foreground">Meta: {ind.target} {ind.unit}</span>
                        <span className="text-sm font-bold" style={{ color: trafficLightColors[tl] }}>
                          {current.value} {ind.unit}
                        </span>
                        <TrendIcon className={`h-3.5 w-3.5 ${trendIsGood ? "text-emerald-600" : trend === "stable" ? "text-muted-foreground" : "text-red-500"}`} />
                        <Badge
                          variant="outline"
                          className="text-[10px] border ml-auto"
                          style={{ color: trafficLightColors[tl], borderColor: trafficLightColors[tl] }}
                        >
                          {trafficLabels[tl]}
                        </Badge>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop table view */}
          <div className="hidden md:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-8"></TableHead>
                  <TableHead>Indicador</TableHead>
                  <TableHead>Responsável</TableHead>
                  <TableHead className="text-right">Meta</TableHead>
                  <TableHead className="text-right">Atual</TableHead>
                  <TableHead className="text-center">Tendência</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {qualityIndicators.map(ind => {
                  const tl = getTrafficLight(ind);
                  const trend = getTrend(ind);
                  const current = ind.history[ind.history.length - 1];
                  const TrendIcon = trend === "up" ? TrendingUp : trend === "down" ? TrendingDown : Minus;
                  const trendIsGood = ind.direction === "higher_is_better" ? trend === "up" : trend === "down";

                  return (
                    <TableRow key={ind.id} className="cursor-pointer hover:bg-muted/50" onClick={() => navigate("/qualidade/detalhes")}>
                      <TableCell>
                        <div className="h-3 w-3 rounded-full mx-auto" style={{ backgroundColor: trafficLightColors[tl] }} />
                      </TableCell>
                      <TableCell>
                        <p className="text-sm font-medium text-foreground">{ind.title}</p>
                        <p className="text-[11px] text-muted-foreground">{ind.category}</p>
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">{ind.owner}</TableCell>
                      <TableCell className="text-right text-sm text-muted-foreground">{ind.target} {ind.unit}</TableCell>
                      <TableCell className="text-right">
                        <span className="text-sm font-bold" style={{ color: trafficLightColors[tl] }}>
                          {current.value} {ind.unit}
                        </span>
                      </TableCell>
                      <TableCell className="text-center">
                        <TrendIcon className={`h-4 w-4 mx-auto ${trendIsGood ? "text-emerald-600" : trend === "stable" ? "text-muted-foreground" : "text-red-500"}`} />
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant="outline"
                          className="text-[10px] border"
                          style={{ color: trafficLightColors[tl], borderColor: trafficLightColors[tl] }}
                        >
                          {trafficLabels[tl]}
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
