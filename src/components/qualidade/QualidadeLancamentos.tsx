import { useEffect, useMemo, useState } from "react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { AlertCircle, CalendarIcon, CheckCircle2, ClipboardList, Clock, Plus, Trash2, XCircle } from "lucide-react";

import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { ActionPlanDialog } from "./ActionPlanDialog";
import { NCFormDialog } from "./NCFormDialog";
import { RetroactiveEntriesEditor } from "./RetroactiveEntriesEditor";
import { SuccessActionsDialog } from "./SuccessActionsDialog";

type Indicator = {
  id: string;
  title: string;
  unit: string;
  target_value: number;
  direction: string;
  frequency: string;
  owner_id: string | null;
  owner_email: string | null;
  area: string | null;
  updated_at?: string;
  created_at?: string;
  tolerance_lower: number | null;
  started_at: string | null;
};

type IndicatorTarget = {
  indicator_id: string;
  period_reference: string;
  target_value: number;
};

type Entry = {
  id: string;
  indicator_id: string;
  period_reference: string;
  actual_value: number;
  observation: string | null;
  status: string;
  created_at: string;
  indicator_title?: string;
  indicator_unit?: string;
  indicator_target?: number;
  indicator_direction?: string;
};

const statusConfig: Record<string, { label: string; icon: typeof Clock; className: string }> = {
  pendente: { label: "Pendente", icon: Clock, className: "bg-yellow-100 text-yellow-800 border-yellow-200" },
  aprovado: { label: "Aprovado", icon: CheckCircle2, className: "bg-green-100 text-green-800 border-green-200" },
  rejeitado: { label: "Rejeitado", icon: XCircle, className: "bg-red-100 text-red-800 border-red-200" },
};

function getCurrentPeriod() {
  return format(new Date(), "yyyy-MM");
}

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

  if (earliestTargetPeriod && startPeriod) {
    return [earliestTargetPeriod, startPeriod].sort()[0];
  }

  if (earliestTargetPeriod) {
    return earliestTargetPeriod;
  }

  if (startPeriod) {
    return startPeriod;
  }

  if (indicator?.created_at) {
    const normalizedDate = indicator.created_at.slice(0, 10);
    const [year, month] = normalizedDate.split("-").map(Number);
    if (year && month) {
      return format(new Date(year, month - 1, 1), "yyyy-MM");
    }
  }

  return "2020-01";
}

function clampPeriodToIndicatorRange(period: string, indicator?: Indicator | null) {
  const maxPeriod = getCurrentPeriod();
  const minPeriod = getIndicatorMinPeriod(indicator);

  if (!period) return maxPeriod;
  if (period < minPeriod) return minPeriod;
  if (period > maxPeriod) return maxPeriod;
  return period;
}

function isBelowTarget(value: number, target: number, direction: string) {
  return direction === "higher_is_better" ? value < target : value > target;
}

function isTargetMetOrExceeded(value: number, target: number, direction: string) {
  return direction === "higher_is_better" ? value >= target : value <= target;
}

function isWithinTolerance(value: number, target: number, direction: string, tolerancePct: number | null) {
  if (tolerancePct == null || tolerancePct <= 0) return false;
  const toleranceAbs = target * (tolerancePct / 100);
  return direction === "higher_is_better" ? value >= target - toleranceAbs : value <= target + toleranceAbs;
}

