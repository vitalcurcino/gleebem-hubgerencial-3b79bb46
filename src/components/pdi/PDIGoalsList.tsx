import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Input } from "@/components/ui/input";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Loader2, Edit, Save, X, History, MessageSquare, TrendingUp, TrendingDown, Flag, DollarSign, Users, User, ChevronDown, ChevronUp, Info, Calendar, CalendarDays, Lock } from "lucide-react";
import { PDIGoalHistoryDialog } from "./PDIGoalHistoryDialog";
import { PDIEditGoalDialog } from "./PDIEditGoalDialog";
import { TimeInput } from "./TimeInput";
import { getBonusPctFromTiers, tiersToDisplayFormat } from "./BonusTiersEditor";

interface Goal {
  id: string;
  employee_email: string;
  employee_id: string | null;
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
  created_at: string;
  updated_at: string;
}

// Helper function to format time in seconds to human readable format
const formatTime = (seconds: number) => {
  if (seconds < 60) {
    return `${seconds}s`;
  } else if (seconds < 3600) {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return secs > 0 ? `${mins}m ${secs}s` : `${mins}m`;
  } else {
    const hours = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
  }
};

// Helper function to format values based on type
const formatValue = (value: number, valueType?: string) => {
  switch (valueType) {
    case "currency":
      return value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
    case "percentage":
      return `${value}%`;
    case "time":
      return formatTime(value);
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

  // Calculate bonus percentage based on achievement tiers (uses custom tiers if available on goal)
  const getBonusPercentage = (progress: number, customTiers?: any[] | null) => {
    return getBonusPctFromTiers(progress, customTiers);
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

  // Metas que devem ser sincronizadas entre todos os colaboradores
  const SYNC_TITLES = ["Meta Trimestral", "Meta Desafio"];

  const handleSaveProgress = async (goal: Goal) => {
    if (editValue === goal.current_value) {
      handleCancelEdit();
      return;
    }

    const isSyncGoal = SYNC_TITLES.includes(goal.title);

    setSaving(true);
    try {
      if (isSyncGoal) {
        // Para metas sincronizadas, atualiza TODAS com mesmo título e período
        const { error: updateError } = await supabase
          .from("pdi_goals")
          .update({ current_value: editValue })
          .eq("title", goal.title)
          .eq("period_type", goal.period_type)
          .eq("period_reference", goal.period_reference);

        if (updateError) throw updateError;

        // Busca todos os IDs das metas sincronizadas para registrar histórico
        const { data: syncGoals } = await supabase
          .from("pdi_goals")
          .select("id, current_value")
          .eq("title", goal.title)
          .eq("period_type", goal.period_type)
          .eq("period_reference", goal.period_reference);

        // Insere histórico para cada meta sincronizada
        if (syncGoals && syncGoals.length > 0) {
          const historyEntries = syncGoals.map((g) => ({
            goal_id: g.id,
            previous_value: goal.current_value, // valor anterior original
            new_value: editValue,
            updated_by: userId,
            notes: "Sincronizado automaticamente",
          }));

          await supabase.from("pdi_goal_history").insert(historyEntries);
        }
      } else {
        // Para metas normais, atualiza apenas a específica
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
      }

      toast({
        title: "Sucesso",
        description: isSyncGoal
          ? "Progresso sincronizado para todos os colaboradores!"
          : "Progresso atualizado com sucesso",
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

  // Sort goals: monthly first, then quarterly, then by goal_order
  const sortedGoals = [...goals].sort((a, b) => {
    // First: period_type (mensal before trimestral)
    const periodOrder = (p: string) => p === "trimestral" ? 1 : 0;
    const periodDiff = periodOrder(a.period_type) - periodOrder(b.period_type);
    if (periodDiff !== 0) return periodDiff;
    
    // Then: goal_order
    const orderA = a.goal_order ?? 999;
    const orderB = b.goal_order ?? 999;
    return orderA - orderB;
  });

  // Group goals by employee_id or email
  const groupedByEmployee = sortedGoals.reduce((acc, goal) => {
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
                  allGoals={employeeGoals}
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
                  getBonusPercentage={getBonusPercentage}
                />
              ))}
            </div>
          </div>
        ))
      ) : (
        // Employee view: simple list
        <div className="grid gap-3">
          {sortedGoals.map((goal) => (
            <GoalCard 
              key={goal.id}
              goal={goal}
              allGoals={sortedGoals}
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
              getBonusPercentage={getBonusPercentage}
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
  allGoals: Goal[];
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
  getBonusPercentage: (progress: number, customTiers?: any[] | null) => { pct: number; label: string; color: string };
}

// Default bonus tiers removed - now using BonusTiersEditor shared module

// Helper to calculate progress for a goal
function calculateGoalProgress(goal: Goal): number {
  const isLowerBetter = goal.direction === "lower_is_better";
  
  if (isLowerBetter) {
    if (goal.target_value === 0) {
      return goal.current_value === 0 ? 100 : 0;
    } else {
      if (goal.current_value <= goal.target_value) {
        return 100 + ((goal.target_value - goal.current_value) / goal.target_value) * 100;
      } else {
        return Math.max(0, (goal.target_value / goal.current_value) * 100);
      }
    }
  } else {
    return goal.target_value > 0 
      ? (goal.current_value / goal.target_value) * 100
      : 0;
  }
}

function GoalCard({
  goal,
  allGoals,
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
  getBonusPercentage,
}: GoalCardProps) {
  const [bonusTiersOpen, setBonusTiersOpen] = useState(false);
  
  const progress = calculateGoalProgress(goal);
  const isWeighted = goal.goal_type === "weighted";
  const isQuarterly = goal.period_type === "trimestral";
  const hasBonus = (goal.bonus_value ?? 0) > 0;

  // For weighted goals: find all weighted goals in same period and calculate shared bonus
  const weightedGoalsInPeriod = allGoals
    .filter(g => g.goal_type === "weighted" && g.period_reference === goal.period_reference)
    .sort((a, b) => (a.goal_order ?? 999) - (b.goal_order ?? 999));
  
  // The first weighted goal by goal_order shows the consolidated bonus
  const isFirstWeightedInPeriod = isWeighted && weightedGoalsInPeriod.length > 0 && weightedGoalsInPeriod[0].id === goal.id;
  
  // Calculate weighted average and shared bonus for weighted goals
  let weightedBonusInfo = { totalBonus: 0, weightedProgress: 0, calculatedBonus: 0, bonusPct: 0 };
  if (isWeighted && weightedGoalsInPeriod.length > 0) {
    const totalWeight = weightedGoalsInPeriod.reduce((acc, g) => acc + g.weight, 0);
    const weightedProgress = weightedGoalsInPeriod.reduce((acc, g) => {
      const gProgress = calculateGoalProgress(g);
      return acc + (gProgress * (g.weight / (totalWeight || 1)));
    }, 0);
    const totalBonus = weightedGoalsInPeriod.reduce((acc, g) => acc + (g.bonus_value ?? 0), 0);
    const bonusPctInfo = getBonusPercentage(weightedProgress, goal.custom_bonus_tiers);
    const calculatedBonus = (totalBonus * bonusPctInfo.pct) / 100;
    
    weightedBonusInfo = { totalBonus, weightedProgress, calculatedBonus, bonusPct: bonusPctInfo.pct };
  }

  const isEditing = editingId === goal.id;
  const progressFlag = getProgressFlag(Math.min(progress, 100)); // Flag still caps at 100%
  const bonusInfo = getBonusPercentage(progress, goal.custom_bonus_tiers);
  
  // Check if blocked by another goal
  const blockingGoal = goal.blocked_by_goal_id ? allGoals.find(g => g.id === goal.blocked_by_goal_id) : null;
  const isBlocked = blockingGoal ? calculateGoalProgress(blockingGoal) < 100 : false;
  
  // For individual/quarterly goals, calculate bonus per goal
  // If only_counts_after_100, bonus is 0 until progress >= 100%
  const meetsThreshold = goal.only_counts_after_100 ? progress >= 100 : true;
  const calculatedBonus = hasBonus && !isWeighted && meetsThreshold && !isBlocked
    ? isQuarterly 
      ? (goal.bonus_value ?? 0) 
      : goal.bonus_type === "cheio"
        ? (progress >= 100 ? (goal.bonus_value ?? 0) : 0)
        : ((goal.bonus_value ?? 0) * bonusInfo.pct) / 100 
    : 0;

  return (
    <Card className={`hover:shadow-md transition-shadow ${isQuarterly ? 'bg-purple-500/5 border-purple-500/20 ring-1 ring-purple-500/10' : ''}`}>
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <CardTitle className="text-base">{goal.title}</CardTitle>
              {getStatusBadge(goal.status)}
              {/* Goal Type Badge */}
              {/* Period Type Badge */}
              {isQuarterly ? (
                <Badge className="text-xs flex items-center gap-1 bg-purple-500/10 text-purple-600 border-purple-500/20 hover:bg-purple-500/20">
                  <CalendarDays className="h-3 w-3" />
                  Trimestral
                </Badge>
              ) : (
                <Badge className="text-xs flex items-center gap-1 bg-blue-500/10 text-blue-600 border-blue-500/20 hover:bg-blue-500/20">
                  <Calendar className="h-3 w-3" />
                  Mensal
                </Badge>
              )}
              {goal.goal_type === "weighted" ? (
                <Badge variant="secondary" className="text-xs flex items-center gap-1">
                  <Users className="h-3 w-3" />
                  Peso {goal.weight}%
                </Badge>
              ) : (
                <Badge variant="outline" className="text-xs flex items-center gap-1 bg-primary/5">
                  <User className="h-3 w-3" />
                  Individual
                </Badge>
              )}
              <div 
                className={`flex items-center gap-1 px-2 py-0.5 rounded-full ${progressFlag.bg}`}
                title={progressFlag.tooltip}
              >
                <Flag className={`h-3 w-3 ${progressFlag.color}`} />
                <span className={`text-xs font-medium ${progressFlag.color}`}>
                  {progressFlag.label}
                </span>
              </div>
              {goal.counts_for_flag && (
                <Badge className="text-xs flex items-center gap-1 bg-indigo-500/10 text-indigo-600 border-indigo-500/20">
                  <Flag className="h-3 w-3" />
                  Primária
                </Badge>
              )}
              {goal.goal_order && goal.goal_order > 1 && (
                <Badge variant="outline" className="text-xs">
                  Meta {goal.goal_order}
                </Badge>
              )}
              {goal.bonus_type === "cheio" && (
                <Badge className="text-xs bg-amber-500/10 text-amber-600 border-amber-500/20">
                  Valor Cheio
                </Badge>
              )}
              {goal.only_counts_after_100 && (
                <Badge className="text-xs bg-orange-500/10 text-orange-600 border-orange-500/20">
                  Só após 100%
                </Badge>
              )}
              {goal.custom_bonus_tiers && (
                <Badge className="text-xs bg-blue-500/10 text-blue-600 border-blue-500/20">
                  Tabela personalizada
                </Badge>
              )}
              {goal.blocked_by_goal_id && (() => {
                const blockingGoal = allGoals.find(g => g.id === goal.blocked_by_goal_id);
                const blockingMet = blockingGoal ? calculateGoalProgress(blockingGoal) >= 100 : true;
                return (
                  <Badge className={`text-xs flex items-center gap-1 ${blockingMet ? 'bg-green-500/10 text-green-600 border-green-500/20' : 'bg-red-500/10 text-red-600 border-red-500/20'}`}>
                    <Lock className="h-3 w-3" />
                    {blockingMet ? 'Desbloqueada' : `Trava: ${blockingGoal?.title || 'Meta'}`}
                  </Badge>
                );
              })()}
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
          <span className="flex items-center gap-1">
            {goal.direction === "lower_is_better" ? (
              <TrendingDown className="h-3 w-3 text-orange-500" />
            ) : (
              <TrendingUp className="h-3 w-3 text-green-500" />
            )}
            <span className="text-xs">
              {goal.direction === "lower_is_better" ? "Menos é melhor" : "Mais é melhor"}
            </span>
          </span>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="font-medium">Progresso</span>
            <span>{goal.bonus_type === "cheio" ? Math.min(progress, 100).toFixed(0) : progress.toFixed(0)}%</span>
          </div>
          <Progress value={Math.min(progress, 100)} className="h-2" />
          
          <div className="flex items-center justify-between">
            {isEditing ? (
              <div className="flex items-center gap-2 flex-1">
                {goal.value_type === "time" ? (
                  <TimeInput
                    value={editValue}
                    onChange={onEditValueChange}
                    compact
                  />
                ) : (
                  <>
                    {goal.value_type === "currency" && (
                      <span className="text-sm text-muted-foreground">R$</span>
                    )}
                    <Input 
                      type="number"
                      value={editValue === 0 ? "" : editValue}
                      onChange={(e) => onEditValueChange(e.target.value === "" ? 0 : parseFloat(e.target.value))}
                      className="w-24 h-8"
                      min={0}
                      step={goal.value_type === "currency" ? "0.01" : "1"}
                    />
                    {goal.value_type === "percentage" && (
                      <span className="text-sm text-muted-foreground">%</span>
                    )}
                  </>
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
                  <span className="text-muted-foreground"> / </span>
                  <span className={isQuarterly 
                    ? "px-2 py-0.5 rounded bg-purple-500/15 text-purple-600 font-medium" 
                    : "text-muted-foreground"
                  }>
                    {formatValue(goal.target_value, goal.value_type)}
                  </span>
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

        {/* Bonus Section */}
        {(hasBonus || (isWeighted && weightedBonusInfo.totalBonus > 0)) && (() => {
          // For weighted goals, use the weighted progress for color determination
          const progressForColor = isWeighted ? weightedBonusInfo.weightedProgress : progress;
          
          // Determine bonus section colors based on progress
          const getBonusSectionColors = () => {
            if (progressForColor >= 100) {
              return {
                bg: "bg-gradient-to-r from-green-500/10 to-emerald-500/10",
                border: "border-green-500/20",
                icon: "text-green-600",
                value: "text-green-600"
              };
            } else if (progressForColor >= 70) {
              return {
                bg: "bg-gradient-to-r from-yellow-500/10 to-amber-500/10",
                border: "border-yellow-500/20",
                icon: "text-yellow-600",
                value: "text-yellow-600"
              };
            } else {
              return {
                bg: "bg-gradient-to-r from-red-500/10 to-orange-500/10",
                border: "border-red-500/20",
                icon: "text-red-600",
                value: "text-red-600"
              };
            }
          };
          
          const bonusColors = getBonusSectionColors();
          
           // Get current tier for highlighting (use weighted progress for weighted goals)
           const tierProgress = isWeighted ? weightedBonusInfo.weightedProgress : progress;
           const goalBonusTiers = tiersToDisplayFormat(goal.custom_bonus_tiers);
           const currentTierIndex = goalBonusTiers.findIndex(
             tier => tierProgress >= tier.min && tierProgress < tier.max + 1
           );
          
          return (
            <div className={`${bonusColors.bg} rounded-lg border ${bonusColors.border} overflow-hidden`}>
              <div className="p-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <DollarSign className={`h-4 w-4 ${bonusColors.icon}`} />
                    <span className="text-sm font-medium">Bonificação</span>
                  </div>
                  <div className="text-right">
                    {isQuarterly ? (
                      <>
                        <span className={`text-sm font-bold ${bonusColors.value}`}>
                          {(goal.bonus_value ?? 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                        </span>
                        <p className="text-xs text-muted-foreground">Valor cheio (trimestral)</p>
                      </>
                    ) : goal.bonus_type === "cheio" ? (
                      // Valor cheio has priority - ignores weighted logic
                      <>
                        <span className={`text-sm font-bold ${bonusColors.value}`}>
                          {(progress >= 100 ? (goal.bonus_value ?? 0) : 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                        </span>
                        <p className="text-xs text-muted-foreground">
                          {progress >= 100 ? "100% (meta atingida)" : "0% (não atingiu)"}
                        </p>
                      </>
                    ) : isWeighted ? (
                      isFirstWeightedInPeriod ? (
                        // First weighted goal shows the consolidated bonus info
                        <>
                          <div className="flex items-center gap-2 justify-end">
                            <span className={`text-xs font-medium px-2 py-0.5 rounded-full bg-background ${getBonusPercentage(weightedBonusInfo.weightedProgress, goal.custom_bonus_tiers).color}`}>
                              {weightedBonusInfo.bonusPct}% do valor
                            </span>
                            <span className={`text-sm font-bold ${bonusColors.value}`}>
                              {weightedBonusInfo.calculatedBonus.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                            </span>
                          </div>
                          <p className="text-xs text-muted-foreground mt-1">
                            Bônus compartilhado ({weightedGoalsInPeriod.length} metas) • Média: {weightedBonusInfo.weightedProgress.toFixed(0)}%
                          </p>
                          <p className="text-xs text-muted-foreground">
                            Total: {weightedBonusInfo.totalBonus.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                          </p>
                        </>
                      ) : (
                        // Other weighted goals show they're part of shared bonus
                        <>
                          <span className="text-sm text-muted-foreground italic">
                            Bônus compartilhado
                          </span>
                          <p className="text-xs text-muted-foreground">
                            Peso {goal.weight}% • Ver primeira meta
                          </p>
                        </>
                      )
                    ) : (
                      <>
                        <div className="flex items-center gap-2">
                          <span className={`text-xs font-medium px-2 py-0.5 rounded-full bg-background ${bonusInfo.color}`}>
                            {bonusInfo.label} do valor
                          </span>
                          <span className={`text-sm font-bold ${bonusColors.value}`}>
                            {calculatedBonus.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                          </span>
                        </div>
                        <span className="text-xs text-muted-foreground">
                          de {(goal.bonus_value ?? 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                        </span>
                      </>
                    )}
                  </div>
                </div>
              </div>
              
              {/* Expandable Bonus Tiers - only for non-quarterly goals */}
              {!isQuarterly && (
                <Collapsible open={bonusTiersOpen} onOpenChange={setBonusTiersOpen}>
                  <CollapsibleTrigger asChild>
                    <button className="w-full flex items-center justify-center gap-2 py-2 text-xs text-muted-foreground hover:bg-background/50 transition-colors border-t border-dashed border-current/20">
                      <Info className="h-3 w-3" />
                      <span>Ver tabela de bonificação</span>
                      {bonusTiersOpen ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                    </button>
                  </CollapsibleTrigger>
                  <CollapsibleContent>
                    <div className="px-3 pb-3">
                      <div className="bg-background/60 rounded-md overflow-hidden">
                        <table className="w-full text-xs">
                          <thead>
                            <tr className="border-b border-border/50">
                              <th className="text-left py-2 px-3 font-medium text-muted-foreground">Atingimento</th>
                              <th className="text-right py-2 px-3 font-medium text-muted-foreground">Bonificação</th>
                              <th className="text-right py-2 px-3 font-medium text-muted-foreground">Valor</th>
                            </tr>
                          </thead>
                        <tbody>
                          {goalBonusTiers.map((tier, index) => {
                            const isCurrentTier = index === currentTierIndex;
                            // For weighted goals, use total bonus; for individual, use goal bonus
                            const bonusBase = isWeighted ? weightedBonusInfo.totalBonus : (goal.bonus_value ?? 0);
                            const tierValue = (bonusBase * tier.bonusPct) / 100;
                            return (
                              <tr 
                                key={tier.range}
                                className={`border-b border-border/30 last:border-0 transition-colors ${
                                  isCurrentTier 
                                    ? 'bg-primary/10 font-semibold' 
                                    : 'hover:bg-muted/30'
                                }`}
                              >
                                <td className={`py-2 px-3 ${isCurrentTier ? 'text-primary' : ''}`}>
                                  {isCurrentTier && <span className="mr-1">→</span>}
                                  {tier.range}
                                </td>
                                <td className={`text-right py-2 px-3 ${isCurrentTier ? 'text-primary' : ''}`}>
                                  {tier.bonus}
                                </td>
                                <td className={`text-right py-2 px-3 ${isCurrentTier ? 'text-primary font-bold' : 'text-muted-foreground'}`}>
                                  {tierValue.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </CollapsibleContent>
              </Collapsible>
              )}
            </div>
          );
        })()}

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
