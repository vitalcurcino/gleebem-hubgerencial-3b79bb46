import { useEffect, useMemo, useState } from "react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { CalendarDays, ClipboardPenLine, Copy, Save } from "lucide-react";

import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

type Indicator = {
  id: string;
  title: string;
  unit: string;
  target_value: number;
  started_at: string | null;
  created_at?: string;
};

type IndicatorTarget = {
  indicator_id: string;
  period_reference: string;
  target_value: number;
};

type MonthEntry = {
  period: string;
  label: string;
  value: string;
  target: number;
  entryId: string | null;
  disabled: boolean;
  saved: boolean;
};

type Props = {
  indicators: Indicator[];
  indicatorTargets: IndicatorTarget[];
  onSaved: () => void;
};

function parseIndicatorStartDate(startedAt?: string | null) {
  if (!startedAt) return null;
  const normalizedDate = startedAt.slice(0, 10);
  const [year, month, day] = normalizedDate.split("-").map(Number);
  if (!year || !month || !day) return null;
  return new Date(year, month - 1, day);
}

function parsePeriodReference(period: string) {
  const [year, month] = period.split("-").map(Number);
  return new Date(year, (month || 1) - 1, 1);
}

function getIndicatorMinPeriod(indicator?: Indicator | null, indicatorTargets: IndicatorTarget[] = []) {
  const earliestTargetPeriod = indicator
    ? indicatorTargets
        .filter((target) => target.indicator_id === indicator.id)
        .map((target) => target.period_reference)
        .sort()[0]
    : null;

  const parsedStartDate = parseIndicatorStartDate(indicator?.started_at);
  const startPeriod = parsedStartDate
    ? format(new Date(parsedStartDate.getFullYear(), parsedStartDate.getMonth(), 1), "yyyy-MM")
    : null;

  if (earliestTargetPeriod && startPeriod) return [earliestTargetPeriod, startPeriod].sort()[0];
  if (earliestTargetPeriod) return earliestTargetPeriod;
  if (startPeriod) return startPeriod;

  if (indicator?.created_at) {
    const normalizedDate = indicator.created_at.slice(0, 10);
    const [year, month] = normalizedDate.split("-").map(Number);
    if (year && month) return format(new Date(year, month - 1, 1), "yyyy-MM");
  }

  return "2020-01";
}

function generateMonthsForYear(year: number) {
  return Array.from({ length: 12 }, (_, i) => {
    const date = new Date(year, i, 1);
    return {
      period: format(date, "yyyy-MM"),
      label: format(date, "MMMM", { locale: ptBR }),
    };
  });
}

function getMonthStatus(month: MonthEntry) {
  if (month.disabled) return "Bloqueado";
  if (month.saved) return "Salvo";
  if (month.value !== "") return "Preenchido";
  return "Sem lancamento";
}

