import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PDIGoalsList } from "./PDIGoalsList";
import { PDICreateGoalDialog } from "./PDICreateGoalDialog";
import { PDIManagersManager } from "./PDIManagersManager";
import { PDIEmployeesManager } from "./PDIEmployeesManager";
import { Button } from "@/components/ui/button";
import { Plus, Users, Target, BarChart3, DollarSign, ChevronDown, ChevronUp, Flag, Filter, Calendar, User, CalendarDays } from "lucide-react";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Progress } from "@/components/ui/progress";

interface PDIManagerDashboardProps {
  isAdmin: boolean;
  userId: string;
  userEmail: string;
}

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
  target_value: number;
  current_value: number;
  weight: number;
  status: string;
  manager_notes: string | null;
  bonus_value?: number;
  bonus_type?: string;
  goal_order?: number;
  counts_for_flag?: boolean;
  direction?: string;
  created_at: string;
  updated_at: string;
}

interface Employee {
  id: string;
  user_id: string;
  email: string;
  name: string | null;
  role: string | null;
  department: string | null;
}

// Bonus tiers calculation
const getBonusPercentage = (progress: number, isQuarterly: boolean, bonusType?: string) => {
  // If bonus_type is "cheio", return 100% if goal is met, 0% otherwise
  if (bonusType === "cheio") {
    return progress >= 100 ? 100 : 0;
  }
  // Quarterly goals: 100% bonus only if goal is achieved, 0% otherwise
  if (isQuarterly) {
    return progress >= 100 ? 100 : 0;
  }
  if (progress >= 200) return 200;
  if (progress >= 150) return 150;
  if (progress >= 120) return 120;
  if (progress >= 100) return 100;
  if (progress >= 86) return 80;
  if (progress >= 71) return 50;
  return 0;
};

// Calculate employee flag status based on weighted average of primary goals
const getFlagStatus = (progress: number) => {
  if (progress >= 100) return "green" as const;
  if (progress >= 71) return "yellow" as const;
  return "red" as const;
};

const calculateEmployeeFlag = (employeeGoals: Goal[]) => {
  const flagGoals = employeeGoals.filter(g => g.counts_for_flag);
  
  if (flagGoals.length === 0) {
    return { status: "none" as const, progress: 0 };
  }
  
  if (flagGoals.length === 1) {
    const progress = calculateProgress(flagGoals[0]);
    return { 
      status: getFlagStatus(progress), 
      progress 
    };
  }
  
  // Multiple flag goals: weighted average based on weight field
  const totalWeight = flagGoals.reduce((acc, g) => acc + g.weight, 0);
  const weightedProgress = flagGoals.reduce((acc, g) => {
    const progress = calculateProgress(g);
    return acc + (progress * (g.weight / totalWeight));
  }, 0);
  
  return { 
    status: getFlagStatus(weightedProgress), 
    progress: weightedProgress 
  };
};

// Calculate goal progress
const calculateProgress = (goal: Goal) => {
  const isLowerBetter = goal.direction === "lower_is_better";
  
  if (isLowerBetter) {
    if (goal.target_value === 0) {
      return goal.current_value === 0 ? 100 : 0;
    }
    if (goal.current_value <= goal.target_value) {
      return 100 + ((goal.target_value - goal.current_value) / goal.target_value) * 100;
    }
    return Math.max(0, (goal.target_value / goal.current_value) * 100);
  }
  
  return goal.target_value > 0 
    ? (goal.current_value / goal.target_value) * 100
    : 0;
};

const formatPeriodLabel = (period: string, periodType: string) => {
  if (periodType === "trimestral") return period;
  const [year, month] = period.split("-");
  const months = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
  return `${months[parseInt(month) - 1]}/${year}`;
};

