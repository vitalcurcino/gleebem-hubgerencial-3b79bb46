import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { PDIGoalsList } from "./PDIGoalsList";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Target, TrendingUp, CheckCircle2, DollarSign, ChevronDown, ChevronUp } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";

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
  created_at: string;
  updated_at: string;
}

// Bonus tiers calculation
const getBonusPercentage = (progress: number, isQuarterly: boolean, bonusType?: string) => {
  if (bonusType === "cheio") {
    return progress >= 100 ? 100 : 0;
  }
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

export function PDIEmployeeView({ userEmail, userId }: PDIEmployeeViewProps) {
  const { toast } = useToast();
  const [goals, setGoals] = useState<Goal[]>([]);
  const [loading, setLoading] = useState(true);
  const [bonusSummaryOpen, setBonusSummaryOpen] = useState(false);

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

  // Calculate stats
  const totalGoals = goals.length;
  const completedGoals = goals.filter(g => g.status === "concluida").length;
  const inProgressGoals = goals.filter(g => g.status === "em_andamento").length;
  const overallProgress = totalGoals > 0
    ? goals.reduce((acc, g) => acc + calculateProgress(g), 0) / totalGoals
    : 0;

  // Calculate bonus summary
  const calculateBonusSummary = () => {
    let totalPotentialBonus = 0;
    let totalCurrentBonus = 0;
    
    // Group goals by period
    const goalsByPeriod: Record<string, Goal[]> = {};
    goals.forEach(goal => {
      const key = goal.period_reference;
      if (!goalsByPeriod[key]) goalsByPeriod[key] = [];
      goalsByPeriod[key].push(goal);
    });

    // Process each period
    Object.values(goalsByPeriod).forEach(periodGoals => {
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
        totalPotentialBonus += periodBonusTotal;
        
        const bonusType = weightedGoals[0].bonus_type;
        const isQuarterly = weightedGoals[0].period_type === "trimestral";
        const bonusPct = getBonusPercentage(weightedProgress, isQuarterly, bonusType);
        totalCurrentBonus += (periodBonusTotal * bonusPct) / 100;
      }

      // For individual goals
      individualGoals.forEach(goal => {
        const bonusValue = goal.bonus_value ?? 0;
        totalPotentialBonus += bonusValue;
        
        const progress = calculateProgress(goal);
        const isQuarterly = goal.period_type === "trimestral";
        const bonusPct = getBonusPercentage(progress, isQuarterly, goal.bonus_type);
        totalCurrentBonus += (bonusValue * bonusPct) / 100;
      });
    });

    return { totalPotentialBonus, totalCurrentBonus };
  };

  const { totalPotentialBonus, totalCurrentBonus } = calculateBonusSummary();
  const achievementRate = totalPotentialBonus > 0 ? (totalCurrentBonus / totalPotentialBonus) * 100 : 0;

  return (
    <div className="space-y-6">
      {/* Welcome Message */}
      <div className="bg-gradient-to-r from-primary/10 to-primary/5 rounded-xl p-6">
        <h2 className="text-xl font-semibold mb-2">Bem-vindo ao seu PDI</h2>
        <p className="text-muted-foreground">
          Acompanhe suas metas e registre seu progresso. Você pode atualizar o valor atual das suas metas a qualquer momento.
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <Target className="h-4 w-4" />
              Suas Metas
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{totalGoals}</p>
            <p className="text-xs text-muted-foreground">{inProgressGoals} em andamento</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <TrendingUp className="h-4 w-4" />
              Progresso Geral
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{overallProgress.toFixed(0)}%</p>
            <Progress value={overallProgress} className="mt-2 h-2" />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4" />
              Metas Concluídas
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-green-600">{completedGoals}</p>
            <p className="text-xs text-muted-foreground">de {totalGoals} metas</p>
          </CardContent>
        </Card>
      </div>

      {/* Bonus Summary Card */}
      {totalPotentialBonus > 0 && (
        <Collapsible open={bonusSummaryOpen} onOpenChange={setBonusSummaryOpen}>
          <Card>
            <CollapsibleTrigger asChild>
              <CardHeader className="cursor-pointer hover:bg-muted/50 transition-colors py-4">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base flex items-center gap-2">
                    <DollarSign className="h-5 w-5 text-green-600" />
                    Resumo de Bonificações
                  </CardTitle>
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <p className="text-xs text-muted-foreground">Total Atual</p>
                      <p className="text-lg font-bold text-green-600">
                        {totalCurrentBonus.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-muted-foreground">Potencial</p>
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
                <div className="space-y-4">
                  {/* Progress bar */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">Progresso para bonificação</span>
                      <span className={`font-medium ${
                        achievementRate >= 100 ? 'text-green-600' : 
                        achievementRate >= 70 ? 'text-yellow-600' : 'text-red-600'
                      }`}>
                        {achievementRate.toFixed(0)}%
                      </span>
                    </div>
                    <Progress value={Math.min(achievementRate, 100)} className="h-3" />
                  </div>

                  {/* Bonus breakdown by goal */}
                  <div className="space-y-2">
                    <p className="text-sm font-medium text-muted-foreground">Detalhamento por meta:</p>
                    {goals.filter(g => (g.bonus_value ?? 0) > 0).map(goal => {
                      const progress = calculateProgress(goal);
                      const isQuarterly = goal.period_type === "trimestral";
                      const bonusPct = getBonusPercentage(progress, isQuarterly, goal.bonus_type);
                      const currentBonus = ((goal.bonus_value ?? 0) * bonusPct) / 100;
                      
                      return (
                        <div key={goal.id} className="flex items-center justify-between p-3 bg-muted/30 rounded-lg">
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium truncate">{goal.title}</p>
                            <p className="text-xs text-muted-foreground">
                              Progresso: {progress.toFixed(0)}% → {bonusPct}% do bônus
                            </p>
                          </div>
                          <div className="text-right shrink-0 ml-4">
                            <p className="text-sm font-bold text-green-600">
                              {currentBonus.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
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
              </CardContent>
            </CollapsibleContent>
          </Card>
        </Collapsible>
      )}

      {/* Goals List */}
      <div>
        <h3 className="text-lg font-semibold mb-4">Suas Metas</h3>
        <PDIGoalsList 
          goals={goals} 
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
