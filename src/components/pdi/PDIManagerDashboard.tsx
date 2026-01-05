import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PDIGoalsList } from "./PDIGoalsList";
import { PDICreateGoalDialog } from "./PDICreateGoalDialog";
import { PDIManagersManager } from "./PDIManagersManager";
import { PDIEmployeesManager } from "./PDIEmployeesManager";
import { Button } from "@/components/ui/button";
import { Plus, Users, Target, BarChart3 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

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

interface Employee {
  id: string;
  user_id: string;
  email: string;
  name: string | null;
  role: string | null;
  department: string | null;
}

export function PDIManagerDashboard({ isAdmin, userId, userEmail }: PDIManagerDashboardProps) {
  const { toast } = useToast();
  const [goals, setGoals] = useState<Goal[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [selectedPeriodType, setSelectedPeriodType] = useState<string>("all");
  const [selectedPeriod, setSelectedPeriod] = useState<string>("all");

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
    return true;
  });

  // Calculate stats
  const uniqueEmployees = [...new Set(filteredGoals.map(g => g.employee_email))].length;
  const completedGoals = filteredGoals.filter(g => g.status === "concluida").length;
  const inProgressGoals = filteredGoals.filter(g => g.status === "em_andamento").length;
  const averageProgress = filteredGoals.length > 0
    ? filteredGoals.reduce((acc, g) => acc + (g.target_value > 0 ? (g.current_value / g.target_value) * 100 : 0), 0) / filteredGoals.length
    : 0;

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

      <Tabs defaultValue="goals" className="w-full">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
          <TabsList>
            <TabsTrigger value="goals">Metas</TabsTrigger>
            <TabsTrigger value="employees">Colaboradores</TabsTrigger>
            {isAdmin && <TabsTrigger value="managers">Gestores</TabsTrigger>}
          </TabsList>

          <div className="flex items-center gap-2">
            <Select value={selectedPeriodType} onValueChange={setSelectedPeriodType}>
              <SelectTrigger className="w-32">
                <SelectValue placeholder="Tipo" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                <SelectItem value="mensal">Mensal</SelectItem>
                <SelectItem value="trimestral">Trimestral</SelectItem>
              </SelectContent>
            </Select>

            <Select value={selectedPeriod} onValueChange={setSelectedPeriod}>
              <SelectTrigger className="w-32">
                <SelectValue placeholder="Período" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                {periods.map(period => (
                  <SelectItem key={period} value={period}>{period}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Button onClick={() => setCreateDialogOpen(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Nova Meta
            </Button>
          </div>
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
