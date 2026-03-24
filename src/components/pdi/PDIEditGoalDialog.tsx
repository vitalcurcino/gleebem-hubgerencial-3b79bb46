import { useState, useEffect } from "react";
import { supabase } from "../../integrations/supabase/client";
import { useToast } from "../../hooks/use-toast";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "../ui/dialog";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { Textarea } from "../ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select";
import { Loader2, Trash2 } from "lucide-react";
import { BonusTiersEditor, BonusTier } from "./BonusTiersEditor";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "../ui/alert-dialog";
import { TimeInput } from "./TimeInput";

interface Goal {
  id: string;
  employee_email: string;
  title: string;
  description: string | null;
  category: string | null;
  goal_type?: string;
  period_type: string;
  period_reference: string;
  value_type?: string;
  direction?: string;
  target_value: number;
  current_value: number;
  weight: number;
  status: string;
  manager_notes: string | null;
  bonus_value?: number;
  bonus_type?: string;
  goal_order?: number;
  counts_for_flag?: boolean;
  only_counts_after_100?: boolean;
  custom_bonus_tiers?: any[] | null;
  blocked_by_goal_id?: string | null;
}

interface PDIEditGoalDialogProps {
  goal: Goal | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

export function PDIEditGoalDialog({ goal, open, onOpenChange, onSuccess }: PDIEditGoalDialogProps) {
  const { toast } = useToast();
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [showDeleteAlert, setShowDeleteAlert] = useState(false);
  const [form, setForm] = useState({
    title: "",
    description: "",
    category: "",
    goal_type: "individual",
    value_type: "number",
    direction: "higher_is_better",
    target_value: 100,
    current_value: 0,
    weight: 100,
    status: "em_andamento",
    bonus_value: 0,
    bonus_type: "tabela" as "tabela" | "cheio",
    goal_order: 1,
    counts_for_flag: false,
    only_counts_after_100: false,
    custom_bonus_tiers: null as BonusTier[] | null,
    blocked_by_goal_id: null as string | null,
    manager_notes: "",
  });
  const [siblingGoals, setSiblingGoals] = useState<{ id: string; title: string }[]>([]);

  useEffect(() => {
    if (goal) {
      setForm({
        title: goal.title,
        description: goal.description || "",
        category: goal.category || "",
        goal_type: goal.goal_type || "individual",
        value_type: goal.value_type || "number",
        direction: goal.direction || "higher_is_better",
        target_value: goal.target_value,
        current_value: goal.current_value,
        weight: goal.weight,
        status: goal.status,
        bonus_value: goal.bonus_value || 0,
        bonus_type: (goal.bonus_type as "tabela" | "cheio") || "tabela",
        goal_order: goal.goal_order || 1,
        counts_for_flag: goal.counts_for_flag || false,
        only_counts_after_100: goal.only_counts_after_100 || false,
        custom_bonus_tiers: goal.custom_bonus_tiers || null,
        blocked_by_goal_id: goal.blocked_by_goal_id || null,
        manager_notes: goal.manager_notes || "",
      });

      // Fetch sibling goals (same employee, same period) for the blocker selector
      supabase
        .from("pdi_goals")
        .select("id, title")
        .eq("employee_email", goal.employee_email)
        .eq("period_reference", goal.period_reference)
        .neq("id", goal.id)
        .then(({ data }) => setSiblingGoals(data || []));
    }
  }, [goal]);

  // Metas que devem ser sincronizadas entre todos os colaboradores
  const SYNC_TITLES = ["Meta Trimestral", "Meta Desafio"];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!goal) return;

    const isSyncGoal = SYNC_TITLES.includes(goal.title);

    // Dados que serÃƒÂ£o atualizados (incluindo current_value para metas sincronizadas)
    const updateData = {
      title: form.title,
      description: form.description || null,
      category: form.category || null,
      goal_type: form.goal_type,
      value_type: form.value_type,
      direction: form.direction,
      target_value: form.target_value,
      current_value: form.current_value,
      weight: form.goal_type === "weighted" ? form.weight : 100,
      status: form.status,
      bonus_value: form.bonus_value,
      bonus_type: form.bonus_type,
      goal_order: form.goal_order,
      counts_for_flag: form.counts_for_flag,
      only_counts_after_100: form.only_counts_after_100,
      custom_bonus_tiers: form.custom_bonus_tiers as any,
      blocked_by_goal_id: form.blocked_by_goal_id || null,
      manager_notes: form.manager_notes || null,
    };

