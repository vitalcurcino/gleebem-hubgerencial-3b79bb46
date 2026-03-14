import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { qualityIndicators, getTrafficLight, trafficLightColors, type TrafficLight } from "@/data/qualidadeMockData";
import { QualidadeAreaChart } from "./QualidadeAreaChart";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

const trafficLabels: Record<TrafficLight, string> = { green: "Na meta", yellow: "Atenção", red: "Fora da meta" };

export function QualidadeDetalhes() {
  const [selectedId, setSelectedId] = useState(qualityIndicators[0].id);
  const ind = qualityIndicators.find(i => i.id === selectedId)!;
  const tl = getTrafficLight(ind);
  const current = ind.history[ind.history.length - 1];

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
        <Select value={selectedId} onValueChange={setSelectedId}>
          <SelectTrigger className="w-full sm:w-[320px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            {qualityIndicators.map(i => (
              <SelectItem key={i.id} value={i.id}>{i.title}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Badge
          variant="outline"
          className="text-xs px-2 py-1 border w-fit"
          style={{ color: trafficLightColors[tl], borderColor: trafficLightColors[tl] }}
        >
          {trafficLabels[tl]}
        </Badge>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2 border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">{ind.title}</CardTitle>
            <p className="text-xs text-muted-foreground">{ind.description}</p>
          </CardHeader>
          <CardContent>
            <QualidadeAreaChart data={ind.history} color={trafficLightColors[tl]} target={ind.target} />
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card className="border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <CardContent className="p-4 space-y-3">
              <p className="text-xs text-muted-foreground font-medium">Valor Atual</p>
              <p className="text-3xl font-bold text-foreground">{current.value}<span className="text-sm text-muted-foreground ml-1">{ind.unit}</span></p>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div><span className="text-muted-foreground">Meta:</span> <span className="font-semibold">{ind.target} {ind.unit}</span></div>
                <div><span className="text-muted-foreground">Direção:</span> <span className="font-semibold">{ind.direction === "higher_is_better" ? "↑ Maior" : "↓ Menor"}</span></div>
                <div><span className="text-muted-foreground">Frequência:</span> <span className="font-semibold">{ind.frequency}</span></div>
                <div><span className="text-muted-foreground">Dono:</span> <span className="font-semibold">{ind.owner}</span></div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <CardHeader className="pb-2"><CardTitle className="text-sm">Histórico</CardTitle></CardHeader>
            <CardContent className="p-0">
              <div className="max-h-[200px] overflow-y-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-xs">Período</TableHead>
                      <TableHead className="text-xs text-right">Valor</TableHead>
                      <TableHead className="text-xs text-right">vs Meta</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {[...ind.history].reverse().map(h => {
                      const diff = ind.direction === "higher_is_better"
                        ? h.value - ind.target
                        : ind.target - h.value;
                      return (
                        <TableRow key={h.period}>
                          <TableCell className="text-xs">{format(new Date(h.period + "-01"), "MMM yy", { locale: ptBR })}</TableCell>
                          <TableCell className="text-xs text-right font-medium">{h.value} {ind.unit}</TableCell>
                          <TableCell className={`text-xs text-right font-semibold ${diff >= 0 ? "text-green-600" : "text-red-500"}`}>
                            {diff >= 0 ? "+" : ""}{diff.toFixed(1)}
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
      </div>
    </div>
  );
}