export function QualidadeLancamentos() {
  const [indicators, setIndicators] = useState<Indicator[]>([]);
  const [indicatorTargets, setIndicatorTargets] = useState<IndicatorTarget[]>([]);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState({ indicator_id: "", period_reference: getCurrentPeriod(), actual_value: "", observation: "" });
  const [isAdmin, setIsAdmin] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [pendingEntry, setPendingEntry] = useState<{ indicator_id: string; period_reference: string; actual_value: number; observation: string | null } | null>(null);
  const [ncDialogOpen, setNcDialogOpen] = useState(false);
  const [apDialogOpen, setApDialogOpen] = useState(false);
  const [successDialogOpen, setSuccessDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Entry | null>(null);
  const [deleteReason, setDeleteReason] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [ncContext, setNcContext] = useState<{ indicatorTitle: string; indicatorTarget: number; indicatorUnit: string; actualValue: number; indicatorId: string; area: string | null } | null>(null);
  const [apContext, setApContext] = useState<{ indicatorTitle: string; indicatorTarget: number; indicatorUnit: string; actualValue: number; indicatorId: string; area: string | null } | null>(null);
  const [successContext, setSuccessContext] = useState<{ indicatorTitle: string; indicatorTarget: number; indicatorUnit: string; actualValue: number; indicatorId: string; area: string | null } | null>(null);

  const resolveTargetValue = (indicatorId: string, periodReference: string, fallback: number) => {
    const periodTarget = indicatorTargets.find((target) => target.indicator_id === indicatorId && target.period_reference === periodReference);
    return periodTarget?.target_value ?? fallback;
  };

  const hasMonthlyTarget = (indicatorId: string, periodReference: string) => {
    return indicatorTargets.some((target) => target.indicator_id === indicatorId && target.period_reference === periodReference);
  };

  const loadData = async () => {
    setLoading(true);

    const { data: { session } } = await supabase.auth.getSession();
    if (session) {
      setUserId(session.user.id);
      const { data: roles } = await supabase.from("user_roles").select("role").eq("user_id", session.user.id);
      setIsAdmin(Boolean(roles?.some((role) => role.role === "admin" || role.role === "colaborador")));
    }

    const [indicatorResponse, entryResponse, targetResponse] = await Promise.all([
      supabase.from("quality_indicators").select("id, title, unit, target_value, direction, frequency, owner_id, owner_email, area, updated_at, created_at, tolerance_lower, started_at").eq("is_active", true).order("title"),
      supabase.from("quality_entries").select("*").order("created_at", { ascending: false }).limit(200),
      supabase.from("quality_indicator_targets").select("indicator_id, period_reference, target_value"),
    ]);

    const loadedIndicators = (indicatorResponse.data || []) as Indicator[];
    const loadedTargets = (targetResponse.data || []) as unknown as IndicatorTarget[];
    setIndicators(loadedIndicators);
    setIndicatorTargets(loadedTargets);

    const indicatorMap = new Map(loadedIndicators.map((indicator) => [indicator.id, indicator]));
    const mappedEntries = ((entryResponse.data || []) as Entry[]).map((entry) => {
      const indicator = indicatorMap.get(entry.indicator_id);
      return {
        ...entry,
        indicator_title: indicator?.title || "—",
        indicator_unit: indicator?.unit || "",
        indicator_target: indicator ? resolveTargetValue(entry.indicator_id, entry.period_reference, indicator.target_value) : 0,
        indicator_direction: indicator?.direction || "higher_is_better",
      };
    });

    setEntries(mappedEntries);
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  const myIndicators = useMemo(() => {
    if (!userId) return [];
    return indicators.filter((indicator) => indicator.owner_id === userId);
  }, [indicators, userId]);

  const uniqueIndicators = useMemo(() => {
    const indicatorsByTitle = new Map<string, Indicator>();

    for (const indicator of indicators) {
      const key = indicator.title.trim().toLowerCase();
      const existing = indicatorsByTitle.get(key);

      if (!existing) {
        indicatorsByTitle.set(key, indicator);
        continue;
      }

      const existingIsMine = existing.owner_id === userId;
      const currentIsMine = indicator.owner_id === userId;
      if (currentIsMine && !existingIsMine) {
        indicatorsByTitle.set(key, indicator);
        continue;
      }

      const existingUpdatedAt = existing.updated_at ? new Date(existing.updated_at).getTime() : 0;
      const currentUpdatedAt = indicator.updated_at ? new Date(indicator.updated_at).getTime() : 0;
      if (currentUpdatedAt > existingUpdatedAt) {
        indicatorsByTitle.set(key, indicator);
      }
    }

    return Array.from(indicatorsByTitle.values());
  }, [indicators, userId]);

  const currentPeriod = getCurrentPeriod();
  const pendingIndicators = useMemo(() => {
    const enteredIds = new Set(entries.filter((entry) => entry.period_reference === currentPeriod).map((entry) => entry.indicator_id));
    return myIndicators.filter((indicator) => !enteredIds.has(indicator.id));
  }, [currentPeriod, entries, myIndicators]);

  const selectedTarget = useMemo(() => {
    if (!form.indicator_id) return null;
    const indicator = indicators.find((item) => item.id === form.indicator_id);
    if (!indicator) return null;
    return {
      ...indicator,
      target_value: resolveTargetValue(indicator.id, form.period_reference, indicator.target_value),
    };
  }, [form.indicator_id, form.period_reference, indicatorTargets, indicators]);

  const selectedIndicatorDefinition = useMemo(() => {
    if (!form.indicator_id) return null;
    return indicators.find((item) => item.id === form.indicator_id) ?? null;
  }, [form.indicator_id, indicators]);

  const periodMin = useMemo(() => getIndicatorMinPeriod(selectedIndicatorDefinition, indicatorTargets), [indicatorTargets, selectedIndicatorDefinition]);

  useEffect(() => {
    if (!selectedIndicatorDefinition) return;
    const clampedPeriod = clampPeriodToIndicatorRange(form.period_reference, selectedIndicatorDefinition);
    if (clampedPeriod !== form.period_reference) {
      setForm((state) => ({ ...state, period_reference: clampedPeriod }));
    }
  }, [form.period_reference, selectedIndicatorDefinition]);

  const handleCreate = async () => {
    if (!form.indicator_id || !form.period_reference || !form.actual_value) {
      toast({ title: "Preencha todos os campos obrigatorios", variant: "destructive" });
      return;
    }

    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return;

    const actualValue = parseFloat(form.actual_value);
    const selectedIndicator = selectedTarget;
    const entryData = {
      indicator_id: form.indicator_id,
      period_reference: form.period_reference,
      actual_value: actualValue,
      observation: form.observation.trim() || null,
    };

    if (selectedIndicator && isBelowTarget(actualValue, selectedIndicator.target_value, selectedIndicator.direction)) {
      setPendingEntry(entryData);
      setDialogOpen(false);

      const context = {
        indicatorTitle: selectedIndicator.title,
        indicatorTarget: selectedIndicator.target_value,
        indicatorUnit: selectedIndicator.unit,
        actualValue,
        indicatorId: selectedIndicator.id,
        area: selectedIndicator.area,
      };

      if (isWithinTolerance(actualValue, selectedIndicator.target_value, selectedIndicator.direction, selectedIndicator.tolerance_lower)) {
        setApContext(context);
        setApDialogOpen(true);
      } else {
        setNcContext(context);
        setNcDialogOpen(true);
      }
      return;
    }

    if (selectedIndicator && isTargetMetOrExceeded(actualValue, selectedIndicator.target_value, selectedIndicator.direction)) {
      setPendingEntry(entryData);
      setDialogOpen(false);
      setSuccessContext({
        indicatorTitle: selectedIndicator.title,
        indicatorTarget: selectedIndicator.target_value,
        indicatorUnit: selectedIndicator.unit,
        actualValue,
        indicatorId: selectedIndicator.id,
        area: selectedIndicator.area,
      });
      setSuccessDialogOpen(true);
      return;
    }

    const { error } = await supabase.from("quality_entries").insert({ ...entryData, created_by: session.user.id });
    if (error) {
      toast({ title: "Erro ao lancar resultado", description: error.message, variant: "destructive" });
      return;
    }

    toast({ title: "Resultado lancado com sucesso" });
    setForm({ indicator_id: "", period_reference: currentPeriod, actual_value: "", observation: "" });
    setDialogOpen(false);
    loadData();
  };

  const handleDeviationSaved = async () => {
    setPendingEntry(null);
    setForm({ indicator_id: "", period_reference: currentPeriod, actual_value: "", observation: "" });
    loadData();
  };

  const handleNcDialogChange = (open: boolean) => {
    setNcDialogOpen(open);
    if (!open) {
      setPendingEntry(null);
      toast({ title: "Lancamento cancelado", description: "O resultado nao foi registrado pois a NC nao foi preenchida.", variant: "destructive" });
    }
  };

  const handleApDialogChange = (open: boolean) => {
    setApDialogOpen(open);
    if (!open) {
      setPendingEntry(null);
      toast({ title: "Lancamento cancelado", description: "O resultado nao foi registrado pois o plano de acao nao foi preenchido.", variant: "destructive" });
    }
  };

  const handleSuccessDialogChange = (open: boolean) => {
    setSuccessDialogOpen(open);
    if (!open) {
      setPendingEntry(null);
      toast({ title: "Lancamento cancelado", description: "O resultado nao foi registrado pois as acoes nao foram preenchidas.", variant: "destructive" });
    }
  };

  const handleQuickEntry = (indicatorId: string) => {
    const selectedIndicator = indicators.find((item) => item.id === indicatorId);
    setForm({
      indicator_id: indicatorId,
      period_reference: clampPeriodToIndicatorRange(currentPeriod, selectedIndicator),
      actual_value: "",
      observation: "",
    });
    setDialogOpen(true);
  };

  const handleStatusChange = async (entryId: string, newStatus: string) => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return;

    const updateData: Record<string, unknown> = { status: newStatus };
    if (newStatus === "aprovado") {
      updateData.approved_by = session.user.id;
      updateData.approved_at = new Date().toISOString();
    }

    const { error } = await supabase.from("quality_entries").update(updateData).eq("id", entryId);
    if (error) {
      toast({ title: "Erro ao atualizar status", variant: "destructive" });
      return;
    }

    toast({ title: `Status atualizado para ${newStatus}` });
    loadData();
  };

  const handleDeleteEntry = async () => {
    if (!deleteTarget || !deleteReason.trim()) {
      toast({ title: "Informe o motivo da exclusao", variant: "destructive" });
      return;
    }

    setDeleting(true);
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      setDeleting(false);
      return;
    }

    const { error: auditError } = await supabase.from("quality_entry_deletions").insert({
      entry_id: deleteTarget.id,
      indicator_id: deleteTarget.indicator_id,
      indicator_title: deleteTarget.indicator_title || "—",
      period_reference: deleteTarget.period_reference,
      actual_value: deleteTarget.actual_value,
      observation: deleteTarget.observation,
      original_status: deleteTarget.status,
      deleted_by: session.user.id,
      deleted_by_email: session.user.email,
      reason: deleteReason.trim(),
    });

    if (auditError) {
      toast({ title: "Erro ao registrar exclusao", description: auditError.message, variant: "destructive" });
      setDeleting(false);
      return;
    }

    const { error } = await supabase.from("quality_entries").delete().eq("id", deleteTarget.id);
    if (error) {
      toast({ title: "Erro ao excluir lancamento", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Lancamento excluido", description: "A exclusao foi registrada no historico." });
      loadData();
    }

    setDeleteDialogOpen(false);
    setDeleteTarget(null);
    setDeleteReason("");
    setDeleting(false);
  };

  const isOnTarget = (entry: Entry) => {
    const target = entry.indicator_target ?? 0;
    return entry.indicator_direction === "higher_is_better" ? entry.actual_value >= target : entry.actual_value <= target;
  };

  const periodLabel = format(parsePeriodReference(currentPeriod), "MMMM yyyy", { locale: ptBR });

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-foreground md:text-lg">Lancamento de Resultados</h2>
          <p className="text-xs text-muted-foreground md:text-sm">Registre o valor realizado de cada indicador no periodo.</p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <RetroactiveEntriesEditor indicators={uniqueIndicators} indicatorTargets={indicatorTargets} onSaved={loadData} />
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <Button size="sm" onClick={() => setDialogOpen(true)} disabled={uniqueIndicators.length === 0} className="w-full sm:w-auto">
            <Plus className="mr-1 h-4 w-4" />
            Novo Lancamento
          </Button>
          <DialogContent>
            <DialogHeader><DialogTitle>Lancar Resultado</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <div>
                <Label>Indicador *</Label>
                <Select
                  value={form.indicator_id}
                  onValueChange={(value) => {
                    const indicator = indicators.find((item) => item.id === value);
                    setForm((state) => ({
                      ...state,
                      indicator_id: value,
                      period_reference: clampPeriodToIndicatorRange(state.period_reference || currentPeriod, indicator),
                    }));
                  }}
                >
                  <SelectTrigger><SelectValue placeholder="Selecione o indicador" /></SelectTrigger>
                  <SelectContent>
                    {uniqueIndicators.map((indicator) => (
                      <SelectItem key={indicator.id} value={indicator.id}>
                        {indicator.title} ({indicator.unit})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Periodo *</Label>
                <div className="relative">
                  <CalendarIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    type="month"
                    value={form.period_reference}
                    min={periodMin}
                    max={currentPeriod}
                    className="h-11 rounded-xl border-border/70 bg-muted/30 pl-10 text-sm shadow-sm transition-colors focus-visible:bg-background"
                    onChange={(event) =>
                      setForm((state) => ({
                        ...state,
                        period_reference: clampPeriodToIndicatorRange(event.target.value, selectedIndicatorDefinition),
                      }))
                    }
                  />
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                    Intervalo permitido: de {format(parsePeriodReference(periodMin), "MMMM yyyy", { locale: ptBR })} ate {format(parsePeriodReference(currentPeriod), "MMMM yyyy", { locale: ptBR })}
                </p>
              </div>
              <div>
                <Label>Valor Realizado *</Label>
                <Input type="number" step="any" value={form.actual_value} onChange={(event) => setForm((state) => ({ ...state, actual_value: event.target.value }))} placeholder="0" />
                {selectedTarget ? (
                  <p className="mt-1 text-xs text-muted-foreground">
                    Meta: <strong>{selectedTarget.target_value} {selectedTarget.unit}</strong> ({hasMonthlyTarget(selectedTarget.id, form.period_reference) ? "meta mensal" : "meta padrao"}) • {selectedTarget.direction === "higher_is_better" ? "Maior e melhor" : "Menor e melhor"}
                  </p>
                ) : null}
              </div>
              <div>
                <Label>Observacao</Label>
                <Textarea value={form.observation} onChange={(event) => setForm((state) => ({ ...state, observation: event.target.value }))} placeholder="Observacoes sobre este resultado..." maxLength={500} />
              </div>
              <Button onClick={handleCreate} className="w-full">Lancar Resultado</Button>
            </div>
          </DialogContent>
          </Dialog>
        </div>
      </div>

      {myIndicators.length > 0 ? (
        <Card className="border-amber-200 bg-amber-50/50 dark:border-amber-800 dark:bg-amber-900/20">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm text-amber-800 dark:text-amber-300">
              <AlertCircle className="h-4 w-4" />
              Seus indicadores pendentes - {periodLabel}
            </CardTitle>
            <CardDescription className="text-xs text-amber-700/80 dark:text-amber-400/80">
              {pendingIndicators.length === 0 ? "Todos os seus indicadores ja foram preenchidos neste periodo." : `Voce tem ${pendingIndicators.length} indicador(es) aguardando lancamento.`}
            </CardDescription>
          </CardHeader>
          {pendingIndicators.length > 0 ? (
            <CardContent className="pt-0">
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {pendingIndicators.map((indicator) => (
                  <div key={indicator.id} className="flex items-center justify-between gap-2 rounded-lg border border-amber-200 bg-white p-3 dark:border-amber-700 dark:bg-amber-950/30">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-foreground">{indicator.title}</p>
                      <p className="text-xs text-muted-foreground">Meta: {resolveTargetValue(indicator.id, currentPeriod, indicator.target_value)} {indicator.unit}</p>
                    </div>
                    <Button size="sm" variant="outline" className="h-8 shrink-0 border-amber-300 text-xs hover:bg-amber-100" onClick={() => handleQuickEntry(indicator.id)}>
                      <ClipboardList className="mr-1 h-3.5 w-3.5" />
                      Lancar
                    </Button>
                  </div>
                ))}
              </div>
            </CardContent>
          ) : null}
        </Card>
      ) : null}

      {indicators.length === 0 && !loading ? (
        <Card>
          <CardContent className="py-8 text-center text-muted-foreground">
            <ClipboardList className="mx-auto mb-2 h-8 w-8 opacity-40" />
            <p className="font-medium">Nenhum indicador atribuido a voce</p>
            <p className="mt-1 text-xs">Peca ao seu gestor para vincular indicadores ao seu perfil na aba Indicadores.</p>
          </CardContent>
        </Card>
      ) : null}

      {!loading && entries.length > 0 ? (
        <Card className="border-border bg-card shadow-sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Historico de Lancamentos</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="md:hidden divide-y divide-border">
              {entries.map((entry) => {
                const onTarget = isOnTarget(entry);
                const status = statusConfig[entry.status] || statusConfig.pendente;
                const StatusIcon = status.icon;
                return (
                  <div key={entry.id} className="space-y-1.5 p-3">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-medium text-foreground">{entry.indicator_title}</p>
                      <Badge variant="outline" className={`shrink-0 text-[10px] ${status.className}`}>
                        <StatusIcon className="mr-1 h-3 w-3" />
                        {status.label}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-3 text-xs">
                      <span className="text-muted-foreground">{format(parsePeriodReference(entry.period_reference), "MMM yyyy", { locale: ptBR })}</span>
                      <span className={`font-semibold ${onTarget ? "text-green-700" : "text-red-600"}`}>{entry.actual_value} {entry.indicator_unit}</span>
                      <span className="text-muted-foreground">Meta: {entry.indicator_target} {entry.indicator_unit} {hasMonthlyTarget(entry.indicator_id, entry.period_reference) ? "(mensal)" : "(padrao)"}</span>
                    </div>
                    {entry.observation ? <p className="line-clamp-2 text-[11px] text-muted-foreground">{entry.observation}</p> : null}
                  </div>
                );
              })}
            </div>

            <div className="hidden md:block">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Indicador</TableHead>
                    <TableHead>Periodo</TableHead>
                    <TableHead className="text-right">Realizado</TableHead>
                    <TableHead className="text-right">Meta</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Observacao</TableHead>
                    {isAdmin ? <TableHead className="text-right">Acoes</TableHead> : null}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {entries.map((entry) => {
                    const onTarget = isOnTarget(entry);
                    const status = statusConfig[entry.status] || statusConfig.pendente;
                    const StatusIcon = status.icon;
                    return (
                      <TableRow key={entry.id}>
                        <TableCell className="text-sm font-medium">{entry.indicator_title}</TableCell>
                        <TableCell className="text-sm">{format(parsePeriodReference(entry.period_reference), "MMM yyyy", { locale: ptBR })}</TableCell>
                        <TableCell className={`text-right text-sm font-semibold ${onTarget ? "text-green-700" : "text-red-600"}`}>{entry.actual_value} {entry.indicator_unit}</TableCell>
                        <TableCell className="text-right text-sm text-muted-foreground">{entry.indicator_target} {entry.indicator_unit} {hasMonthlyTarget(entry.indicator_id, entry.period_reference) ? "(mensal)" : "(padrao)"}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className={`text-[10px] ${status.className}`}>
                            <StatusIcon className="mr-1 h-3 w-3" />
                            {status.label}
                          </Badge>
                        </TableCell>
                        <TableCell className="max-w-[200px] truncate text-xs text-muted-foreground">{entry.observation || "—"}</TableCell>
                        {isAdmin ? (
                          <TableCell className="text-right">
                            <div className="flex justify-end gap-1">
                              {entry.status === "pendente" ? (
                                <>
                                  <Button size="sm" variant="ghost" className="h-7 text-xs text-green-700" onClick={() => handleStatusChange(entry.id, "aprovado")}>Aprovar</Button>
                                  <Button size="sm" variant="ghost" className="h-7 text-xs text-red-600" onClick={() => handleStatusChange(entry.id, "rejeitado")}>Rejeitar</Button>
                                </>
                              ) : null}
                              <Button size="sm" variant="ghost" className="h-7 w-7 p-0 text-muted-foreground hover:text-destructive" onClick={() => { setDeleteTarget(entry); setDeleteReason(""); setDeleteDialogOpen(true); }}>
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                          </TableCell>
                        ) : null}
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      ) : null}

      {loading ? <p className="text-sm text-muted-foreground">Carregando...</p> : null}

      {ncContext ? (
        <NCFormDialog open={ncDialogOpen} onOpenChange={handleNcDialogChange} indicatorTitle={ncContext.indicatorTitle} indicatorTarget={ncContext.indicatorTarget} indicatorUnit={ncContext.indicatorUnit} actualValue={ncContext.actualValue} pendingEntry={pendingEntry} indicatorId={ncContext.indicatorId} area={ncContext.area} onSaved={handleDeviationSaved} />
      ) : null}

      {apContext ? (
        <ActionPlanDialog open={apDialogOpen} onOpenChange={handleApDialogChange} indicatorTitle={apContext.indicatorTitle} indicatorTarget={apContext.indicatorTarget} indicatorUnit={apContext.indicatorUnit} actualValue={apContext.actualValue} pendingEntry={pendingEntry} indicatorId={apContext.indicatorId} area={apContext.area} onSaved={handleDeviationSaved} />
      ) : null}

      {successContext ? (
        <SuccessActionsDialog open={successDialogOpen} onOpenChange={handleSuccessDialogChange} indicatorTitle={successContext.indicatorTitle} indicatorTarget={successContext.indicatorTarget} indicatorUnit={successContext.indicatorUnit} actualValue={successContext.actualValue} pendingEntry={pendingEntry} indicatorId={successContext.indicatorId} area={successContext.area} onSaved={handleDeviationSaved} />
      ) : null}

      <Dialog open={deleteDialogOpen} onOpenChange={(open) => { if (!open) { setDeleteDialogOpen(false); setDeleteTarget(null); setDeleteReason(""); } }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive">
              <Trash2 className="h-4 w-4" />
              Excluir Lancamento
            </DialogTitle>
            <DialogDescription>
              {deleteTarget ? (
                <>
                  Excluir o lancamento de <strong>{deleteTarget.indicator_title}</strong> - periodo <strong>{deleteTarget.period_reference}</strong> (valor: {deleteTarget.actual_value} {deleteTarget.indicator_unit})?
                  Esta acao sera registrada no historico de auditoria.
                </>
              ) : null}
            </DialogDescription>
          </DialogHeader>
          <div>
            <Label className="text-sm font-semibold">Motivo da exclusao *</Label>
            <Textarea value={deleteReason} onChange={(event) => setDeleteReason(event.target.value)} placeholder="Ex: Valor lancado incorretamente, duplicidade, etc." rows={3} maxLength={500} className="mt-1.5" />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setDeleteDialogOpen(false); setDeleteTarget(null); setDeleteReason(""); }}>Cancelar</Button>
            <Button variant="destructive" onClick={handleDeleteEntry} disabled={deleting || !deleteReason.trim()}>
              {deleting ? "Excluindo..." : "Excluir Lancamento"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
