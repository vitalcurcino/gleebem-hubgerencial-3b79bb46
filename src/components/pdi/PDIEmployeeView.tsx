import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { PDIGoalsList } from "./PDIGoalsList";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Target, TrendingUp, CheckCircle2 } from "lucide-react";
import { Progress } from "@/components/ui/progress";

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
  period_type: string;
  period_reference: string;
  target_value: number;
  current_value: number;
  weight: number;
  status: string;
  manager_notes: string | null;
  created_at: string;
  updated_at: string;
}

export function PDIEmployeeView({ userEmail, userId }: PDIEmployeeViewProps) {
  const { toast } = useToast();
  const [goals, setGoals] = useState<Goal[]>([]);
  const [loading, setLoading] = useState(true);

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
    ? goals.reduce((acc, g) => acc + (g.target_value > 0 ? (g.current_value / g.target_value) * 100 : 0), 0) / totalGoals
    : 0;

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
