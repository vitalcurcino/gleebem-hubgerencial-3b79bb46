import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Input } from "@/components/ui/input";
import { Loader2, Edit, Save, X, History, MessageSquare, TrendingUp, TrendingDown, Flag } from "lucide-react";
import { PDIGoalHistoryDialog } from "./PDIGoalHistoryDialog";
import { PDIEditGoalDialog } from "./PDIEditGoalDialog";

interface Goal {
  id: string;
  employee_email: string;
  employee_id: string | null;
  title: string;
  description: string | null;
  category: string | null;
  period_type: string;
  period_reference: string;
  value_type?: string;
  direction?: string;
  target_value: number;
  current_value: number;
  weight: number;
  status: string;
  manager_notes: string | null;
  created_at: string;
  updated_at: string;
}

// Helper function to format values based on type
const formatValue = (value: number, valueType?: string) => {
  switch (valueType) {
    case "currency":
      return value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
    case "percentage":
      return `${value}%`;
    default:
      return value.toLocaleString("pt-BR");
  }
};

interface Employee {
  id: string;
  user_id: string;
  email: string;
  name: string | null;
  role: string | null;
  department: string | null;
}

interface PDIGoalsListProps {
  goals: Goal[];
  employees: Employee[];
  loading: boolean;
  onRefresh: () => void;
  isManager: boolean;
  userId: string;
}

