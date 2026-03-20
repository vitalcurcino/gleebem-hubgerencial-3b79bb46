import { useEffect, useMemo, useState } from "react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { CalendarDays, Copy, Save } from "lucide-react";

import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

type MonthTarget = {
  period: string;
  label: string;
  value: string;
  saved: boolean;
};

type Props = {
  indicatorId: string | null;
  indicatorTitle: string;
  defaultTarget: number;
  unit: string;
  startedAt?: string | null;
  createdAt?: string | null;
};

function generateMonthsForYear(year: number): { period: string; label: string }[] {
  return Array.from({ length: 12 }, (_, i) => {
    const date = new Date(year, i, 1);
    return {
      period: format(date, "yyyy-MM"),
      label: format(date, "MMMM", { locale: ptBR }),
    };
  });
}

function getStartYear(startedAt?: string | null, createdAt?: string | null) {
  const source = (startedAt || createdAt || "").slice(0, 10);
  const [year] = source.split("-").map(Number);
  return year || new Date().getFullYear();
}

export function MonthlyTargetsEditor({ indicatorId, indicatorTitle, defaultTarget, unit, startedAt, createdAt }: Props) {
  const currentYear = new Date().getFullYear();
  const startYear = useMemo(() => getStartYear(startedAt, createdAt), [startedAt, createdAt]);
  const [selectedYear, setSelectedYear] = useState(String(currentYear));
  const [targets, setTargets] = useState<MonthTarget[]>([]);
  const [saving, setSaving] = useState(false);
  const [open, setOpen] = useState(false);

  const years = useMemo(() => {
    const result: string[] = [];
    for (let year = currentYear + 1; year >= startYear; year -= 1) {
      result.push(String(year));
    }
    return result;
  }, [currentYear, startYear]);

  useEffect(() => {
    if (!years.includes(selectedYear)) {
      setSelectedYear(years[0] ?? String(currentYear));
    }
  }, [currentYear, selectedYear, years]);

  const months = useMemo(() => generateMonthsForYear(Number(selectedYear)), [selectedYear]);

  const loadTargets = async () => {
    if (!indicatorId) {
      setTargets(months.map((m) => ({ period: m.period, label: m.label, value: "", saved: false })));
      return;
    }

    const { data } = await supabase
      .from("quality_indicator_targets")
      .select("period_reference, target_value")
      .eq("indicator_id", indicatorId)
      .like("period_reference", `${selectedYear}-%`);

    const savedMap = new Map((data || []).map((d: any) => [d.period_reference, d.target_value]));

    setTargets(
      months.map((m) => ({
        period: m.period,
        label: m.label,
        value: savedMap.has(m.period) ? String(savedMap.get(m.period)) : "",
        saved: savedMap.has(m.period),
      }))
    );
  };

  useEffect(() => {
    if (open) loadTargets();
  }, [open, selectedYear, indicatorId]);

  const handleValueChange = (period: string, value: string) => {
    setTargets((prev) => prev.map((t) => (t.period === period ? { ...t, value, saved: false } : t)));
  };

  const handleFillAll = () => {
    const firstFilled = targets.find((t) => t.value !== "");
    const fillValue = firstFilled ? firstFilled.value : String(defaultTarget);
    setTargets((prev) => prev.map((t) => ({ ...t, value: fillValue, saved: false })));
  };

  const handleSave = async () => {
    if (!indicatorId) {
      toast({ title: "Salve o indicador antes de definir metas mensais", variant: "destructive" });
      return;
    }

    const toSave = targets.filter((t) => t.value !== "");
    if (toSave.length === 0) {
      toast({ title: "Nenhuma meta preenchida", variant: "destructive" });
      return;
    }

    setSaving(true);

    const rows = toSave.map((t) => ({
      indicator_id: indicatorId,
      period_reference: t.period,
      target_value: parseFloat(t.value) || 0,
    }));

    const { error } = await supabase
      .from("quality_indicator_targets")
      .upsert(rows as any, { onConflict: "indicator_id,period_reference" });

    setSaving(false);

    if (error) {
      toast({ title: "Erro ao salvar metas", description: error.message, variant: "destructive" });
      return;
    }

    toast({ title: `${toSave.length} meta(s) salva(s) com sucesso` });
    loadTargets();
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="w-full gap-2">
          <CalendarDays className="h-4 w-4" />
          Definir Metas Mensais
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] max-w-md overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-base">Metas Mensais — {indicatorTitle || "Novo Indicador"}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <Label className="shrink-0">Ano:</Label>
            <Select value={selectedYear} onValueChange={setSelectedYear}>
              <SelectTrigger className="w-[120px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {years.map((y) => (
                  <SelectItem key={y} value={y}>{y}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button variant="ghost" size="sm" className="ml-auto gap-1 text-xs" onClick={handleFillAll}>
              <Copy className="h-3 w-3" />
              Replicar valor
            </Button>
          </div>

          <p className="text-xs text-muted-foreground">
            Cadastre metas mensais desde o inicio do indicador para que os lancamentos usem a meta correta em cada periodo.
          </p>

          <div className="grid grid-cols-2 gap-x-3 gap-y-2">
            {targets.map((t) => (
              <div key={t.period} className="flex items-center gap-2">
                <span className="w-[72px] shrink-0 text-xs capitalize text-muted-foreground">
                  {t.label.substring(0, 3)}
                </span>
                <Input
                  type="number"
                  step="any"
                  value={t.value}
                  onChange={(e) => handleValueChange(t.period, e.target.value)}
                  placeholder={String(defaultTarget)}
                  className={`h-8 text-sm ${t.saved ? "border-green-300 bg-green-50 dark:border-green-800 dark:bg-green-950" : ""}`}
                />
                <span className="shrink-0 text-[10px] text-muted-foreground">{unit}</span>
              </div>
            ))}
          </div>

          <Button onClick={handleSave} disabled={saving || !indicatorId} className="w-full gap-2">
            <Save className="h-4 w-4" />
            {saving ? "Salvando..." : "Salvar Metas do Ano"}
          </Button>

          {!indicatorId && (
            <p className="text-center text-xs text-muted-foreground">
              Crie ou salve o indicador primeiro para poder definir metas mensais.
            </p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