export function PDIManagerDashboard({ isAdmin, userId, userEmail }: PDIManagerDashboardProps) {
  const { toast } = useToast();
  const [goals, setGoals] = useState<Goal[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [selectedPeriodType, setSelectedPeriodType] = useState<string>("all");
  const [selectedPeriod, setSelectedPeriod] = useState<string>("all");
  const [selectedEmployee, setSelectedEmployee] = useState<string>("all");
  const [bonusSummaryOpen, setBonusSummaryOpen] = useState(true);
  const [expandedEmployees, setExpandedEmployees] = useState<Set<string>>(new Set());

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [goalsRes, employeesRes] = await Promise.all([
        supabase.from("pdi_goals").select("*").order("created_at", { ascending: false }),
        supabase.from("pdi_employees").select("*").eq("is_active", true).order("name"),
      ]);

      if (goalsRes.error) throw goalsRes.error;
      if (employeesRes.error) throw employeesRes.error;

      setGoals(goalsRes.data || []);
      setEmployees(employeesRes.data || []);
    } catch (error) {
      console.error("Error loading data:", error);
      toast({
        title: "Erro",
        description: "Erro ao carregar dados",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  // Get unique periods
  const periods = [...new Set(goals.map(g => g.period_reference))].sort().reverse();

  // Filter goals
  const filteredGoals = goals.filter(goal => {
    if (selectedPeriodType !== "all" && goal.period_type !== selectedPeriodType) return false;
    if (selectedPeriod !== "all" && goal.period_reference !== selectedPeriod) return false;
    if (selectedEmployee !== "all" && goal.employee_id !== selectedEmployee) return false;
    return true;
  });

  // Calculate stats
  const uniqueEmployees = [...new Set(filteredGoals.map(g => g.employee_email))].length;
  const completedGoals = filteredGoals.filter(g => g.status === "concluida").length;
  const inProgressGoals = filteredGoals.filter(g => g.status === "em_andamento").length;
  const averageProgress = filteredGoals.length > 0
    ? filteredGoals.reduce((acc, g) => acc + (g.target_value > 0 ? (g.current_value / g.target_value) * 100 : 0), 0) / filteredGoals.length
    : 0;

  // Calculate bonus summary per employee
  const bonusSummaryByEmployee = employees.map(employee => {
    const employeeGoals = filteredGoals.filter(g => g.employee_id === employee.id);
    
    let totalPotentialBonus = 0;
    let totalCurrentBonus = 0;
    let goalsWithBonus = 0;
    
    // Group goals by period and type for weighted calculation
    const goalsByPeriod: Record<string, Goal[]> = {};
    employeeGoals.forEach(goal => {
      const key = goal.period_reference;
      if (!goalsByPeriod[key]) goalsByPeriod[key] = [];
      goalsByPeriod[key].push(goal);
    });

    // Monthly breakdown data
    const monthlyBreakdown: { period: string; periodType: string; currentBonus: number; potentialBonus: number; flagStatus: "green" | "yellow" | "red" | "none"; flagProgress: number }[] = [];

    // Process each period
    Object.entries(goalsByPeriod).forEach(([periodKey, periodGoals]) => {
      let periodCurrentBonus = 0;
      let periodPotentialBonus = 0;

      const weightedGoals = periodGoals.filter(g => g.goal_type === "weighted" && (g.bonus_value ?? 0) > 0);
      const individualGoals = periodGoals.filter(g => g.goal_type !== "weighted" && (g.bonus_value ?? 0) > 0);

      // For weighted goals: calculate weighted average progress, apply bonus once per period
      if (weightedGoals.length > 0) {
        const totalWeight = weightedGoals.reduce((acc, g) => acc + g.weight, 0);
        const weightedProgress = weightedGoals.reduce((acc, g) => {
          const progress = calculateProgress(g);
          return acc + (progress * (g.weight / totalWeight));
        }, 0);
        
        const periodBonusTotal = weightedGoals.reduce((acc, g) => acc + (g.bonus_value ?? 0), 0);
        totalPotentialBonus += periodBonusTotal;
        periodPotentialBonus += periodBonusTotal;
        goalsWithBonus += weightedGoals.length;
        
        const bonusType = weightedGoals[0].bonus_type;
        const isQuarterly = weightedGoals[0].period_type === "trimestral";
        const bonusPct = getBonusPercentage(weightedProgress, isQuarterly, bonusType);
        const bonus = (periodBonusTotal * bonusPct) / 100;
        totalCurrentBonus += bonus;
        periodCurrentBonus += bonus;
      }

      // For individual goals: calculate bonus per goal as before
      individualGoals.forEach(goal => {
        const bonusValue = goal.bonus_value ?? 0;
        goalsWithBonus++;
        totalPotentialBonus += bonusValue;
        periodPotentialBonus += bonusValue;
        
        const progress = calculateProgress(goal);
        const isQuarterly = goal.period_type === "trimestral";
        const bonusPct = getBonusPercentage(progress, isQuarterly, goal.bonus_type);
        const bonus = (bonusValue * bonusPct) / 100;
        totalCurrentBonus += bonus;
        periodCurrentBonus += bonus;
      });

      // Flag for this period
      const periodFlagInfo = calculateEmployeeFlag(periodGoals);
      const periodType = periodGoals[0]?.period_type || "mensal";

      monthlyBreakdown.push({
        period: periodKey,
        periodType,
        currentBonus: periodCurrentBonus,
        potentialBonus: periodPotentialBonus,
        flagStatus: periodFlagInfo.status,
        flagProgress: periodFlagInfo.progress,
      });
    });

    // Sort monthly breakdown
    monthlyBreakdown.sort((a, b) => a.period.localeCompare(b.period));

    const avgProgress = employeeGoals.length > 0
      ? employeeGoals.reduce((acc, g) => acc + calculateProgress(g), 0) / employeeGoals.length
      : 0;

    // Calculate flag status
    const flagInfo = calculateEmployeeFlag(employeeGoals);

    return {
      employee,
      goalsCount: employeeGoals.length,
      goalsWithBonus,
      totalPotentialBonus,
      totalCurrentBonus,
      avgProgress,
      achievementRate: totalPotentialBonus > 0 ? (totalCurrentBonus / totalPotentialBonus) * 100 : 0,
      flagStatus: flagInfo.status,
      flagProgress: flagInfo.progress,
      monthlyBreakdown,
    };
  }).filter(s => s.goalsCount > 0).sort((a, b) => b.totalCurrentBonus - a.totalCurrentBonus);

  // Totals
  const totalPotentialBonus = bonusSummaryByEmployee.reduce((acc, s) => acc + s.totalPotentialBonus, 0);
  const totalCurrentBonus = bonusSummaryByEmployee.reduce((acc, s) => acc + s.totalCurrentBonus, 0);

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <Users className="h-4 w-4" />
              Colaboradores
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{employees.length}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <Target className="h-4 w-4" />
              Total de Metas
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{filteredGoals.length}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <BarChart3 className="h-4 w-4" />
              Progresso Médio
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{averageProgress.toFixed(0)}%</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Concluídas
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-green-600">{completedGoals}</p>
            <p className="text-xs text-muted-foreground">{inProgressGoals} em andamento</p>
          </CardContent>
        </Card>
      </div>

      {/* Bonus Summary Section */}
      {bonusSummaryByEmployee.length > 0 && (
        <Collapsible open={bonusSummaryOpen} onOpenChange={setBonusSummaryOpen}>
          <Card>
            <CollapsibleTrigger asChild>
              <CardHeader className="cursor-pointer hover:bg-muted/50 transition-colors">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base flex items-center gap-2">
                    <DollarSign className="h-5 w-5 text-green-600" />
                    Resumo de Bonificações por Colaborador
                  </CardTitle>
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <p className="text-sm text-muted-foreground">Total Atual</p>
                      <p className="text-lg font-bold text-green-600">
                        {totalCurrentBonus.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm text-muted-foreground">Potencial</p>
                      <p className="text-lg font-bold">
                        {totalPotentialBonus.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                      </p>
                    </div>
                    {bonusSummaryOpen ? <ChevronUp className="h-5 w-5" /> : <ChevronDown className="h-5 w-5" />}
                  </div>
                </div>
              </CardHeader>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <CardContent className="pt-0">
                <div className="space-y-3">
                  {bonusSummaryByEmployee.map(({ employee, goalsCount, goalsWithBonus, totalPotentialBonus, totalCurrentBonus, avgProgress, achievementRate, flagStatus, flagProgress, monthlyBreakdown }) => {
                    const isExpanded = expandedEmployees.has(employee.id);
                    const toggleExpanded = () => {
                      setExpandedEmployees(prev => {
                        const next = new Set(prev);
                        if (next.has(employee.id)) next.delete(employee.id);
                        else next.add(employee.id);
                        return next;
                      });
                    };
                    return (
                    <div 
                      key={employee.id} 
                      className="bg-muted/30 rounded-lg border hover:bg-muted/50 transition-colors"
                    >
                      <div 
                        className="p-4 cursor-pointer flex items-start justify-between gap-4"
                        onClick={toggleExpanded}
                      >
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            {flagStatus !== "none" && (
                              <div 
                                className={`flex items-center gap-1 px-2 py-0.5 rounded-full ${
                                  flagStatus === "green" ? "bg-green-500/10" : 
                                  flagStatus === "yellow" ? "bg-yellow-500/10" : "bg-red-500/10"
                                }`}
                                title={`Flag: ${flagProgress.toFixed(0)}% das metas primárias`}
                              >
                                <Flag className={`h-3 w-3 ${
                                  flagStatus === "green" ? "text-green-500" : 
                                  flagStatus === "yellow" ? "text-yellow-500" : "text-red-500"
                                }`} />
                              </div>
                            )}
                            <p className="font-semibold truncate">{employee.name || employee.email}</p>
                            {employee.role && (
                              <span className="text-xs text-muted-foreground">({employee.role})</span>
                            )}
                            {isExpanded ? <ChevronUp className="h-4 w-4 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 text-muted-foreground" />}
                          </div>
                          <p className="text-xs text-muted-foreground mt-1">
                            {goalsCount} meta{goalsCount !== 1 ? 's' : ''} • {goalsWithBonus} com bonificação
                            {flagStatus !== "none" && (
                              <span className={`ml-2 ${
                                flagStatus === "green" ? "text-green-600" : 
                                flagStatus === "yellow" ? "text-yellow-600" : "text-red-600"
                              }`}>
                                • Flag: {flagProgress.toFixed(0)}%
                              </span>
                            )}
                          </p>
                          <div className="flex items-center gap-2 mt-2">
                            <Progress value={Math.min(avgProgress, 100)} className="h-2 flex-1" />
                            <span className="text-xs font-medium w-12 text-right">{avgProgress.toFixed(0)}%</span>
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-lg font-bold text-green-600">
                            {totalCurrentBonus.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            de {totalPotentialBonus.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                          </p>
                          <p className={`text-xs font-medium mt-1 ${
                            achievementRate >= 100 ? 'text-green-600' : 
                            achievementRate >= 70 ? 'text-yellow-600' : 'text-red-600'
                          }`}>
                            {achievementRate.toFixed(0)}% do potencial
                          </p>
                        </div>
                      </div>
                      {isExpanded && monthlyBreakdown.length > 0 && (
                        <div className="px-4 pb-4 pt-0 border-t border-border/50">
                          <div className="grid gap-2 mt-3">
                            {monthlyBreakdown.map((mb) => (
                              <div key={mb.period} className="flex items-center justify-between gap-3 text-sm py-1.5 px-3 rounded bg-background/50">
                                <div className="flex items-center gap-2 min-w-0">
                                  <CalendarDays className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                                  <span className="font-medium text-xs">
                                    {formatPeriodLabel(mb.period, mb.periodType)}
                                  </span>
                                  {mb.flagStatus !== "none" && (
                                    <div className={`flex items-center gap-1 px-1.5 py-0.5 rounded-full ${
                                      mb.flagStatus === "green" ? "bg-green-500/10" : 
                                      mb.flagStatus === "yellow" ? "bg-yellow-500/10" : "bg-red-500/10"
                                    }`}>
                                      <Flag className={`h-2.5 w-2.5 ${
                                        mb.flagStatus === "green" ? "text-green-500" : 
                                        mb.flagStatus === "yellow" ? "text-yellow-500" : "text-red-500"
                                      }`} />
                                      <span className={`text-[10px] font-medium ${
                                        mb.flagStatus === "green" ? "text-green-600" : 
                                        mb.flagStatus === "yellow" ? "text-yellow-600" : "text-red-600"
                                      }`}>
                                        {mb.flagProgress.toFixed(0)}%
                                      </span>
                                    </div>
                                  )}
                                </div>
                                <div className="flex items-center gap-3 shrink-0">
                                  <span className="text-xs font-bold text-green-600">
                                    {mb.currentBonus.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                                  </span>
                                  <span className="text-[10px] text-muted-foreground">
                                    / {mb.potentialBonus.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                                  </span>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  );})}
                </div>
              </CardContent>
            </CollapsibleContent>
          </Card>
        </Collapsible>
      )}

      <Tabs defaultValue="goals" className="w-full">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
          <TabsList>
            <TabsTrigger value="goals">Metas</TabsTrigger>
            <TabsTrigger value="employees">Colaboradores</TabsTrigger>
            {isAdmin && <TabsTrigger value="managers">Gestores</TabsTrigger>}
          </TabsList>

          <Card className="p-3 bg-muted/30 border-dashed">
            <div className="flex items-center gap-2 mb-2">
              <Filter className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm font-medium text-muted-foreground">Filtros</span>
            </div>
            <div className="flex items-end gap-4 flex-wrap">
              <div className="flex flex-col gap-1.5">
                <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1">
                  <User className="h-3 w-3" />
                  Colaborador
                </Label>
                <Select value={selectedEmployee} onValueChange={setSelectedEmployee}>
                  <SelectTrigger className="w-48 bg-background">
                    <SelectValue placeholder="Selecione..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos os colaboradores</SelectItem>
                    {employees.map(emp => (
                      <SelectItem key={emp.id} value={emp.id}>
                        {emp.name || emp.email}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="flex flex-col gap-1.5">
                <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1">
                  <Target className="h-3 w-3" />
                  Tipo de Meta
                </Label>
                <Select value={selectedPeriodType} onValueChange={setSelectedPeriodType}>
                  <SelectTrigger className="w-36 bg-background">
                    <SelectValue placeholder="Selecione..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos</SelectItem>
                    <SelectItem value="mensal">Mensal</SelectItem>
                    <SelectItem value="trimestral">Trimestral</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex flex-col gap-1.5">
                <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1">
                  <Calendar className="h-3 w-3" />
                  Período
                </Label>
                <Select value={selectedPeriod} onValueChange={setSelectedPeriod}>
                  <SelectTrigger className="w-36 bg-background">
                    <SelectValue placeholder="Selecione..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos</SelectItem>
                    {periods.map(period => (
                      <SelectItem key={period} value={period}>{period}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <Button onClick={() => setCreateDialogOpen(true)} className="ml-auto">
                <Plus className="h-4 w-4 mr-2" />
                Nova Meta
              </Button>
            </div>
          </Card>
        </div>

        <TabsContent value="goals">
          <PDIGoalsList 
            goals={filteredGoals} 
            employees={employees}
            loading={loading} 
            onRefresh={loadData}
            isManager={true}
            userId={userId}
          />
        </TabsContent>

        <TabsContent value="employees">
          <PDIEmployeesManager />
        </TabsContent>

        {isAdmin && (
          <TabsContent value="managers">
            <PDIManagersManager />
          </TabsContent>
        )}
      </Tabs>

      <PDICreateGoalDialog 
        open={createDialogOpen}
        onOpenChange={setCreateDialogOpen}
        onSuccess={loadData}
        userId={userId}
        employees={employees}
      />
    </div>
  );
}