    setSaving(true);
    try {
      if (isSyncGoal) {
        // Para metas sincronizadas, atualiza TODAS com mesmo tÃƒÂ­tulo e perÃƒÂ­odo
        // incluindo current_value - TUDO sincronizado!
        const { error } = await supabase
          .from("pdi_goals")
          .update(updateData)
          .eq("title", goal.title)
          .eq("period_type", goal.period_type)
          .eq("period_reference", goal.period_reference);

        if (error) throw error;
      } else {
        // Para metas normais, atualiza apenas a especÃƒÂ­fica
        const { error } = await supabase
          .from("pdi_goals")
          .update(updateData)
          .eq("id", goal.id);

        if (error) throw error;
      }

      toast({
        title: "Sucesso",
        description: isSyncGoal
          ? "Meta sincronizada para todos os colaboradores!"
          : "Meta atualizada com sucesso",
      });

      onOpenChange(false);
      onSuccess();
    } catch (error) {
      console.error("Error updating goal:", error);
      toast({
        title: "Erro",
        description: "Erro ao atualizar meta",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!goal) return;

    setDeleting(true);
    try {
      const { error } = await supabase
        .from("pdi_goals")
        .delete()
        .eq("id", goal.id);

      if (error) throw error;

      toast({
        title: "Sucesso",
        description: "Meta excluÃƒÂ­da com sucesso",
      });

      setShowDeleteAlert(false);
      onOpenChange(false);
      onSuccess();
    } catch (error) {
      console.error("Error deleting goal:", error);
      toast({
        title: "Erro",
        description: "Erro ao excluir meta",
        variant: "destructive",
      });
    } finally {
      setDeleting(false);
    }
  };

  if (!goal) return null;

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Editar Meta</DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Aviso de sincronizaÃƒÂ§ÃƒÂ£o para metas compartilhadas */}
            {SYNC_TITLES.includes(goal.title) && (
              <div className="flex items-start gap-3 p-3 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-600 dark:text-amber-400">
                <span className="text-xl">Ã°Å¸â€â€ž</span>
                <div className="text-sm">
                  <p className="font-semibold">Meta Sincronizada para Todos</p>
                  <p className="text-xs opacity-80 mt-0.5">
                    <strong>Todas as alteraÃƒÂ§ÃƒÂµes</strong> (incluindo progresso) serÃƒÂ£o aplicadas para todos os colaboradores do perÃƒÂ­odo {goal.period_reference}.
                  </p>
                </div>
              </div>
            )}

            <div className="text-sm text-muted-foreground mb-4">
              <span className="font-medium">Colaborador:</span> {goal.employee_email}
              <br />
              <span className="font-medium">PerÃƒÂ­odo:</span> {goal.period_reference} ({goal.period_type})
            </div>

            <div>
              <Label htmlFor="title">TÃƒÂ­tulo da Meta *</Label>
              <Input
                id="title"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                required
              />
            </div>

            <div>
              <Label htmlFor="description">DescriÃƒÂ§ÃƒÂ£o</Label>
              <Textarea
                id="description"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                rows={3}
              />
            </div>

