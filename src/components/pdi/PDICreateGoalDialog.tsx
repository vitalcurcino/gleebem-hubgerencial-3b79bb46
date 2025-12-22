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
    period_type: "mensal",
    period_reference: "",
    target_value: 100,
    weight: 1,
    manager_notes: "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!form.employee_id || !form.title || !form.period_reference) {
      toast({
        title: "Erro",
        description: "Preencha os campos obrigatórios",
        variant: "destructive",
      });
      return;
    }

    const selectedEmployee = employees.find(e => e.id === form.employee_id);
    if (!selectedEmployee) return;

    setSaving(true);
    try {
      const { error } = await supabase
        .from("pdi_goals")
        .insert({
          employee_id: form.employee_id,
          employee_email: selectedEmployee.email.toLowerCase(),
          title: form.title,
          description: form.description || null,
          category: form.category || null,
          period_type: form.period_type,
          period_reference: form.period_reference,
          target_value: form.target_value,
          weight: form.weight,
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

      setForm({
        employee_id: "",
        title: "",
        description: "",
        category: "",
        period_type: "mensal",
        period_reference: "",
        target_value: 100,
        weight: 1,
        manager_notes: "",
      });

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

  // Generate period options
  const generatePeriodOptions = () => {
    const options: string[] = [];
    const now = new Date();
    const year = now.getFullYear();

    if (form.period_type === "mensal") {
      // Current year months
      for (let m = 1; m <= 12; m++) {
        options.push(`${year}-${m.toString().padStart(2, "0")}`);
      }
      // Next year months
      for (let m = 1; m <= 12; m++) {
        options.push(`${year + 1}-${m.toString().padStart(2, "0")}`);
      }
    } else {
      // Quarters
      for (let q = 1; q <= 4; q++) {
        options.push(`${year}-Q${q}`);
      }
      for (let q = 1; q <= 4; q++) {
        options.push(`${year + 1}-Q${q}`);
      }
    }

    return options;
  };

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
                onValueChange={(v) => setForm({ ...form, employee_id: v })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Selecione um colaborador" />
                </SelectTrigger>
                <SelectContent>
                  {employees.map((emp) => (
                    <SelectItem key={emp.id} value={emp.id}>
                      {emp.name || emp.email} {emp.role && `- ${emp.role}`}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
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

            <div>
              <Label htmlFor="weight">Peso</Label>
              <Input
                id="weight"
                type="number"
                min={1}
                max={10}
                value={form.weight}
                onChange={(e) => setForm({ ...form, weight: parseFloat(e.target.value) || 1 })}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="period_type">Tipo de Período *</Label>
              <Select 
                value={form.period_type} 
                onValueChange={(v) => setForm({ ...form, period_type: v, period_reference: "" })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="mensal">Mensal</SelectItem>
                  <SelectItem value="trimestral">Trimestral</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="period_reference">Período *</Label>
              <Select 
                value={form.period_reference} 
                onValueChange={(v) => setForm({ ...form, period_reference: v })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Selecione" />
                </SelectTrigger>
                <SelectContent>
                  {generatePeriodOptions().map((period) => (
                    <SelectItem key={period} value={period}>
                      {period}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div>
            <Label htmlFor="target_value">Valor Alvo *</Label>
            <Input
              id="target_value"
              type="number"
              min={1}
              value={form.target_value}
              onChange={(e) => setForm({ ...form, target_value: parseFloat(e.target.value) || 100 })}
            />
            <p className="text-xs text-muted-foreground mt-1">
              O valor que o colaborador deve atingir para concluir a meta
            </p>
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