export function RetroactiveEntriesEditor({ indicators, indicatorTargets, onSaved }: Props) {
  const currentYear = new Date().getFullYear();
  const currentPeriod = format(new Date(), "yyyy-MM");
  const [open, setOpen] = useState(false);
  const [selectedIndicatorId, setSelectedIndicatorId] = useState("");
  const [selectedYear, setSelectedYear] = useState(String(currentYear));
  const [months, setMonths] = useState<MonthEntry[]>([]);
  const [observation, setObservation] = useState("");
  const [saving, setSaving] = useState(false);

  const selectedIndicator = useMemo(
    () => indicators.find((indicator) => indicator.id === selectedIndicatorId) ?? null,
    [indicators, selectedIndicatorId]
  );

  const minPeriod = useMemo(() => getIndicatorMinPeriod(selectedIndicator, indicatorTargets), [indicatorTargets, selectedIndicator]);

  const years = useMemo(() => {
    const minYear = Number(minPeriod.slice(0, 4));
    const result: string[] = [];
    for (let year = currentYear; year >= minYear; year -= 1) {
      result.push(String(year));
    }
    return result;
  }, [currentYear, minPeriod]);

  useEffect(() => {
    if (!selectedIndicatorId && indicators.length > 0) {
      setSelectedIndicatorId(indicators[0].id);
    }
  }, [indicators, selectedIndicatorId]);

  useEffect(() => {
    if (!years.includes(selectedYear)) {
      setSelectedYear(years[0] ?? String(currentYear));
    }
  }, [currentYear, selectedYear, years]);

  const loadEntries = async () => {
    if (!selectedIndicator) {
      setMonths([]);
      return;
    }

    const yearMonths = generateMonthsForYear(Number(selectedYear));
    const [entryResponse] = await Promise.all([
      supabase
        .from("quality_entries")
        .select("id, period_reference, actual_value")
        .eq("indicator_id", selectedIndicator.id)
        .like("period_reference", `${selectedYear}-%`),
    ]);

    const targetMap = new Map(
      indicatorTargets
        .filter((target) => target.indicator_id === selectedIndicator.id)
        .map((target) => [target.period_reference, target.target_value])
    );

    const entryMap = new Map((entryResponse.data || []).map((entry: any) => [entry.period_reference, entry]));

    setMonths(
      yearMonths.map((month) => {
        const existingEntry = entryMap.get(month.period);
        const disabled = month.period < minPeriod || month.period > currentPeriod;

        return {
          period: month.period,
          label: month.label,
          value: existingEntry ? String(existingEntry.actual_value) : "",
          target: targetMap.get(month.period) ?? selectedIndicator.target_value,
          entryId: existingEntry?.id ?? null,
          disabled,
          saved: Boolean(existingEntry),
        };
      })
    );
  };

  useEffect(() => {
    if (open) loadEntries();
  }, [open, selectedIndicatorId, selectedYear, minPeriod]);

  const handleValueChange = (period: string, value: string) => {
    setMonths((prev) => prev.map((month) => (month.period === period ? { ...month, value, saved: false } : month)));
  };

  const handleFillAll = () => {
    const firstFilled = months.find((month) => month.value !== "" && !month.disabled);
    const fillValue = firstFilled?.value ?? "";
    if (!fillValue) return;

    setMonths((prev) => prev.map((month) => (month.disabled ? month : { ...month, value: fillValue, saved: false })));
  };

  const handleSave = async () => {
    if (!selectedIndicator) {
      toast({ title: "Selecione um indicador", variant: "destructive" });
      return;
    }

    const rowsToPersist = months.filter((month) => !month.disabled && month.value !== "");
    if (rowsToPersist.length === 0) {
      toast({ title: "Nenhum lancamento preenchido", variant: "destructive" });
      return;
    }

    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!session) return;

    setSaving(true);

    const updates = rowsToPersist.filter((month) => month.entryId);
    const inserts = rowsToPersist.filter((month) => !month.entryId);

    const updatePromises = updates.map((month) =>
      supabase
        .from("quality_entries")
        .update({
          actual_value: parseFloat(month.value) || 0,
          observation: observation.trim() || null,
        } as any)
        .eq("id", month.entryId as string)
    );

    const insertPromise =
      inserts.length > 0
        ? supabase.from("quality_entries").insert(
            inserts.map((month) => ({
              indicator_id: selectedIndicator.id,
              period_reference: month.period,
              actual_value: parseFloat(month.value) || 0,
              observation: observation.trim() || null,
              created_by: session.user.id,
            })) as any
          )
        : Promise.resolve({ error: null } as { error: null });

    const updateResults = await Promise.all(updatePromises);
    const insertResult = await insertPromise;

    const updateError = updateResults.find((result) => result.error)?.error;
    const insertError = insertResult.error;
    setSaving(false);

    if (updateError || insertError) {
      toast({
        title: "Erro ao salvar lancamentos retroativos",
        description: updateError?.message || insertError?.message,
        variant: "destructive",
      });
      return;
    }

    toast({ title: `${rowsToPersist.length} lancamento(s) retroativo(s) salvo(s)` });
    onSaved();
    loadEntries();
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="w-full gap-2 sm:w-auto">
          <CalendarDays className="h-4 w-4" />
          Lancamentos Retroativos
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-base">Lancar Resultados Retroativos</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="grid gap-3 md:grid-cols-[1.4fr_180px_auto] md:items-end">
            <div>
              <Label>Indicador</Label>
              <Select value={selectedIndicatorId} onValueChange={setSelectedIndicatorId}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione o indicador" />
                </SelectTrigger>
                <SelectContent>
                  {indicators.map((indicator) => (
                    <SelectItem key={indicator.id} value={indicator.id}>
                      {indicator.title} ({indicator.unit})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>Ano</Label>
              <Select value={selectedYear} onValueChange={setSelectedYear}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {years.map((year) => (
                    <SelectItem key={year} value={year}>
                      {year}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <Button variant="ghost" size="sm" className="gap-1 text-xs" onClick={handleFillAll}>
              <Copy className="h-3 w-3" />
              Replicar valor
            </Button>
          </div>

          <div>
            <Label>Observacao padrao</Label>
            <Textarea
              value={observation}
              onChange={(event) => setObservation(event.target.value)}
              placeholder="Observacao opcional aplicada aos meses salvos nesta operacao"
              rows={2}
            />
          </div>

          <div className="rounded-xl border border-border/70">
            <div className="grid grid-cols-[80px_1fr_120px_88px] gap-3 border-b border-border/70 px-4 py-3 text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">
              <span>Mes</span>
              <span>Realizado</span>
              <span>Meta</span>
              <span>Status</span>
            </div>

            <div className="grid gap-0">
              {months.map((month) => (
                <div key={month.period} className="grid grid-cols-[80px_1fr_120px_88px] items-center gap-3 border-b border-border/50 px-4 py-3 last:border-b-0">
                  <span className="text-sm capitalize text-foreground">{month.label}</span>
                  <div className="flex items-center gap-2">
                    <Input
                      type="number"
                      step="any"
                      value={month.value}
                      disabled={month.disabled}
                      onChange={(event) => handleValueChange(month.period, event.target.value)}
                      placeholder="Digite o valor"
                      className={`h-9 ${month.saved ? "border-green-300 bg-green-50 dark:border-green-800 dark:bg-green-950" : ""}`}
                    />
                    <span className="text-xs text-muted-foreground">{selectedIndicator?.unit || ""}</span>
                  </div>
                  <span className="text-sm text-muted-foreground">
                    {month.target} {selectedIndicator?.unit || ""}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {getMonthStatus(month)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-lg border border-dashed border-border/70 bg-muted/30 px-3 py-2 text-xs text-muted-foreground">
            <div className="flex items-center gap-2">
              <ClipboardPenLine className="h-3.5 w-3.5" />
              <span>
                Periodo permitido para este indicador: de {format(parsePeriodReference(minPeriod), "MMMM yyyy", { locale: ptBR })} ate{" "}
                {format(parsePeriodReference(currentPeriod), "MMMM yyyy", { locale: ptBR })}.
              </span>
            </div>
          </div>

          <Button onClick={handleSave} disabled={saving || !selectedIndicator} className="w-full gap-2">
            <Save className="h-4 w-4" />
            {saving ? "Salvando..." : "Salvar Lancamentos do Ano"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