            {/* Goal Type Section */}
            <div className="space-y-3 p-4 bg-muted/30 rounded-lg">
              <Label className="text-sm font-medium">Tipo de Meta</Label>
              <Select 
                value={form.goal_type} 
                onValueChange={(v) => setForm({ ...form, goal_type: v, weight: v === "individual" ? 100 : form.weight })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="individual">Individual (valor absoluto)</SelectItem>
                  <SelectItem value="weighted">Por Peso (soma = 100%)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="category">Categoria</Label>
                <Input
                  id="category"
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                />
              </div>

              <div>
                <Label htmlFor="status">Status</Label>
                <Select 
                  value={form.status} 
                  onValueChange={(v) => setForm({ ...form, status: v })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="em_andamento">Em Andamento</SelectItem>
                    <SelectItem value="concluida">ConcluÃƒÂ­da</SelectItem>
                    <SelectItem value="nao_atingida">NÃƒÂ£o Atingida</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="value_type">Tipo de Valor</Label>
                <Select 
                  value={form.value_type} 
                  onValueChange={(v) => setForm({ ...form, value_type: v })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="number">NÃƒÂºmero</SelectItem>
                    <SelectItem value="currency">Moeda (R$)</SelectItem>
                    <SelectItem value="percentage">Percentual (%)</SelectItem>
                    <SelectItem value="time">Tempo (segundos)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="direction">DireÃƒÂ§ÃƒÂ£o</Label>
                <Select 
                  value={form.direction} 
                  onValueChange={(v) => setForm({ ...form, direction: v })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="higher_is_better">Quanto mais, melhor</SelectItem>
                    <SelectItem value="lower_is_better">Quanto menos, melhor</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {form.goal_type === "weighted" && (
              <div>
                <Label htmlFor="weight">Peso (%)</Label>
                <div className="relative">
                  <Input
                    id="weight"
                    type="number"
                    min={1}
                    max={100}
                    value={form.weight === 0 ? "" : form.weight}
                    onChange={(e) => setForm({ ...form, weight: e.target.value === "" ? 1 : parseFloat(e.target.value) })}
                    className="pr-8"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">%</span>
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="current_value">Valor Atual</Label>
                {form.value_type === "time" ? (
                  <TimeInput
                    value={form.current_value}
                    onChange={(seconds) => setForm({ ...form, current_value: seconds })}
                  />
                ) : (
                  <div className="relative">
                    {form.value_type === "currency" && (
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">R$</span>
                    )}
                    <Input
                      id="current_value"
                      type="number"
                      min={0}
                      step={form.value_type === "currency" || form.value_type === "percentage" ? "0.01" : "1"}
                      value={form.current_value === 0 ? "" : form.current_value}
                      onChange={(e) => setForm({ ...form, current_value: e.target.value === "" ? 0 : parseFloat(e.target.value) })}
                      className={form.value_type === "currency" ? "pl-9" : form.value_type === "percentage" ? "pr-8" : ""}
                    />
                    {form.value_type === "percentage" && (
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">%</span>
                    )}
                  </div>
                )}
              </div>

              <div>
                <Label htmlFor="target_value">Valor Alvo</Label>
                {form.value_type === "time" ? (
                  <TimeInput
                    value={form.target_value}
                    onChange={(seconds) => setForm({ ...form, target_value: seconds })}
                  />
                ) : (
                  <div className="relative">
                    {form.value_type === "currency" && (
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">R$</span>
                    )}
                    <Input
                      id="target_value"
                      type="number"
                      min={1}
                      step={form.value_type === "currency" || form.value_type === "percentage" ? "0.01" : "1"}
                      value={form.target_value === 0 ? "" : form.target_value}
                      onChange={(e) => setForm({ ...form, target_value: e.target.value === "" ? 0 : parseFloat(e.target.value) })}
                      className={form.value_type === "currency" ? "pl-9" : form.value_type === "percentage" ? "pr-8" : ""}
                    />
                    {form.value_type === "percentage" && (
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">%</span>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Bonus Section */}
            <div className="space-y-3 p-4 bg-gradient-to-r from-amber-500/5 to-yellow-500/5 rounded-lg border border-amber-500/20">
              <Label className="text-sm font-medium flex items-center gap-2">
                <span>Ã°Å¸â€™Â°</span> BonificaÃƒÂ§ÃƒÂ£o
              </Label>

              {/* Bonus Type */}
              <div>
                <Label className="text-xs text-muted-foreground">Tipo de BonificaÃƒÂ§ÃƒÂ£o</Label>
                <Select 
                  value={form.bonus_type} 
                  onValueChange={(v: "tabela" | "cheio") => setForm({ ...form, bonus_type: v })}
                >
                  <SelectTrigger className="mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="tabela">Tabela de BonificaÃƒÂ§ÃƒÂ£o</SelectItem>
                    <SelectItem value="cheio">Valor Cheio (100% se atingir)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label className="text-xs text-muted-foreground">Valor MÃƒÂ¡ximo da BonificaÃƒÂ§ÃƒÂ£o (R$)</Label>
                <div className="relative mt-1">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">R$</span>
                  <Input
                    id="bonus_value"
                    type="number"
                    min={0}
                    step="0.01"
                    value={form.bonus_value === 0 ? "" : form.bonus_value}
                    onChange={(e) => setForm({ ...form, bonus_value: e.target.value === "" ? 0 : parseFloat(e.target.value) })}
                    className="pl-9"
                    placeholder="0,00"
                  />
                </div>
                {form.bonus_type === "tabela" && (
                  <BonusTiersEditor
                    tiers={form.custom_bonus_tiers}
                    onChange={(tiers) => setForm({ ...form, custom_bonus_tiers: tiers })}
                  />
                )}
              </div>
            </div>

            {/* Goal Order and Flag Section */}
            <div className="space-y-3 p-4 bg-muted/30 rounded-lg">
              <Label className="text-sm font-medium flex items-center gap-2">
                <span>Ã°Å¸ÂÂ·Ã¯Â¸Â</span> OrdenaÃƒÂ§ÃƒÂ£o e Flag
              </Label>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-xs text-muted-foreground">Ordem da Meta</Label>
                  <Input
                    type="number"
                    min={1}
                    value={form.goal_order === 0 ? "" : form.goal_order}
                    onChange={(e) => setForm({ ...form, goal_order: e.target.value === "" ? 1 : parseInt(e.target.value) })}
                    className="mt-1"
                  />
                </div>

                <div className="flex flex-col justify-center">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.counts_for_flag}
                      onChange={(e) => setForm({ ...form, counts_for_flag: e.target.checked })}
                      className="h-4 w-4 rounded border-input"
                    />
                    <span className="text-sm font-medium">Conta para Flag</span>
                  </label>
                </div>
              </div>

              <div className="mt-3">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.only_counts_after_100}
                    onChange={(e) => setForm({ ...form, only_counts_after_100: e.target.checked })}
                    className="h-4 w-4 rounded border-input"
                  />
                  <span className="text-sm font-medium">SÃƒÂ³ conta apÃƒÂ³s 100%</span>
                </label>
                <p className="text-xs text-muted-foreground mt-1">
                  A bonificaÃƒÂ§ÃƒÂ£o sÃƒÂ³ serÃƒÂ¡ calculada apÃƒÂ³s atingir 100% da meta
                </p>
              </div>

              {/* Blocked by goal selector */}
              {siblingGoals.length > 0 && (
                <div className="mt-3">
                  <Label className="text-xs text-muted-foreground">Ã°Å¸â€â€™ Trava: sÃƒÂ³ ganha se outra meta for batida</Label>
                  <Select 
                    value={form.blocked_by_goal_id || "__none__"} 
                    onValueChange={(v) => setForm({ ...form, blocked_by_goal_id: v === "__none__" ? null : v })}
                  >
                    <SelectTrigger className="mt-1">
                      <SelectValue placeholder="Sem trava" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__none__">Sem trava</SelectItem>
                      {siblingGoals.map((g) => (
                        <SelectItem key={g.id} value={g.id}>{g.title}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground mt-1">
                    O bÃƒÂ´nus sÃƒÂ³ serÃƒÂ¡ pago se a meta selecionada atingir 100%
                  </p>
                </div>
              )}
            </div>

            <div>
              <Label htmlFor="manager_notes">ObservaÃƒÂ§ÃƒÂµes do Gestor</Label>
              <Textarea
                id="manager_notes"
                value={form.manager_notes}
                onChange={(e) => setForm({ ...form, manager_notes: e.target.value })}
                rows={2}
              />
            </div>

            <div className="flex justify-between pt-4">
              <Button 
                type="button" 
                variant="destructive"
                onClick={() => setShowDeleteAlert(true)}
              >
                <Trash2 className="h-4 w-4 mr-2" />
                Excluir
              </Button>

              <div className="flex gap-2">
                <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                  Cancelar
                </Button>
                <Button type="submit" disabled={saving}>
                  {saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                  Salvar
                </Button>
              </div>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={showDeleteAlert} onOpenChange={setShowDeleteAlert}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir Meta?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta aÃƒÂ§ÃƒÂ£o nÃƒÂ£o pode ser desfeita. A meta e todo o histÃƒÂ³rico serÃƒÂ£o excluÃƒÂ­dos permanentemente.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={deleting}
            >
              {deleting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
