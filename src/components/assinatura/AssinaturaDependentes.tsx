import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Users, Plus, X, AlertTriangle, ArrowUpRight } from "lucide-react";
import { formatCPF, formatDate, isValidCPF, isValidDate } from "@/lib/validations";
import { CHECKOUT_PLANS } from "@/lib/checkoutPlans";

interface Props {
  onChangeTab: (tab: string) => void;
}

interface Dependent {
  id: string;
  name: string;
  cpf: string;
  birthDate: string;
  sex: "M" | "F";
  relationship: string;
  active: boolean;
}

const MOCK_PLAN_KEY = "intermediate";

const initialDependents: Dependent[] = [
  { id: "1", name: "Maria Silva", cpf: "98765432100", birthDate: "15/03/1990", sex: "F", relationship: "Cônjuge", active: true },
  { id: "2", name: "Pedro Silva", cpf: "11122233344", birthDate: "20/08/2015", sex: "M", relationship: "Filho(a)", active: true },
];

function maskCPF(cpf: string) {
  const formatted = formatCPF(cpf);
  if (formatted.length < 14) return formatted;
  return formatted.slice(0, 7) + "***-" + formatted.slice(12);
}

export function AssinaturaDependentes({ onChangeTab }: Props) {
  const plan = CHECKOUT_PLANS[MOCK_PLAN_KEY];
  const [dependents, setDependents] = useState<Dependent[]>(initialDependents);
  const [addOpen, setAddOpen] = useState(false);
  const [removeTarget, setRemoveTarget] = useState<Dependent | null>(null);

  // Form state
  const [form, setForm] = useState({ name: "", cpf: "", birthDate: "", sex: "", relationship: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const atLimit = dependents.length >= plan.maxDependents;

  const resetForm = () => {
    setForm({ name: "", cpf: "", birthDate: "", sex: "", relationship: "" });
    setErrors({});
  };

  const validateForm = () => {
    const e: Record<string, string> = {};
    if (!form.name.trim()) e.name = "Obrigatório";
    if (!isValidCPF(form.cpf)) e.cpf = "CPF inválido";
    if (!isValidDate(form.birthDate)) e.birthDate = "Data inválida";
    if (!form.sex) e.sex = "Obrigatório";
    if (!form.relationship) e.relationship = "Obrigatório";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleAdd = () => {
    if (!validateForm()) return;
    const newDep: Dependent = {
      id: crypto.randomUUID(),
      name: form.name.trim(),
      cpf: form.cpf.replace(/\D/g, ""),
      birthDate: form.birthDate,
      sex: form.sex as "M" | "F",
      relationship: form.relationship,
      active: true,
    };
    setDependents(prev => [...prev, newDep]);
    setAddOpen(false);
    resetForm();
  };

  const handleRemove = () => {
    if (!removeTarget) return;
    setDependents(prev => prev.filter(d => d.id !== removeTarget.id));
    setRemoveTarget(null);
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
        <div className="flex items-center gap-3">
          <CardTitle className="text-xl">Meus Dependentes</CardTitle>
          <Badge variant="secondary" className="text-xs">
            {dependents.length} de {plan.maxDependents}
          </Badge>
        </div>
        <Button
          onClick={() => { resetForm(); setAddOpen(true); }}
          disabled={atLimit}
          className="gap-2"
          style={{ backgroundColor: "#3B82F6" }}
        >
          <Plus className="h-4 w-4" />
          Adicionar
        </Button>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Limit warning */}
        {atLimit && (
          <div className="flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>
              Limite de dependentes atingido.{" "}
              <button
                onClick={() => onChangeTab("plano")}
                className="inline-flex items-center gap-1 font-semibold underline underline-offset-2 hover:opacity-80"
              >
                Faça upgrade <ArrowUpRight className="h-3 w-3" />
              </button>
            </span>
          </div>
        )}

        {/* Empty state */}
        {dependents.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <Users className="h-12 w-12 text-muted-foreground/40 mb-4" />
            <h3 className="text-lg font-semibold text-foreground">Nenhum dependente cadastrado</h3>
            <p className="text-sm text-muted-foreground mt-1 mb-4">Adicione dependentes para que eles também tenham acesso ao plano.</p>
            <Button onClick={() => { resetForm(); setAddOpen(true); }} className="gap-2" style={{ backgroundColor: "#3B82F6" }}>
              <Plus className="h-4 w-4" /> Adicionar dependente
            </Button>
          </div>
        ) : (
          /* Dependents list */
          <div className="rounded-lg border border-border overflow-hidden">
            {/* Header */}
            <div className="hidden sm:grid grid-cols-[1fr_140px_110px_80px_60px] gap-2 px-4 py-2.5 bg-muted/50 text-xs font-medium text-muted-foreground uppercase tracking-wide">
              <span>Nome</span>
              <span>CPF</span>
              <span>Nascimento</span>
              <span>Status</span>
              <span></span>
            </div>
            {dependents.map((dep, i) => (
              <div
                key={dep.id}
                className={`grid grid-cols-1 sm:grid-cols-[1fr_140px_110px_80px_60px] gap-2 items-center px-4 py-3 ${i > 0 ? "border-t border-border" : ""}`}
              >
                <div>
                  <span className="font-medium text-foreground">{dep.name}</span>
                  <span className="ml-2 text-xs text-muted-foreground">({dep.relationship})</span>
                </div>
                <span className="text-sm text-muted-foreground font-mono">{maskCPF(dep.cpf)}</span>
                <span className="text-sm text-muted-foreground">{dep.birthDate}</span>
                <Badge variant="outline" className="w-fit bg-green-50 text-green-700 border-green-200 text-xs">
                  Ativo
                </Badge>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 text-destructive hover:bg-destructive/10"
                  onClick={() => setRemoveTarget(dep)}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>
        )}
      </CardContent>

      {/* Add Dialog */}
      <Dialog open={addOpen} onOpenChange={(o) => { if (!o) resetForm(); setAddOpen(o); }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Adicionar Dependente</DialogTitle>
            <DialogDescription>Preencha os dados do dependente. Ele terá acesso imediato ao plano.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label>Nome completo</Label>
              <Input
                value={form.name}
                onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                placeholder="Nome do dependente"
              />
              {errors.name && <p className="text-xs text-destructive">{errors.name}</p>}
            </div>
            <div className="space-y-1.5">
              <Label>CPF</Label>
              <Input
                value={form.cpf}
                onChange={e => setForm(f => ({ ...f, cpf: formatCPF(e.target.value) }))}
                placeholder="000.000.000-00"
                maxLength={14}
              />
              {errors.cpf && <p className="text-xs text-destructive">{errors.cpf}</p>}
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Data de nascimento</Label>
                <Input
                  value={form.birthDate}
                  onChange={e => setForm(f => ({ ...f, birthDate: formatDate(e.target.value) }))}
                  placeholder="DD/MM/AAAA"
                  maxLength={10}
                />
                {errors.birthDate && <p className="text-xs text-destructive">{errors.birthDate}</p>}
              </div>
              <div className="space-y-1.5">
                <Label>Sexo</Label>
                <Select value={form.sex} onValueChange={v => setForm(f => ({ ...f, sex: v }))}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="M">Masculino</SelectItem>
                    <SelectItem value="F">Feminino</SelectItem>
                  </SelectContent>
                </Select>
                {errors.sex && <p className="text-xs text-destructive">{errors.sex}</p>}
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Parentesco</Label>
              <Select value={form.relationship} onValueChange={v => setForm(f => ({ ...f, relationship: v }))}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Cônjuge">Cônjuge</SelectItem>
                  <SelectItem value="Filho(a)">Filho(a)</SelectItem>
                  <SelectItem value="Pai/Mãe">Pai/Mãe</SelectItem>
                  <SelectItem value="Outro">Outro</SelectItem>
                </SelectContent>
              </Select>
              {errors.relationship && <p className="text-xs text-destructive">{errors.relationship}</p>}
            </div>
            <div className="rounded-lg bg-muted/60 p-3 text-sm text-center font-medium text-foreground">
              +R$ {plan.depPrice.toFixed(2).replace(".", ",")}/mês
            </div>
          </div>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" onClick={() => { setAddOpen(false); resetForm(); }}>Cancelar</Button>
            <Button onClick={handleAdd} style={{ backgroundColor: "#3B82F6" }}>Confirmar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Remove AlertDialog */}
      <AlertDialog open={!!removeTarget} onOpenChange={o => { if (!o) setRemoveTarget(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remover dependente?</AlertDialogTitle>
            <AlertDialogDescription>
              <strong>{removeTarget?.name}</strong> perderá acesso imediatamente ao plano. Esta ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Manter</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleRemove}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Remover
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}
