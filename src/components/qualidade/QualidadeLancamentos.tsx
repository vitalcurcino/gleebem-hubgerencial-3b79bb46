import { useState, useEffect, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "@/hooks/use-toast";
import { Plus, CheckCircle2, Clock, XCircle, ClipboardList, AlertCircle, Trash2 } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { NCFormDialog } from "./NCFormDialog";
import { ActionPlanDialog } from "./ActionPlanDialog";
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
  tolerance_lower: number | null;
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

function generatePeriodOptions() {
  const options: string[] = [];
  const now = new Date();
  for (let i = 0; i < 12; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    options.push(format(d, "yyyy-MM"));
  }
  return options;
}

function isBelowTarget(value: number, target: number, direction: string): boolean {
  if (direction === "higher_is_better") return value < target;
  return value > target;
}

function isTargetMetOrExceeded(value: number, target: number, direction: string): boolean {
  if (direction === "higher_is_better") return value >= target;
  return value <= target;
}

function isWithinTolerance(value: number, target: number, direction: string, tolerancePct: number | null): boolean {
  if (tolerancePct == null || tolerancePct <= 0) return false;
  const toleranceAbs = target * (tolerancePct / 100);
  if (direction === "higher_is_better") {
    return value >= (target - toleranceAbs);
  }
  return value <= (target + toleranceAbs);
}

export function QualidadeLancamentos() {
  const [indicators, setIndicators] = useState<Indicator[]>([]);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState({ indicator_id: "", period_reference: getCurrentPeriod(), actual_value: "", observation: "" });
  const [isAdmin, setIsAdmin] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);

  // Pending entry data — stored when result is below target so entry is only created after NC/AP completion
  const [pendingEntry, setPendingEntry] = useState<{
    indicator_id: string;
    period_reference: string;
    actual_value: number;
    observation: string | null;
  } | null>(null);

  // NC dialog state
  const [ncDialogOpen, setNcDialogOpen] = useState(false);
  const [ncContext, setNcContext] = useState<{
    indicatorTitle: string;
    indicatorTarget: number;
    indicatorUnit: string;
    actualValue: number;
    indicatorId: string;
    area: string | null;
  } | null>(null);

  // Action Plan dialog state (within tolerance)
  const [apDialogOpen, setApDialogOpen] = useState(false);
  const [apContext, setApContext] = useState<{
    indicatorTitle: string;
    indicatorTarget: number;
    indicatorUnit: string;
    actualValue: number;
    indicatorId: string;
    area: string | null;
  } | null>(null);

  // Success Actions dialog state (target exceeded)
  const [successDialogOpen, setSuccessDialogOpen] = useState(false);
  const [successContext, setSuccessContext] = useState<{
    indicatorTitle: string;
    indicatorTarget: number;
    indicatorUnit: string;
    actualValue: number;
    indicatorId: string;
    area: string | null;
  } | null>(null);

  // Delete entry dialog state
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Entry | null>(null);
  const [deleteReason, setDeleteReason] = useState("");
  const [deleting, setDeleting] = useState(false);

  const periodOptions = generatePeriodOptions();

  const loadData = async () => {
    setLoading(true);

    const { data: { session } } = await supabase.auth.getSession();
    if (session) {
      setUserId(session.user.id);
      const { data: roles } = await supabase.from("user_roles").select("role").eq("user_id", session.user.id);
      setIsAdmin(Boolean(roles?.some(r => r.role === "admin" || r.role === "colaborador")));
    }

    const [indRes, entRes] = await Promise.all([
      supabase.from("quality_indicators").select("id, title, unit, target_value, direction, frequency, owner_id, owner_email, area, updated_at, tolerance_lower").eq("is_active", true).order("title"),
      supabase.from("quality_entries").select("*").order("created_at", { ascending: false }).limit(200),
    ]);

    const inds = (indRes.data || []) as Indicator[];
    setIndicators(inds);

    const indMap = new Map(inds.map(i => [i.id, i]));
    const mapped = ((entRes.data || []) as Entry[]).map(e => {
      const ind = indMap.get(e.indicator_id);
      return {
        ...e,
        indicator_title: ind?.title || "—",
        indicator_unit: ind?.unit || "",
        indicator_target: ind?.target_value ?? 0,
        indicator_direction: ind?.direction || "higher_is_better",
      };
    });
    setEntries(mapped);
    setLoading(false);
  };

  useEffect(() => { loadData(); }, []);

  const myIndicators = useMemo(() => {
    if (!userId) return [];
    return indicators.filter(i => i.owner_id === userId);
  }, [indicators, userId]);

  const uniqueIndicators = useMemo(() => {
    const byTitle = new Map<string, Indicator>();

    for (const indicator of indicators) {
      const key = indicator.title.trim().toLowerCase();
      const existing = byTitle.get(key);

      if (!existing) {
        byTitle.set(key, indicator);
        continue;
      }

      const existingIsMine = existing.owner_id === userId;
      const currentIsMine = indicator.owner_id === userId;

      if (currentIsMine && !existingIsMine) {
        byTitle.set(key, indicator);
        continue;
      }

      const existingUpdatedAt = existing.updated_at ? new Date(existing.updated_at).getTime() : 0;
      const currentUpdatedAt = indicator.updated_at ? new Date(indicator.updated_at).getTime() : 0;

      if (currentUpdatedAt > existingUpdatedAt) {
        byTitle.set(key, indicator);
      }
    }

    return Array.from(byTitle.values());
  }, [indicators, userId]);

  const currentPeriod = getCurrentPeriod();
  const pendingIndicators = useMemo(() => {
    const enteredIds = new Set(
      entries
        .filter(e => e.period_reference === currentPeriod)
        .map(e => e.indicator_id)
    );
    return myIndicators.filter(i => !enteredIds.has(i.id));
  }, [myIndicators, entries, currentPeriod]);

  const handleCreate = async () => {
    if (!form.indicator_id || !form.period_reference || !form.actual_value) {
      toast({ title: "Preencha todos os campos obrigatórios", variant: "destructive" });
      return;
    }

    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return;

    const actualValue = parseFloat(form.actual_value);
    const selectedInd = indicators.find(i => i.id === form.indicator_id);

    const entryData = {
      indicator_id: form.indicator_id,
      period_reference: form.period_reference,
      actual_value: actualValue,
      observation: form.observation.trim() || null,
    };

    // Check if below target — if so, defer entry creation until NC/AP is completed
    if (selectedInd && isBelowTarget(actualValue, selectedInd.target_value, selectedInd.direction)) {
      setPendingEntry(entryData);
      setDialogOpen(false);

      const ctx = {
        indicatorTitle: selectedInd.title,
        indicatorTarget: selectedInd.target_value,
        indicatorUnit: selectedInd.unit,
        actualValue,
        indicatorId: selectedInd.id,
        area: selectedInd.area,
      };

      if (isWithinTolerance(actualValue, selectedInd.target_value, selectedInd.direction, selectedInd.tolerance_lower)) {
        setApContext(ctx);
        setApDialogOpen(true);
      } else {
        setNcContext(ctx);
        setNcDialogOpen(true);
      }
      return;
    }

    // Check if target was exceeded — defer entry until success actions are filled
    if (selectedInd && isTargetMetOrExceeded(actualValue, selectedInd.target_value, selectedInd.direction)) {
      setPendingEntry(entryData);
      setDialogOpen(false);

      setSuccessContext({
        indicatorTitle: selectedInd.title,
        indicatorTarget: selectedInd.target_value,
        indicatorUnit: selectedInd.unit,
        actualValue,
        indicatorId: selectedInd.id,
        area: selectedInd.area,
      });
      setSuccessDialogOpen(true);
      return;
    }

    // Exactly on target — insert entry directly
    const { error } = await supabase.from("quality_entries").insert({
      ...entryData,
      created_by: session.user.id,
    });

    if (error) {
      toast({ title: "Erro ao lançar resultado", description: error.message, variant: "destructive" });
      return;
    }

    toast({ title: "Resultado lançado com sucesso" });
    setForm({ indicator_id: "", period_reference: currentPeriod, actual_value: "", observation: "" });
    setDialogOpen(false);
    loadData();
  };

  // Called when NC or AP dialog completes — creates the entry + reloads
  const handleDeviationSaved = async () => {
    setPendingEntry(null);
    setForm({ indicator_id: "", period_reference: currentPeriod, actual_value: "", observation: "" });
    loadData();
  };

  // Called when NC or AP dialog is dismissed without saving — discard pending entry
  const handleNcDialogChange = (open: boolean) => {
    setNcDialogOpen(open);
    if (!open) {
      setPendingEntry(null);
      toast({ title: "Lançamento cancelado", description: "O resultado não foi registrado pois a NC não foi preenchida.", variant: "destructive" });
    }
  };

  const handleApDialogChange = (open: boolean) => {
    setApDialogOpen(open);
    if (!open) {
      setPendingEntry(null);
      toast({ title: "Lançamento cancelado", description: "O resultado não foi registrado pois o plano de ação não foi preenchido.", variant: "destructive" });
    }
  };

  const handleSuccessDialogChange = (open: boolean) => {
    setSuccessDialogOpen(open);
    if (!open) {
      setPendingEntry(null);
      toast({ title: "Lançamento cancelado", description: "O resultado não foi registrado pois as ações não foram preenchidas.", variant: "destructive" });
    }
  };

  const handleQuickEntry = (indicatorId: string) => {
    setForm({ indicator_id: indicatorId, period_reference: currentPeriod, actual_value: "", observation: "" });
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
    } else {
      toast({ title: `Status atualizado para ${newStatus}` });
      loadData();
    }
  };

  const handleDeleteEntry = async () => {
    if (!deleteTarget || !deleteReason.trim()) {
      toast({ title: "Informe o motivo da exclusão", variant: "destructive" });
      return;
    }
    setDeleting(true);
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) { setDeleting(false); return; }

    // Log the deletion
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
      toast({ title: "Erro ao registrar exclusão", description: auditError.message, variant: "destructive" });
      setDeleting(false);
      return;
    }

    // Delete the entry
    const { error } = await supabase.from("quality_entries").delete().eq("id", deleteTarget.id);
    if (error) {
      toast({ title: "Erro ao excluir lançamento", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Lançamento excluído", description: "A exclusão foi registrada no histórico." });
      loadData();
    }
    setDeleteDialogOpen(false);
    setDeleteTarget(null);
    setDeleteReason("");
    setDeleting(false);
  };

  const isOnTarget = (entry: Entry) => {
    const target = entry.indicator_target ?? 0;
    if (entry.indicator_direction === "higher_is_better") return entry.actual_value >= target;
    return entry.actual_value <= target;
  };

  const periodLabel = format(new Date(currentPeriod + "-01"), "MMMM yyyy", { locale: ptBR });

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h2 className="text-base md:text-lg font-semibold text-foreground">Lançamento de Resultados</h2>
          <p className="text-xs md:text-sm text-muted-foreground">Registre o valor realizado de cada indicador no período.</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <Button size="sm" onClick={() => setDialogOpen(true)} disabled={uniqueIndicators.length === 0} className="w-full sm:w-auto">
            <Plus className="h-4 w-4 mr-1" /> Novo Lançamento
          </Button>
          <DialogContent>
            <DialogHeader><DialogTitle>Lançar Resultado</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <div>
                <Label>Indicador *</Label>
                <Select value={form.indicator_id} onValueChange={v => setForm(f => ({ ...f, indicator_id: v }))}>
                  <SelectTrigger><SelectValue placeholder="Selecione o indicador" /></SelectTrigger>
                  <SelectContent>
                    {uniqueIndicators.map(ind => (
                      <SelectItem key={ind.id} value={ind.id}>
                        {ind.title} ({ind.unit})
                        {ind.owner_id === userId && <span className="ml-1 text-muted-foreground">• meu</span>}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Período *</Label>
                <Select value={form.period_reference} onValueChange={v => setForm(f => ({ ...f, period_reference: v }))}>
                  <SelectTrigger><SelectValue placeholder="Selecione o período" /></SelectTrigger>
                  <SelectContent>
                    {periodOptions.map(p => (
                      <SelectItem key={p} value={p}>
                        {format(new Date(p + "-01"), "MMMM yyyy", { locale: ptBR })}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Valor Realizado *</Label>
                <Input
                  type="number"
                  step="any"
                  value={form.actual_value}
                  onChange={e => setForm(f => ({ ...f, actual_value: e.target.value }))}
                  placeholder="0"
                />
                {form.indicator_id && (() => {
                  const sel = indicators.find(i => i.id === form.indicator_id);
                  return sel ? (
                    <p className="text-xs text-muted-foreground mt-1">
                      Meta: <strong>{sel.target_value} {sel.unit}</strong> • {sel.direction === "higher_is_better" ? "Maior é melhor" : "Menor é melhor"}
                    </p>
                  ) : null;
                })()}
              </div>
              <div>
                <Label>Observação</Label>
                <Textarea
                  value={form.observation}
                  onChange={e => setForm(f => ({ ...f, observation: e.target.value }))}
                  placeholder="Observações sobre este resultado..."
                  maxLength={500}
                />
              </div>
              <Button onClick={handleCreate} className="w-full">Lançar Resultado</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Pending indicators card */}
      {myIndicators.length > 0 && (
        <Card className="border-amber-200 bg-amber-50/50 dark:border-amber-800 dark:bg-amber-900/20">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2 text-amber-800 dark:text-amber-300">
              <AlertCircle className="h-4 w-4" />
              Seus indicadores pendentes — {periodLabel}
            </CardTitle>
            <CardDescription className="text-xs text-amber-700/80 dark:text-amber-400/80">
              {pendingIndicators.length === 0
                ? "Todos os seus indicadores já foram preenchidos neste período. ✓"
                : `Você tem ${pendingIndicators.length} indicador(es) aguardando lançamento.`
              }
            </CardDescription>
          </CardHeader>
          {pendingIndicators.length > 0 && (
            <CardContent className="pt-0">
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {pendingIndicators.map(ind => (
                  <div key={ind.id} className="flex items-center justify-between gap-2 rounded-lg border border-amber-200 bg-white p-3 dark:border-amber-700 dark:bg-amber-950/30">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-foreground truncate">{ind.title}</p>
                      <p className="text-xs text-muted-foreground">Meta: {ind.target_value} {ind.unit}</p>
                    </div>
                    <Button size="sm" variant="outline" className="shrink-0 h-8 text-xs border-amber-300 hover:bg-amber-100" onClick={() => handleQuickEntry(ind.id)}>
                      <ClipboardList className="h-3.5 w-3.5 mr-1" />
                      Lançar
                    </Button>
                  </div>
                ))}
              </div>
            </CardContent>
          )}
        </Card>
      )}

      {/* Empty states */}
      {indicators.length === 0 && !loading && (
        <Card>
          <CardContent className="py-8 text-center text-muted-foreground">
            <ClipboardList className="h-8 w-8 mx-auto mb-2 opacity-40" />
            <p className="font-medium">Nenhum indicador atribuído a você</p>
            <p className="text-xs mt-1">Peça ao seu gestor para vincular indicadores ao seu perfil na aba "Indicadores".</p>
          </CardContent>
        </Card>
      )}

      {/* History table */}
      {!loading && entries.length > 0 && (
        <Card className="border-border bg-card shadow-sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Histórico de Lançamentos</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {/* Mobile card view */}
            <div className="md:hidden divide-y divide-border">
              {entries.map(entry => {
                const onTarget = isOnTarget(entry);
                const sc = statusConfig[entry.status] || statusConfig.pendente;
                const StatusIcon = sc.icon;
                return (
                  <div key={entry.id} className="p-3 space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-medium text-foreground">{entry.indicator_title}</p>
                      <Badge variant="outline" className={`text-[10px] shrink-0 ${sc.className}`}>
                        <StatusIcon className="h-3 w-3 mr-1" />
                        {sc.label}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-3 text-xs">
                      <span className="text-muted-foreground">
                        {format(new Date(entry.period_reference + "-01"), "MMM yyyy", { locale: ptBR })}
                      </span>
                      <span className={`font-semibold ${onTarget ? "text-green-700" : "text-red-600"}`}>
                        {entry.actual_value} {entry.indicator_unit}
                      </span>
                      <span className="text-muted-foreground">Meta: {entry.indicator_target} {entry.indicator_unit}</span>
                    </div>
                    {entry.observation && (
                      <p className="text-[11px] text-muted-foreground line-clamp-2">{entry.observation}</p>
                    )}
                    {isAdmin && (
                      <div className="flex gap-1 pt-1">
                        {entry.status === "pendente" && (
                          <>
                            <Button size="sm" variant="ghost" className="h-7 text-xs text-green-700" onClick={() => handleStatusChange(entry.id, "aprovado")}>
                              Aprovar
                            </Button>
                            <Button size="sm" variant="ghost" className="h-7 text-xs text-red-600" onClick={() => handleStatusChange(entry.id, "rejeitado")}>
                              Rejeitar
                            </Button>
                          </>
                        )}
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-7 w-7 p-0 text-muted-foreground hover:text-destructive ml-auto"
                          onClick={() => { setDeleteTarget(entry); setDeleteReason(""); setDeleteDialogOpen(true); }}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Desktop table view */}
            <div className="hidden md:block">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Indicador</TableHead>
                    <TableHead>Período</TableHead>
                    <TableHead className="text-right">Realizado</TableHead>
                    <TableHead className="text-right">Meta</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Observação</TableHead>
                    {isAdmin && <TableHead className="text-right">Ações</TableHead>}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {entries.map(entry => {
                    const onTarget = isOnTarget(entry);
                    const sc = statusConfig[entry.status] || statusConfig.pendente;
                    const StatusIcon = sc.icon;
                    return (
                      <TableRow key={entry.id}>
                        <TableCell className="font-medium text-sm">{entry.indicator_title}</TableCell>
                        <TableCell className="text-sm">
                          {format(new Date(entry.period_reference + "-01"), "MMM yyyy", { locale: ptBR })}
                        </TableCell>
                        <TableCell className={`text-right text-sm font-semibold ${onTarget ? "text-green-700" : "text-red-600"}`}>
                          {entry.actual_value} {entry.indicator_unit}
                        </TableCell>
                        <TableCell className="text-right text-sm text-muted-foreground">
                          {entry.indicator_target} {entry.indicator_unit}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className={`text-[10px] ${sc.className}`}>
                            <StatusIcon className="h-3 w-3 mr-1" />
                            {sc.label}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground max-w-[200px] truncate">
                          {entry.observation || "—"}
                        </TableCell>
                        {isAdmin && (
                          <TableCell className="text-right">
                            <div className="flex gap-1 justify-end">
                              {entry.status === "pendente" && (
                                <>
                                  <Button size="sm" variant="ghost" className="h-7 text-xs text-green-700" onClick={() => handleStatusChange(entry.id, "aprovado")}>
                                    Aprovar
                                  </Button>
                                  <Button size="sm" variant="ghost" className="h-7 text-xs text-red-600" onClick={() => handleStatusChange(entry.id, "rejeitado")}>
                                    Rejeitar
                                  </Button>
                                </>
                              )}
                              <Button
                                size="sm"
                                variant="ghost"
                                className="h-7 w-7 p-0 text-muted-foreground hover:text-destructive"
                                onClick={() => { setDeleteTarget(entry); setDeleteReason(""); setDeleteDialogOpen(true); }}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                          </TableCell>
                        )}
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      )}

      {loading && <p className="text-muted-foreground text-sm">Carregando...</p>}

      {/* NC Form Dialog - auto-opens when result is outside tolerance */}
      {ncContext && (
        <NCFormDialog
          open={ncDialogOpen}
          onOpenChange={handleNcDialogChange}
          indicatorTitle={ncContext.indicatorTitle}
          indicatorTarget={ncContext.indicatorTarget}
          indicatorUnit={ncContext.indicatorUnit}
          actualValue={ncContext.actualValue}
          pendingEntry={pendingEntry}
          indicatorId={ncContext.indicatorId}
          area={ncContext.area}
          onSaved={handleDeviationSaved}
        />
      )}

      {/* Action Plan Dialog - auto-opens when result is within tolerance */}
      {apContext && (
        <ActionPlanDialog
          open={apDialogOpen}
          onOpenChange={handleApDialogChange}
          indicatorTitle={apContext.indicatorTitle}
          indicatorTarget={apContext.indicatorTarget}
          indicatorUnit={apContext.indicatorUnit}
          actualValue={apContext.actualValue}
          pendingEntry={pendingEntry}
          indicatorId={apContext.indicatorId}
          area={apContext.area}
          onSaved={handleDeviationSaved}
        />
      )}

      {/* Success Actions Dialog - auto-opens when target is exceeded */}
      {successContext && (
        <SuccessActionsDialog
          open={successDialogOpen}
          onOpenChange={handleSuccessDialogChange}
          indicatorTitle={successContext.indicatorTitle}
          indicatorTarget={successContext.indicatorTarget}
          indicatorUnit={successContext.indicatorUnit}
          actualValue={successContext.actualValue}
          pendingEntry={pendingEntry}
          indicatorId={successContext.indicatorId}
          area={successContext.area}
          onSaved={handleDeviationSaved}
        />
      )}

      {/* Delete Entry Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={(open) => { if (!open) { setDeleteDialogOpen(false); setDeleteTarget(null); setDeleteReason(""); } }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive">
              <Trash2 className="h-4 w-4" />
              Excluir Lançamento
            </DialogTitle>
            <DialogDescription>
              {deleteTarget && (
                <>
                  Excluir o lançamento de <strong>{deleteTarget.indicator_title}</strong> — período{" "}
                  <strong>{deleteTarget.period_reference}</strong> (valor: {deleteTarget.actual_value} {deleteTarget.indicator_unit})?
                  Esta ação será registrada no histórico de auditoria.
                </>
              )}
            </DialogDescription>
          </DialogHeader>
          <div>
            <Label className="text-sm font-semibold">Motivo da exclusão *</Label>
            <Textarea
              value={deleteReason}
              onChange={e => setDeleteReason(e.target.value)}
              placeholder="Ex: Valor lançado incorretamente, duplicidade, etc."
              rows={3}
              maxLength={500}
              className="mt-1.5"
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setDeleteDialogOpen(false); setDeleteTarget(null); setDeleteReason(""); }}>
              Cancelar
            </Button>
            <Button variant="destructive" onClick={handleDeleteEntry} disabled={deleting || !deleteReason.trim()}>
              {deleting ? "Excluindo..." : "Excluir Lançamento"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
