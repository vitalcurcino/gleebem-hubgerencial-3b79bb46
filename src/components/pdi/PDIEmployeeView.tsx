import { useState, useEffect } from "react";
import { supabase } from "../../integrations/supabase/client";
import { useToast } from "../../hooks/use-toast";
import { PDIGoalsList } from "./PDIGoalsList";
import { getBonusPctFromTiers } from "./BonusTiersEditor";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { Target, TrendingUp, CheckCircle2, DollarSign, ChevronDown, ChevronUp, Filter, Flag, Award } from "lucide-react";
import { Progress } from "../ui/progress";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "../ui/collapsible";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select";
import { Badge } from "../ui/badge";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "../ui/chart";
import { RadialBarChart, RadialBar, ResponsiveContainer, PolarAngleAxis, PieChart, Pie, Cell, Legend } from "recharts";

interface PDIEmployeeViewProps {
  userEmail: string;
  userId: string;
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
  direction?: string;
  counts_for_flag?: boolean;
  only_counts_after_100?: boolean;
  custom_bonus_tiers?: any;
  blocked_by_goal_id?: string | null;
  created_at: string;
  updated_at: string;
}

// Calculate goal progress
const calculateProgress = (goal: Goal) => {
  const isLowerBetter = goal.direction === "lower_is_better";
  
  if (isLowerBetter) {
    if (goal.current_value === 0) return 0;
    if (goal.target_value === 0) return 0;
    if (goal.current_value <= goal.target_value) {
      return 100 + ((goal.target_value - goal.current_value) / goal.target_value) * 100;
    }
    return Math.max(0, (goal.target_value / goal.current_value) * 100);
  }
  
  return goal.target_value > 0 
    ? (goal.current_value / goal.target_value) * 100
    : 0;
};

// Format period reference for display
const formatPeriodReference = (ref: string, type: string) => {
  if (type === "mensal") {
    const [year, month] = ref.split("-");
    const monthNames = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
    return `${monthNames[parseInt(month) - 1]}/${year}`;
  }
  if (type === "trimestral") {
    const [year, quarter] = ref.split("-Q");
    return `${quarter}Ã‚Âº Tri/${year}`;
  }
  return ref;
};

