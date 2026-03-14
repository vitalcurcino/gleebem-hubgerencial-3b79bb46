import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "@/hooks/use-toast";
import { Plus, CheckCircle2, Clock, XCircle, ArrowUpDown } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

type Indicator = { id: string; title: string; unit: string; target_value: number; direction: string };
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

function generatePeriodOptions() {
  const options: string[] = [];
  const now = new Date();
  for (let i = 0; i < 12; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    options.push(format(d, "yyyy-MM"));
  }
  return options;
}

export function QualidadeLancamentos() {
  const [indicators, setIndicators] = useState<Indicator[]>([]);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState({ indicator_id: "", period_reference: "", actual_value: "", observation: "" });
  const [isAdmin, setIsAdmin] = useState(false);

  const periodOptions = generatePeriodOptions();

  const loadData = async () => {
    setLoading(true);

    const { data: { session } } = await supabase.auth.getSession();
    if (session) {
      const { data: roles } = await supabase.from("user_roles").select("role").eq("user_id", session.user.id);
      setIsAdmin(Boolean(roles?.some(r => r.role === "admin")));
    }

    const [indRes, entRes] = await Promise.all([
      supabase.from("quality_indicators").select("id, title, unit, target_value, direction").eq("is_active", true).order("title"),
      supabase.from("quality_entries").select("*").order("created_at", { ascending: false }).limit(100),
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

  const handleCreate = async () => {
    if (!form.indicator_id || !form.period_reference || !form.actual_value) {
      toast({ title: "Preencha todos os campos obrigatórios", variant: "destructive" });
      return;
    }

    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return;

    const { error } = await supabase.from("quality_entries").insert({
      indicator_id: form.indicator_id,
      period_reference: form.period_reference,
      actual_value: parseFloat(form.actual_value),
      observation: form.observation.trim() || null,
      created_by: session.user.id,
    });

    if (error) {
      toast({ title: "Erro ao lançar resultado", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Resultado lançado com sucesso" });
      setForm({ indicator_id: "", period_reference: "", actual_value: "", observation: "" });
      setDialogOpen(false);
      loadData();
    }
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

  const isOnTarget = (entry: Entry) => {
    const target = entry.indicator_target ?? 0;
    if (entry.indicator_direction === "higher_is_better") return entry.actual_value >= target;
    return entry.actual_value <= target;
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-foreground">Lançamento de Resultados</h2>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button size="sm" disabled={indicators.length === 0}>
              <Plus className="h-4 w-4 mr-1" /> Novo Lançamento
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Lançar Resultado</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <div>
                <Label>Indicador *</Label>
                <Select value={form.indicator_id} onValueChange={v => setForm(f => ({ ...f, indicator_id: v }))}>
                  <SelectTrigger><SelectValue placeholder="Selecione o indicador" /></SelectTrigger>
                  <SelectContent>
                    {indicators.map(ind => (
                      <SelectItem key={ind.id} value={ind.id}>{ind.title} ({ind.unit})</SelectItem>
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

      {indicators.length === 0 && !loading && (
        <Card>
          <CardContent className="py-8 text-center text-muted-foreground">
            Cadastre indicadores na aba "Indicadores" antes de lançar resultados.
          </CardContent>
        </Card>
      )}

      {loading ? (
        <p className="text-muted-foreground text-sm">Carregando...</p>
      ) : entries.length === 0 ? (
        <Card>
          <CardContent className="py-8 text-center text-muted-foreground">
            Nenhum lançamento registrado ainda.
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-0">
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
                          {entry.status === "pendente" && (
                            <div className="flex gap-1 justify-end">
                              <Button size="sm" variant="ghost" className="h-7 text-xs text-green-700" onClick={() => handleStatusChange(entry.id, "aprovado")}>
                                Aprovar
                              </Button>
                              <Button size="sm" variant="ghost" className="h-7 text-xs text-red-600" onClick={() => handleStatusChange(entry.id, "rejeitado")}>
                                Rejeitar
                              </Button>
                            </div>
                          )}
                        </TableCell>
                      )}
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
