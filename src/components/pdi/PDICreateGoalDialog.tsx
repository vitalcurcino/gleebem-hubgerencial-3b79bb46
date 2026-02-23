import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2 } from "lucide-react";
import { TimeInput } from "./TimeInput";

interface Employee {
  id: string;
  user_id: string;
  email: string;
  name: string | null;
  role: string | null;
  department: string | null;
}

interface PDICreateGoalDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
  userId: string;
  employees: Employee[];
}

export function PDICreateGoalDialog({ open, onOpenChange, onSuccess, userId, employees }: PDICreateGoalDialogProps) {
  const { toast } = useToast();
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    employee_id: "",
    title: "",
    description: "",
    category: "",
    goal_type: "individual",
    period_type: "mensal",
    period_year: new Date().getFullYear().toString(),
    period_month: "",
    period_quarter: "",
    value_type: "number",
    direction: "higher_is_better",
    target_value: 100,
    weight: 100,
    bonus_value: 0,
    bonus_type: "tabela" as "tabela" | "cheio",
    goal_order: 1,
    counts_for_flag: false,
    only_counts_after_100: false,
    manager_notes: "",
  });
  
  // Individual bonus values per employee when creating for all
  const [employeeBonuses, setEmployeeBonuses] = useState<Record<string, number>>({});
  
  // Initialize employee bonuses when employees change or when selecting "all"
  const initializeEmployeeBonuses = (defaultValue: number) => {
    const bonuses: Record<string, number> = {};
    employees.forEach(emp => {
      bonuses[emp.id] = defaultValue;
    });
    setEmployeeBonuses(bonuses);
  };

  // Build period_reference from year + month/quarter
  const buildPeriodReference = () => {
    if (form.period_type === "mensal" && form.period_month) {
      return `${form.period_year}-${form.period_month}`;
    } else if (form.period_type === "trimestral" && form.period_quarter) {
      return `${form.period_year}-Q${form.period_quarter}`;
    }
    return "";
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const periodReference = buildPeriodReference();
    
    if (!form.employee_id || !form.title || !periodReference) {
      toast({
        title: "Erro",
        description: "Preencha os campos obrigatórios",
        variant: "destructive",
      });
      return;
    }

    setSaving(true);
    try {
      // If "all employees" is selected, create a goal for each one
      if (form.employee_id === "__all__") {
        const goalsToInsert = employees.map(emp => ({
          employee_id: emp.id,
          employee_email: emp.email.toLowerCase(),
          title: form.title,
          description: form.description || null,
          category: form.category || null,
          goal_type: form.goal_type,
          period_type: form.period_type,
          period_reference: periodReference,
          value_type: form.value_type,
          direction: form.direction,
          target_value: form.target_value,
          weight: form.goal_type === "weighted" ? form.weight : 100,
          bonus_value: employeeBonuses[emp.id] ?? form.bonus_value,
          bonus_type: form.bonus_type,
          goal_order: form.goal_order,
          counts_for_flag: form.counts_for_flag,
          only_counts_after_100: form.only_counts_after_100,
          manager_notes: form.manager_notes || null,
          created_by: userId,
          current_value: 0,
          status: "em_andamento",
        }));

        const { error } = await supabase.from("pdi_goals").insert(goalsToInsert);
        if (error) throw error;

        toast({
          title: "Sucesso",
          description: `Meta criada para ${employees.length} colaboradores`,
        });
      } else {
        const selectedEmployee = employees.find(e => e.id === form.employee_id);
        if (!selectedEmployee) return;

        const { error } = await supabase
          .from("pdi_goals")
          .insert({
            employee_id: form.employee_id,
            employee_email: selectedEmployee.email.toLowerCase(),
            title: form.title,
            description: form.description || null,
            category: form.category || null,
            goal_type: form.goal_type,
            period_type: form.period_type,
            period_reference: periodReference,
            value_type: form.value_type,
            direction: form.direction,
            target_value: form.target_value,
            weight: form.goal_type === "weighted" ? form.weight : 100,
            bonus_value: form.bonus_value,
            bonus_type: form.bonus_type,
            goal_order: form.goal_order,
            counts_for_flag: form.counts_for_flag,
            only_counts_after_100: form.only_counts_after_100,
            manager_notes: form.manager_notes || null,
            created_by: userId,
            current_value: 0,
            status: "em_andamento",
          });

        if (error) throw error;

        toast({
          title: "Sucesso",
          description: "Meta criada com sucesso",
        });
      }

      setForm({
        employee_id: "",
        title: "",
        description: "",
        category: "",
        goal_type: "individual",
        period_type: "mensal",
        period_year: new Date().getFullYear().toString(),
        period_month: "",
        period_quarter: "",
        value_type: "number",
        direction: "higher_is_better",
        target_value: 100,
        weight: 100,
        bonus_value: 0,
        bonus_type: "tabela",
        goal_order: 1,
        counts_for_flag: false,
        only_counts_after_100: false,
        manager_notes: "",
      });
      setEmployeeBonuses({});

      onOpenChange(false);
      onSuccess();
    } catch (error) {
      console.error("Error creating goal:", error);
      toast({
        title: "Erro",
        description: "Erro ao criar meta",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  // Year options
  const currentYear = new Date().getFullYear();
  const yearOptions = [currentYear - 1, currentYear, currentYear + 1, currentYear + 2];

  // Month names in Portuguese
  const monthNames = [
    { value: "01", label: "Janeiro" },
    { value: "02", label: "Fevereiro" },
    { value: "03", label: "Março" },
    { value: "04", label: "Abril" },
    { value: "05", label: "Maio" },
    { value: "06", label: "Junho" },
    { value: "07", label: "Julho" },
    { value: "08", label: "Agosto" },
    { value: "09", label: "Setembro" },
    { value: "10", label: "Outubro" },
    { value: "11", label: "Novembro" },
    { value: "12", label: "Dezembro" },
  ];

  const quarterOptions = [
    { value: "1", label: "1º Trimestre (Jan-Mar)" },
    { value: "2", label: "2º Trimestre (Abr-Jun)" },
    { value: "3", label: "3º Trimestre (Jul-Set)" },
    { value: "4", label: "4º Trimestre (Out-Dez)" },
  ];

  const valueTypeOptions = [
    { value: "number", label: "Número", icon: "#", example: "Ex: 10 vendas" },
    { value: "currency", label: "Moeda (R$)", icon: "R$", example: "Ex: R$ 50.000" },
    { value: "percentage", label: "Percentual (%)", icon: "%", example: "Ex: 95% satisfação" },
    { value: "time", label: "Tempo (segundos)", icon: "⏱", example: "Ex: 30s SLA" },
  ];

  const directionOptions = [
    { value: "higher_is_better", label: "Quanto mais, melhor", description: "Ex: Vendas, Receita, Clientes" },
    { value: "lower_is_better", label: "Quanto menos, melhor", description: "Ex: Churn, Reclamações, Custos" },
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Nova Meta</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="employee_id">Colaborador *</Label>
            {employees.length === 0 ? (
              <p className="text-sm text-muted-foreground py-2">
                Nenhum colaborador cadastrado. Vá em "Colaboradores" para adicionar.
              </p>
            ) : (
              <Select 
                value={form.employee_id} 
                onValueChange={(v) => {
                  setForm({ ...form, employee_id: v });
                  if (v === "__all__") {
                    initializeEmployeeBonuses(0);
                  }
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Selecione um colaborador" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__all__">
                    <span className="flex items-center gap-2 font-medium text-primary">
                      👥 Todos os colaboradores
                    </span>
                  </SelectItem>
                  <div className="h-px bg-border my-1" />
                  {employees.map((emp) => (
                    <SelectItem key={emp.id} value={emp.id}>
                      {emp.name || emp.email} {emp.role && `- ${emp.role}`}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
            {form.employee_id === "__all__" && (
              <p className="text-xs text-muted-foreground mt-1">
                A meta será criada para todos os {employees.length} colaboradores ativos.
              </p>
            )}
          </div>

          <div>
            <Label htmlFor="title">Título da Meta *</Label>
            <Input
              id="title"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="Ex: Atingir 10 vendas"
              required
            />
          </div>

          <div>
            <Label htmlFor="description">Descrição</Label>
            <Textarea
              id="description"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Descreva a meta em detalhes..."
              rows={3}
            />
          </div>

          {/* Goal Type Section */}
          <div className="space-y-3 p-4 bg-muted/30 rounded-lg">
            <Label className="text-sm font-medium">Tipo de Meta *</Label>
            <Select 
              value={form.goal_type} 
              onValueChange={(v) => setForm({ ...form, goal_type: v, weight: v === "individual" ? 100 : form.weight })}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="individual">
                  <span className="flex flex-col items-start">
                    <span className="font-medium">Individual</span>
                    <span className="text-xs text-muted-foreground">Valor absoluto, independente</span>
                  </span>
                </SelectItem>
                <SelectItem value="weighted">
                  <span className="flex flex-col items-start">
                    <span className="font-medium">Por Peso</span>
                    <span className="text-xs text-muted-foreground">Soma dos pesos = 100%</span>
                  </span>
                </SelectItem>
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
                placeholder="Ex: Vendas"
              />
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
          </div>

          {/* Period Section */}
          <div className="space-y-3 p-4 bg-muted/30 rounded-lg">
            <Label className="text-sm font-medium">Período *</Label>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <Label className="text-xs text-muted-foreground">Tipo</Label>
                <Select 
                  value={form.period_type} 
                  onValueChange={(v) => setForm({ ...form, period_type: v, period_month: "", period_quarter: "" })}
                >
                  <SelectTrigger className="mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="mensal">Mensal</SelectItem>
                    <SelectItem value="trimestral">Trimestral</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label className="text-xs text-muted-foreground">Ano</Label>
                <Select 
                  value={form.period_year} 
                  onValueChange={(v) => setForm({ ...form, period_year: v })}
                >
                  <SelectTrigger className="mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {yearOptions.map((year) => (
                      <SelectItem key={year} value={year.toString()}>
                        {year}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label className="text-xs text-muted-foreground">
                  {form.period_type === "mensal" ? "Mês" : "Trimestre"}
                </Label>
                {form.period_type === "mensal" ? (
                  <Select 
                    value={form.period_month} 
                    onValueChange={(v) => setForm({ ...form, period_month: v })}
                  >
                    <SelectTrigger className="mt-1">
                      <SelectValue placeholder="Selecione" />
                    </SelectTrigger>
                    <SelectContent>
                      {monthNames.map((month) => (
                        <SelectItem key={month.value} value={month.value}>
                          {month.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                ) : (
                  <Select 
                    value={form.period_quarter} 
                    onValueChange={(v) => setForm({ ...form, period_quarter: v })}
                  >
                    <SelectTrigger className="mt-1">
                      <SelectValue placeholder="Selecione" />
                    </SelectTrigger>
                    <SelectContent>
                      {quarterOptions.map((q) => (
                        <SelectItem key={q.value} value={q.value}>
                          {q.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              </div>
            </div>
          </div>

          {/* Value Section */}
          <div className="space-y-3 p-4 bg-muted/30 rounded-lg">
            <Label className="text-sm font-medium">Valor da Meta *</Label>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs text-muted-foreground">Tipo de Valor</Label>
                <Select 
                  value={form.value_type} 
                  onValueChange={(v) => setForm({ ...form, value_type: v })}
                >
                  <SelectTrigger className="mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {valueTypeOptions.map((opt) => (
                      <SelectItem key={opt.value} value={opt.value}>
                        <span className="flex items-center gap-2">
                          <span className="font-mono text-xs bg-muted px-1.5 py-0.5 rounded">{opt.icon}</span>
                          {opt.label}
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label className="text-xs text-muted-foreground">Valor Alvo</Label>
                {form.value_type === "time" ? (
                  <TimeInput
                    value={form.target_value}
                    onChange={(seconds) => setForm({ ...form, target_value: seconds })}
                  />
                ) : (
                  <div className="relative mt-1">
                    {form.value_type === "currency" && (
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">R$</span>
                    )}
                    <Input
                      id="target_value"
                      type="number"
                      min={0}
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
            <p className="text-xs text-muted-foreground">
              {valueTypeOptions.find(o => o.value === form.value_type)?.example}
            </p>
          </div>

          {/* Direction Section */}
          <div className="space-y-3 p-4 bg-muted/30 rounded-lg">
            <Label className="text-sm font-medium">Direção da Meta</Label>
            <Select 
              value={form.direction} 
              onValueChange={(v) => setForm({ ...form, direction: v })}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {directionOptions.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    <span className="flex flex-col">
                      <span>{opt.label}</span>
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">
              {directionOptions.find(o => o.value === form.direction)?.description}
            </p>
          </div>

          {/* Bonus Section */}
          <div className="space-y-3 p-4 bg-gradient-to-r from-amber-500/5 to-yellow-500/5 rounded-lg border border-amber-500/20">
            <Label className="text-sm font-medium flex items-center gap-2">
              <span>💰</span> Bonificação
            </Label>

            {/* Bonus Type */}
            <div>
              <Label className="text-xs text-muted-foreground">Tipo de Bonificação</Label>
              <Select 
                value={form.bonus_type} 
                onValueChange={(v: "tabela" | "cheio") => setForm({ ...form, bonus_type: v })}
              >
                <SelectTrigger className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="tabela">
                    <span className="flex flex-col items-start">
                      <span className="font-medium">Tabela de Bonificação</span>
                      <span className="text-xs text-muted-foreground">Paga conforme % de atingimento</span>
                    </span>
                  </SelectItem>
                  <SelectItem value="cheio">
                    <span className="flex flex-col items-start">
                      <span className="font-medium">Valor Cheio</span>
                      <span className="text-xs text-muted-foreground">Paga 100% se atingir a meta</span>
                    </span>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            {form.employee_id === "__all__" ? (
              // Individual bonus per employee
              <div className="space-y-3">
                <p className="text-xs text-muted-foreground">
                  Defina o valor máximo de bonificação para cada colaborador:
                </p>
                <div className="max-h-48 overflow-y-auto space-y-2 pr-2">
                  {employees.map((emp) => (
                    <div key={emp.id} className="flex items-center justify-between gap-3 py-2 px-3 bg-background/50 rounded-md">
                      <span className="text-sm font-medium truncate flex-1">
                        {emp.name || emp.email}
                      </span>
                      <div className="relative shrink-0">
                        <span className="absolute left-2 top-1/2 -translate-y-1/2 text-muted-foreground text-xs">R$</span>
                        <Input
                          type="number"
                          min={0}
                          step="0.01"
                          value={employeeBonuses[emp.id] === 0 ? "" : (employeeBonuses[emp.id] ?? "")}
                          onChange={(e) => setEmployeeBonuses(prev => ({
                            ...prev,
                            [emp.id]: e.target.value === "" ? 0 : parseFloat(e.target.value)
                          }))}
                          className="w-28 h-8 pl-7 text-sm"
                          placeholder="0,00"
                        />
                      </div>
                    </div>
                  ))}
                </div>
                <div className="flex items-center justify-between pt-2 border-t">
                  <span className="text-xs text-muted-foreground">Total de bonificações:</span>
                  <span className="text-sm font-semibold text-amber-600">
                    {Object.values(employeeBonuses).reduce((sum, v) => sum + v, 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                  </span>
                </div>
              </div>
            ) : (
              // Single bonus value
              <div>
                <Label className="text-xs text-muted-foreground">Valor Máximo da Bonificação (R$)</Label>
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
              </div>
            )}
            
            {form.bonus_type === "tabela" && (
              <>
                <p className="text-xs text-muted-foreground mt-2">
                  O valor será pago proporcionalmente ao % de atingimento:
                </p>
                <div className="grid grid-cols-3 gap-1 text-xs mt-1">
                  <span className="text-red-500">0-70%: 0%</span>
                  <span className="text-orange-500">71-85%: 50%</span>
                  <span className="text-yellow-500">86-99%: 80%</span>
                  <span className="text-green-500">100-119%: 100%</span>
                  <span className="text-emerald-500">120-149%: 120%</span>
                  <span className="text-emerald-600">≥150%: 150%</span>
                </div>
              </>
            )}
          </div>

          {/* Goal Order and Flag Section */}
          <div className="space-y-3 p-4 bg-muted/30 rounded-lg">
            <Label className="text-sm font-medium flex items-center gap-2">
              <span>🏷️</span> Ordenação e Flag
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
                <p className="text-xs text-muted-foreground mt-1">
                  Define a prioridade (1 = principal)
                </p>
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
                <p className="text-xs text-muted-foreground mt-1">
                  Se marcada, afeta a flag do colaborador
                </p>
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
                <span className="text-sm font-medium">Só conta após 100%</span>
              </label>
              <p className="text-xs text-muted-foreground mt-1">
                A bonificação só será calculada após atingir 100% da meta
              </p>
            </div>
          </div>

          <div>
            <Label htmlFor="manager_notes">Observações do Gestor</Label>
            <Textarea
              id="manager_notes"
              value={form.manager_notes}
              onChange={(e) => setForm({ ...form, manager_notes: e.target.value })}
              placeholder="Notas adicionais para o colaborador..."
              rows={2}
            />
          </div>

          <div className="flex justify-end gap-2 pt-4">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={saving}>
              {saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Criar Meta
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