export function PDIGoalsList({ goals, employees, loading, onRefresh, isManager, userId }: PDIGoalsListProps) {
  const { toast } = useToast();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState<number>(0);
  const [saving, setSaving] = useState(false);
  const [historyGoalId, setHistoryGoalId] = useState<string | null>(null);
  const [editGoal, setEditGoal] = useState<Goal | null>(null);

  // Map employee_id to employee for display
  const getEmployeeDisplay = (goal: Goal) => {
    if (goal.employee_id) {
      const emp = employees.find(e => e.id === goal.employee_id);
      if (emp) {
        return { name: emp.name || emp.email, role: emp.role };
      }
    }
    return { name: goal.employee_email, role: null };
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "concluida":
        return <Badge className="bg-green-500/10 text-green-600 border-green-500/20">Concluída</Badge>;
      case "nao_atingida":
        return <Badge className="bg-red-500/10 text-red-600 border-red-500/20">Não Atingida</Badge>;
      default:
        return <Badge className="bg-blue-500/10 text-blue-600 border-blue-500/20">Em Andamento</Badge>;
    }
  };

  const getProgressFlag = (progress: number) => {
    if (progress >= 100) {
      return { color: "text-green-500", bg: "bg-green-500/10", label: "Verde", tooltip: "Meta atingida (≥100%)" };
    } else if (progress >= 70) {
      return { color: "text-yellow-500", bg: "bg-yellow-500/10", label: "Amarela", tooltip: "Em progresso (≥70%)" };
    } else {
      return { color: "text-red-500", bg: "bg-red-500/10", label: "Vermelha", tooltip: "Atenção (<70%)" };
    }
  };

  const getPeriodLabel = (type: string, reference: string) => {
    if (type === "trimestral") {
      return reference; // Already formatted like "2025-Q1"
    }
    // Format "2025-01" to "Janeiro 2025"
    const [year, month] = reference.split("-");
    const months = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", 
                    "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
    return `${months[parseInt(month) - 1]} ${year}`;
  };

  const handleStartEdit = (goal: Goal) => {
    setEditingId(goal.id);
    setEditValue(goal.current_value);
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setEditValue(0);
  };

  const handleSaveProgress = async (goal: Goal) => {
    if (editValue === goal.current_value) {
      handleCancelEdit();
      return;
    }

    setSaving(true);
    try {
      // Update goal
      const { error: updateError } = await supabase
        .from("pdi_goals")
        .update({ current_value: editValue })
        .eq("id", goal.id);

      if (updateError) throw updateError;

      // Insert history
      const { error: historyError } = await supabase
        .from("pdi_goal_history")
        .insert({
          goal_id: goal.id,
          previous_value: goal.current_value,
          new_value: editValue,
          updated_by: userId,
        });

      if (historyError) throw historyError;

      toast({
        title: "Sucesso",
        description: "Progresso atualizado com sucesso",
      });

      handleCancelEdit();
      onRefresh();
    } catch (error) {
      console.error("Error updating progress:", error);
      toast({
        title: "Erro",
        description: "Erro ao atualizar progresso",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (goals.length === 0) {
    return (
      <Card className="border-dashed">
        <CardContent className="py-12 text-center">
          <p className="text-muted-foreground">Nenhuma meta encontrada</p>
        </CardContent>
      </Card>
    );
  }

  // Group goals by employee_id or email
  const groupedByEmployee = goals.reduce((acc, goal) => {
    const key = goal.employee_id || goal.employee_email;
    if (!acc[key]) {
      acc[key] = { goals: [], display: getEmployeeDisplay(goal) };
    }
    acc[key].goals.push(goal);
    return acc;
  }, {} as Record<string, { goals: Goal[], display: { name: string, role: string | null } }>);

  return (
    <div className="space-y-6">
      {isManager ? (
        // Manager view: grouped by employee
        Object.entries(groupedByEmployee).map(([key, { goals: employeeGoals, display }]) => (
          <div key={key} className="space-y-3">
            <div className="inline-flex items-center gap-2 bg-primary/10 px-4 py-2 rounded-lg border border-primary/20">
              <span className="font-semibold text-sm text-primary uppercase tracking-wide">
                {display.name}
              </span>
              {display.role && (
                <span className="text-xs font-normal text-primary/70">({display.role})</span>
              )}
            </div>
            <div className="grid gap-3">
              {employeeGoals.map((goal) => (
                <GoalCard 
                  key={goal.id}
                  goal={goal}
                  editingId={editingId}
                  editValue={editValue}
                  saving={saving}
                  isManager={isManager}
                  onStartEdit={handleStartEdit}
                  onCancelEdit={handleCancelEdit}
                  onSaveProgress={handleSaveProgress}
                  onEditValueChange={setEditValue}
                  onShowHistory={setHistoryGoalId}
                  onEditGoal={setEditGoal}
                  getStatusBadge={getStatusBadge}
                  getPeriodLabel={getPeriodLabel}
                  getProgressFlag={getProgressFlag}
                />
              ))}
            </div>
          </div>
        ))
      ) : (
        // Employee view: simple list
        <div className="grid gap-3">
          {goals.map((goal) => (
            <GoalCard 
              key={goal.id}
              goal={goal}
              editingId={editingId}
              editValue={editValue}
              saving={saving}
              isManager={isManager}
              onStartEdit={handleStartEdit}
              onCancelEdit={handleCancelEdit}
              onSaveProgress={handleSaveProgress}
              onEditValueChange={setEditValue}
              onShowHistory={setHistoryGoalId}
              onEditGoal={setEditGoal}
              getStatusBadge={getStatusBadge}
              getPeriodLabel={getPeriodLabel}
              getProgressFlag={getProgressFlag}
            />
          ))}
        </div>
      )}

      <PDIGoalHistoryDialog 
        goalId={historyGoalId}
        open={!!historyGoalId}
        onOpenChange={(open) => !open && setHistoryGoalId(null)}
      />

      <PDIEditGoalDialog 
        goal={editGoal}
        open={!!editGoal}
        onOpenChange={(open) => !open && setEditGoal(null)}
        onSuccess={onRefresh}
      />
    </div>
  );
}

interface GoalCardProps {
  goal: Goal;
  editingId: string | null;
  editValue: number;
  saving: boolean;
  isManager: boolean;
  onStartEdit: (goal: Goal) => void;
  onCancelEdit: () => void;
  onSaveProgress: (goal: Goal) => void;
  onEditValueChange: (value: number) => void;
  onShowHistory: (id: string) => void;
  onEditGoal: (goal: Goal) => void;
  getStatusBadge: (status: string) => JSX.Element;
  getPeriodLabel: (type: string, reference: string) => string;
  getProgressFlag: (progress: number) => { color: string; bg: string; label: string; tooltip: string };
}

function GoalCard({
  goal,
  editingId,
  editValue,
  saving,
  isManager,
  onStartEdit,
  onCancelEdit,
  onSaveProgress,
  onEditValueChange,
  onShowHistory,
  onEditGoal,
  getStatusBadge,
  getPeriodLabel,
  getProgressFlag,
}: GoalCardProps) {
  // Calculate progress based on direction
  const isLowerBetter = goal.direction === "lower_is_better";
  
  let progress: number;
  if (isLowerBetter) {
    // For "lower is better", progress is how much we've reduced from target
    // If target is 10% churn and current is 5%, progress is 100% (we beat the target)
    // If target is 10% churn and current is 15%, progress is 0% (we're worse than target)
    if (goal.target_value === 0) {
      progress = goal.current_value === 0 ? 100 : 0;
    } else {
      // Progress = how well we're doing vs target (lower current = better)
      progress = Math.max(0, Math.min(100, ((goal.target_value - goal.current_value) / goal.target_value + 1) * 50));
      // Simpler approach: if current <= target, we're at 100%, otherwise proportional
      if (goal.current_value <= goal.target_value) {
        progress = 100;
      } else {
        progress = Math.max(0, (goal.target_value / goal.current_value) * 100);
      }
    }
  } else {
    // For "higher is better", progress is current / target
    progress = goal.target_value > 0 
      ? Math.min((goal.current_value / goal.target_value) * 100, 100) 
      : 0;
  }

  const isEditing = editingId === goal.id;
  const progressFlag = getProgressFlag(progress);

  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <CardTitle className="text-base">{goal.title}</CardTitle>
              {getStatusBadge(goal.status)}
              <div 
                className={`flex items-center gap-1 px-2 py-0.5 rounded-full ${progressFlag.bg}`}
                title={progressFlag.tooltip}
              >
                <Flag className={`h-3 w-3 ${progressFlag.color}`} />
                <span className={`text-xs font-medium ${progressFlag.color}`}>
                  {progressFlag.label}
                </span>
              </div>
              {goal.category && (
                <Badge variant="outline" className="text-xs">
                  {goal.category}
                </Badge>
              )}
            </div>
            {goal.description && (
              <p className="text-sm text-muted-foreground mt-1 line-clamp-2">
                {goal.description}
              </p>
            )}
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <Button 
              variant="ghost" 
              size="icon"
              className="h-8 w-8"
              onClick={() => onShowHistory(goal.id)}
            >
              <History className="h-4 w-4" />
            </Button>
            {isManager && (
              <Button 
                variant="ghost" 
                size="icon"
                className="h-8 w-8"
                onClick={() => onEditGoal(goal)}
              >
                <Edit className="h-4 w-4" />
              </Button>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <span>{getPeriodLabel(goal.period_type, goal.period_reference)}</span>
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1">
              {isLowerBetter ? (
                <TrendingDown className="h-3 w-3 text-orange-500" />
              ) : (
                <TrendingUp className="h-3 w-3 text-green-500" />
              )}
              <span className="text-xs">
                {isLowerBetter ? "Menos é melhor" : "Mais é melhor"}
              </span>
            </span>
            <span>Peso: {goal.weight}</span>
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="font-medium">Progresso</span>
            <span>{progress.toFixed(0)}%</span>
          </div>
          <Progress value={progress} className="h-2" />
          
          <div className="flex items-center justify-between">
            {isEditing ? (
              <div className="flex items-center gap-2 flex-1">
                {goal.value_type === "currency" && (
                  <span className="text-sm text-muted-foreground">R$</span>
                )}
                <Input 
                  type="number"
                  value={editValue}
                  onChange={(e) => onEditValueChange(parseFloat(e.target.value) || 0)}
                  className="w-24 h-8"
                  min={0}
                  step={goal.value_type === "currency" ? "0.01" : "1"}
                />
                {goal.value_type === "percentage" && (
                  <span className="text-sm text-muted-foreground">%</span>
                )}
                <span className="text-sm text-muted-foreground">/ {formatValue(goal.target_value, goal.value_type)}</span>
                <div className="flex items-center gap-1 ml-auto">
                  <Button 
                    size="sm" 
                    variant="ghost"
                    onClick={onCancelEdit}
                    disabled={saving}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                  <Button 
                    size="sm"
                    onClick={() => onSaveProgress(goal)}
                    disabled={saving}
                  >
                    {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                  </Button>
                </div>
              </div>
            ) : (
              <>
                <span className="text-sm">
                  <span className="font-semibold">{formatValue(goal.current_value, goal.value_type)}</span>
                  <span className="text-muted-foreground"> / {formatValue(goal.target_value, goal.value_type)}</span>
                </span>
                <Button 
                  size="sm" 
                  variant="outline"
                  onClick={() => onStartEdit(goal)}
                >
                  Atualizar Progresso
                </Button>
              </>
            )}
          </div>
        </div>

        {goal.manager_notes && (
          <div className="pt-2 border-t">
            <div className="flex items-start gap-2 text-sm">
              <MessageSquare className="h-4 w-4 text-muted-foreground mt-0.5" />
              <p className="text-muted-foreground">{goal.manager_notes}</p>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