export function PDIEmployeeView({ userEmail, userId }: PDIEmployeeViewProps) {
  const { toast } = useToast();
  const [goals, setGoals] = useState<Goal[]>([]);
  const [loading, setLoading] = useState(true);
  const [bonusSummaryOpen, setBonusSummaryOpen] = useState(true);
  const [selectedPeriodType, setSelectedPeriodType] = useState<string>("all");
  const [selectedPeriod, setSelectedPeriod] = useState<string>("all");

  useEffect(() => {
    loadGoals();
  }, [userEmail]);

  const loadGoals = async () => {
    try {
      const { data, error } = await supabase
        .from("pdi_goals")
        .select("*")
        .eq("employee_email", userEmail.toLowerCase())
        .order("created_at", { ascending: false });

      if (error) throw error;
      setGoals(data || []);
    } catch (error) {
      console.error("Error loading goals:", error);
      toast({
        title: "Erro",
        description: "Erro ao carregar suas metas",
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
    return true;
  });

  // Calculate stats from filtered goals
  const totalGoals = filteredGoals.length;
  const completedGoals = filteredGoals.filter(g => g.status === "concluida").length;
  const inProgressGoals = filteredGoals.filter(g => g.status === "em_andamento").length;
  const pendingGoals = filteredGoals.filter(g => g.status === "pendente").length;
  const overallProgress = totalGoals > 0
    ? filteredGoals.reduce((acc, g) => acc + calculateProgress(g), 0) / totalGoals
    : 0;

  // Calculate flag status based on weighted average of primary goals
  const getFlagStatus = (progress: number) => {
    if (progress >= 100) return "green" as const;
    if (progress >= 71) return "yellow" as const;
    return "red" as const;
  };

  const calculateFlagStatus = () => {
    const flagGoals = filteredGoals.filter(g => g.counts_for_flag);
    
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

  const flagInfo = calculateFlagStatus();

  // Chart data for goal status distribution
  const statusChartData = [
    { name: "ConcluÃƒÂ­das", value: completedGoals, color: "#0966ff" },
    { name: "Em Andamento", value: inProgressGoals, color: "#3b82f6" },
    { name: "Pendentes", value: pendingGoals, color: "#94a3b8" },
  ].filter(d => d.value > 0);

  // Calculate bonus summary with period breakdown
  const calculateBonusSummary = () => {
    let totalPotentialBonus = 0;
    let totalCurrentBonus = 0;
    const periodBreakdown: {
      period: string;
      periodType: string;
      goals: Goal[];
      potentialBonus: number;
      currentBonus: number;
    }[] = [];
    
    // Group goals by period
    const goalsByPeriod: Record<string, Goal[]> = {};
    filteredGoals.forEach(goal => {
      const key = goal.period_reference;
      if (!goalsByPeriod[key]) goalsByPeriod[key] = [];
      goalsByPeriod[key].push(goal);
    });

    // Process each period
    Object.entries(goalsByPeriod).forEach(([period, periodGoals]) => {
      let periodPotential = 0;
      let periodCurrent = 0;
      
      const weightedGoals = periodGoals.filter(g => g.goal_type === "weighted" && (g.bonus_value ?? 0) > 0);
      const individualGoals = periodGoals.filter(g => g.goal_type !== "weighted" && (g.bonus_value ?? 0) > 0);

      // For weighted goals
      if (weightedGoals.length > 0) {
        const totalWeight = weightedGoals.reduce((acc, g) => acc + g.weight, 0);
        const weightedProgress = weightedGoals.reduce((acc, g) => {
          const progress = calculateProgress(g);
          return acc + (progress * (g.weight / totalWeight));
        }, 0);
        
        const periodBonusTotal = weightedGoals.reduce((acc, g) => acc + (g.bonus_value ?? 0), 0);
        periodPotential += periodBonusTotal;
        
        // Use custom tiers from first weighted goal (they share tiers)
        const bonusPctInfo = getBonusPctFromTiers(weightedProgress, weightedGoals[0].custom_bonus_tiers);
        periodCurrent += (periodBonusTotal * bonusPctInfo.pct) / 100;
      }

      // For individual goals - apply blocked_by_goal_id and only_counts_after_100
      individualGoals.forEach(goal => {
        const bonusValue = goal.bonus_value ?? 0;
        periodPotential += bonusValue;
        
        const progress = calculateProgress(goal);
        
        // Check if blocked by another goal
        const blockingGoal = goal.blocked_by_goal_id 
          ? periodGoals.find(g => g.id === goal.blocked_by_goal_id) || filteredGoals.find(g => g.id === goal.blocked_by_goal_id)
          : null;
        const isBlocked = blockingGoal ? calculateProgress(blockingGoal) < 100 : false;
        
        // Check only_counts_after_100 threshold
        const meetsThreshold = goal.only_counts_after_100 ? progress >= 100 : true;
        
        if (isBlocked || !meetsThreshold) {
          // Blocked or threshold not met: receives nothing
          periodCurrent += 0;
        } else {
          const bonusPctInfo = getBonusPctFromTiers(progress, goal.custom_bonus_tiers);
          periodCurrent += (bonusValue * bonusPctInfo.pct) / 100;
        }
      });

      if (periodPotential > 0) {
        periodBreakdown.push({
          period,
          periodType: periodGoals[0].period_type,
          goals: periodGoals.filter(g => (g.bonus_value ?? 0) > 0),
          potentialBonus: periodPotential,
          currentBonus: periodCurrent,
        });
      }

      totalPotentialBonus += periodPotential;
      totalCurrentBonus += periodCurrent;
    });

    return { totalPotentialBonus, totalCurrentBonus, periodBreakdown: periodBreakdown.sort((a, b) => b.period.localeCompare(a.period)) };
  };

  const { totalPotentialBonus, totalCurrentBonus, periodBreakdown } = calculateBonusSummary();
  const achievementRate = totalPotentialBonus > 0 ? (totalCurrentBonus / totalPotentialBonus) * 100 : 0;

  return (
    <div className="space-y-6">
      {/* Welcome Message */}
      <div className="bg-gradient-to-r from-primary/10 to-primary/5 rounded-xl p-6">
        <h2 className="text-xl font-semibold mb-2">Bem-vindo ao seu PDI</h2>
        <p className="text-muted-foreground">
          Acompanhe suas metas e registre seu progresso. VocÃƒÂª pode atualizar o valor atual das suas metas a qualquer momento.
        </p>
      </div>

      {/* Filters */}
      <Card className="p-4">
        <div className="flex flex-wrap items-end gap-4">
          <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground pb-2">
            <Filter className="h-4 w-4" />
            <span>Filtros</span>
          </div>
          
          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium text-muted-foreground">Tipo de Meta</label>
            <Select value={selectedPeriodType} onValueChange={setSelectedPeriodType}>
              <SelectTrigger className="w-40 bg-background">
                <SelectValue placeholder="Tipo" />
              </SelectTrigger>
              <SelectContent className="bg-popover">
                <SelectItem value="all">Todos</SelectItem>
                <SelectItem value="mensal">Mensal</SelectItem>
                <SelectItem value="trimestral">Trimestral</SelectItem>
              </SelectContent>
            </Select>
          </div>
          
          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium text-muted-foreground">PerÃƒÂ­odo</label>
            <Select value={selectedPeriod} onValueChange={setSelectedPeriod}>
              <SelectTrigger className="w-44 bg-background">
                <SelectValue placeholder="PerÃƒÂ­odo" />
              </SelectTrigger>
              <SelectContent className="bg-popover">
                <SelectItem value="all">Todos</SelectItem>
                {periods.map(period => {
                  const goal = goals.find(g => g.period_reference === period);
                  const formatted = goal ? formatPeriodReference(period, goal.period_type) : period;
                  return (
                    <SelectItem key={period} value={period}>
                      {formatted}
                    </SelectItem>
                  );
                })}
              </SelectContent>
            </Select>
          </div>

          {(selectedPeriodType !== "all" || selectedPeriod !== "all") && (
            <button
              onClick={() => {
                setSelectedPeriodType("all");
                setSelectedPeriod("all");
              }}
              className="text-xs text-primary hover:underline pb-2"
            >
              Limpar filtros
            </button>
          )}
        </div>
      </Card>

      {/* Stats Cards with Charts */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Flag Status Card */}
        <Card className={`${
          flagInfo.status === "green" ? "border-blue-300 dark:border-blue-800 bg-blue-50/50 dark:bg-blue-950/20" : 
          flagInfo.status === "yellow" ? "border-yellow-300 dark:border-yellow-800 bg-yellow-50/50 dark:bg-yellow-950/20" : 
          flagInfo.status === "red" ? "border-red-300 dark:border-red-800 bg-red-50/50 dark:bg-red-950/20" : ""
        }`}>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <Flag className={`h-4 w-4 ${
                flagInfo.status === "green" ? "text-blue-600" : 
                flagInfo.status === "yellow" ? "text-yellow-600" : 
                flagInfo.status === "red" ? "text-red-600" : ""
              }`} />
              Sua Flag
            </CardTitle>
          </CardHeader>
          <CardContent>
            {flagInfo.status === "none" ? (
              <p className="text-sm text-muted-foreground">Sem metas primÃƒÂ¡rias</p>
            ) : (
              <>
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                    flagInfo.status === "green" ? "bg-blue-500" : 
                    flagInfo.status === "yellow" ? "bg-yellow-500" : "bg-red-500"
                  }`}>
                    <Flag className="h-5 w-5 text-white" />
                  </div>
                  <div>
                    <p className={`text-2xl font-bold ${
                      flagInfo.status === "green" ? "text-blue-600" : 
                      flagInfo.status === "yellow" ? "text-yellow-600" : "text-red-600"
                    }`}>
                      {flagInfo.progress.toFixed(0)}%
                    </p>
                    <p className={`text-xs ${
                      flagInfo.status === "green" ? "text-blue-600" : 
                      flagInfo.status === "yellow" ? "text-yellow-600" : "text-red-600"
                    }`}>
                      {flagInfo.status === "green" ? "Batendo meta!" : 
                       flagInfo.status === "yellow" ? "Quase lÃƒÂ¡!" : "Abaixo da meta"}
                    </p>
                  </div>
                </div>
              </>
            )}
          </CardContent>
        </Card>

        {/* Goals Distribution Card */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <Target className="h-4 w-4" />
              Suas Metas
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-4">
              <div className="w-16 h-16">
                {statusChartData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={statusChartData}
                        cx="50%"
                        cy="50%"
                        innerRadius={18}
                        outerRadius={30}
                        paddingAngle={2}
                        dataKey="value"
                      >
                        {statusChartData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="w-full h-full rounded-full border-4 border-muted flex items-center justify-center">
                    <span className="text-xs text-muted-foreground">0</span>
                  </div>
                )}
              </div>
              <div className="flex-1 space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-1">
                    <div className="w-2 h-2 rounded-full bg-blue-500" />
                    <span>ConcluÃƒÂ­das</span>
                  </div>
                  <span className="font-medium">{completedGoals}</span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-1">
                    <div className="w-2 h-2 rounded-full bg-blue-500" />
                    <span>Em andamento</span>
                  </div>
                  <span className="font-medium">{inProgressGoals}</span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-1">
                    <div className="w-2 h-2 rounded-full bg-slate-400" />
                    <span>Pendentes</span>
                  </div>
                  <span className="font-medium">{pendingGoals}</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Progress Card */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <TrendingUp className="h-4 w-4" />
              Progresso Geral
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-3">
              <div className="w-16 h-16 relative">
                <ResponsiveContainer width="100%" height="100%">
                  <RadialBarChart 
                    cx="50%" 
                    cy="50%" 
                    innerRadius="60%" 
                    outerRadius="100%" 
                    data={[{ value: Math.min(overallProgress, 100), fill: overallProgress >= 100 ? "#0966ff" : overallProgress >= 70 ? "#eab308" : "#ef4444" }]}
                    startAngle={90}
                    endAngle={-270}
                  >
                    <PolarAngleAxis type="number" domain={[0, 100]} angleAxisId={0} tick={false} />
                    <RadialBar background dataKey="value" cornerRadius={5} />
                  </RadialBarChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="text-xs font-bold">{overallProgress.toFixed(0)}%</span>
                </div>
              </div>
              <div>
                <p className={`text-2xl font-bold ${
                  overallProgress >= 100 ? "text-blue-600" : 
                  overallProgress >= 70 ? "text-yellow-600" : "text-red-600"
                }`}>
                  {overallProgress.toFixed(0)}%
                </p>
                <p className="text-xs text-muted-foreground">mÃƒÂ©dia das metas</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Bonus Preview Card */}
        <Card className="border-blue-200 dark:border-blue-900">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <Award className="h-4 w-4 text-blue-600" />
              BÃƒÂ´nus Atual
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-blue-600">
              {totalCurrentBonus.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
            </p>
            <p className="text-xs text-muted-foreground">
              de {totalPotentialBonus.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })} potencial
            </p>
            <Progress 
              value={achievementRate} 
              className="mt-2 h-2" 
            />
          </CardContent>
        </Card>
      </div>

      {/* Bonus Summary Card */}
      {totalPotentialBonus > 0 && (
        <Collapsible open={bonusSummaryOpen} onOpenChange={setBonusSummaryOpen}>
          <Card className="border-blue-200 dark:border-blue-900">
            <CollapsibleTrigger asChild>
              <CardHeader className="cursor-pointer hover:bg-muted/50 transition-colors py-4">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base flex items-center gap-2">
                    <DollarSign className="h-5 w-5 text-blue-600" />
                    Suas BonificaÃƒÂ§ÃƒÂµes
                  </CardTitle>
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <p className="text-xs text-muted-foreground">Conquistado</p>
                      <p className="text-xl font-bold text-blue-600">
                        {totalCurrentBonus.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-muted-foreground">Potencial MÃƒÂ¡ximo</p>
                      <p className="text-xl font-bold text-muted-foreground">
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
                <div className="space-y-6">
                  {/* Overall Progress bar */}
                  <div className="p-4 bg-gradient-to-r from-blue-50 to-blue-50 dark:from-blue-950/30 dark:to-blue-950/30 rounded-lg">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium">Taxa de conquista geral</span>
                      <span className={`text-lg font-bold ${
                        achievementRate >= 100 ? 'text-blue-600' : 
                        achievementRate >= 70 ? 'text-yellow-600' : 'text-red-600'
                      }`}>
                        {achievementRate.toFixed(0)}%
                      </span>
                    </div>
                    <Progress value={Math.min(achievementRate, 100)} className="h-3" />
                    <p className="text-xs text-muted-foreground mt-2">
                      {achievementRate >= 100 
                        ? "Ã°Å¸Å½â€° ParabÃƒÂ©ns! VocÃƒÂª atingiu seu potencial mÃƒÂ¡ximo!" 
                        : `Faltam ${(totalPotentialBonus - totalCurrentBonus).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })} para o mÃƒÂ¡ximo`}
                    </p>
                  </div>

                  {/* Period breakdown */}
                  {periodBreakdown.map(({ period, periodType, goals: periodGoals, potentialBonus, currentBonus }) => {
                    const periodRate = potentialBonus > 0 ? (currentBonus / potentialBonus) * 100 : 0;
                    return (
                      <div key={period} className="space-y-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <h4 className="font-semibold">{formatPeriodReference(period, periodType)}</h4>
                            <Badge variant="outline" className="text-xs">
                              {periodType === "mensal" ? "Mensal" : "Trimestral"}
                            </Badge>
                          </div>
                          <div className="flex items-center gap-3 text-sm">
                            <span className="text-blue-600 font-semibold">
                              {currentBonus.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                            </span>
                            <span className="text-muted-foreground">
                              / {potentialBonus.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                            </span>
                            <Badge className={`${
                              periodRate >= 100 ? 'bg-blue-500' : 
                              periodRate >= 70 ? 'bg-yellow-500' : 'bg-red-500'
                            }`}>
                              {periodRate.toFixed(0)}%
                            </Badge>
                          </div>
                        </div>
                        
                        <div className="space-y-2 pl-3 border-l-2 border-muted">
                          {periodGoals.map(goal => {
                            const progress = calculateProgress(goal);
                            const bonusPctInfo = getBonusPctFromTiers(progress, goal.custom_bonus_tiers);
                            
                            // Check blocked and threshold conditions
                            const blockingGoal = goal.blocked_by_goal_id 
                              ? filteredGoals.find(g => g.id === goal.blocked_by_goal_id) 
                              : null;
                            const isBlocked = blockingGoal ? calculateProgress(blockingGoal) < 100 : false;
                            const meetsThreshold = goal.only_counts_after_100 ? progress >= 100 : true;
                            
                            const effectivePct = (isBlocked || !meetsThreshold) ? 0 : bonusPctInfo.pct;
                            const goalCurrentBonus = ((goal.bonus_value ?? 0) * effectivePct) / 100;
                            
                            return (
                              <div key={goal.id} className="flex items-center justify-between p-3 bg-muted/30 rounded-lg">
                                <div className="flex-1 min-w-0">
                                  <p className="text-sm font-medium truncate">{goal.title}</p>
                                  <div className="flex items-center gap-2 mt-1">
                                    <Progress value={Math.min(progress, 100)} className="h-1.5 w-20" />
                                    <span className="text-xs text-muted-foreground">
                                      {progress.toFixed(0)}% Ã¢â€ â€™ <span className="font-medium">{effectivePct}%</span> do bÃƒÂ´nus
                                      {isBlocked && <span className="text-red-500 ml-1">(travado)</span>}
                                    </span>
                                  </div>
                                </div>
                                <div className="text-right shrink-0 ml-4">
                                  <p className={`text-sm font-bold ${goalCurrentBonus > 0 ? 'text-blue-600' : 'text-muted-foreground'}`}>
                                    {goalCurrentBonus.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                                  </p>
                                  <p className="text-xs text-muted-foreground">
                                    de {(goal.bonus_value ?? 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                                  </p>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}

                  {periodBreakdown.length === 0 && (
                    <p className="text-sm text-muted-foreground text-center py-4">
                      Nenhuma meta com bonificaÃƒÂ§ÃƒÂ£o encontrada para o filtro selecionado.
                    </p>
                  )}
                </div>
              </CardContent>
            </CollapsibleContent>
          </Card>
        </Collapsible>
      )}

      {/* Goals List */}
      <div>
        <h3 className="text-lg font-semibold mb-4">Suas Metas</h3>
        <PDIGoalsList 
          goals={filteredGoals} 
          employees={[]}
          loading={loading} 
          onRefresh={loadGoals}
          isManager={false}
          userId={userId}
        />
      </div>
    </div>
  );
}
