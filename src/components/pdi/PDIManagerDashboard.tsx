import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PDICreateGoalDialog } from "./PDICreateGoalDialog";
import { PDIManagersManager } from "./PDIManagersManager";
import { PDIEmployeesManager } from "./PDIEmployeesManager";
import { PDIGoalsList } from "./PDIGoalsList";
import { getBonusPctFromTiers } from "./BonusTiersEditor";
import { Button } from "@/components/ui/button";
import { Plus, Filter, CalendarDays, User, MoreHorizontal, ChevronDown } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";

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
  bonus_value?: number;
  bonus_type?: string;
  goal_type?: string;
  direction?: string;
  goal_order?: number;
  counts_for_flag?: boolean;
  only_counts_after_100?: boolean;
  custom_bonus_tiers?: any[] | null;
  blocked_by_goal_id?: string | null;
  created_at: string;
  updated_at: string;
  value_type?: string;
}

interface Employee {
  id: string;
  user_id: string;
  email: string;
  name: string | null;
  role: string | null;
  department: string | null;
}

type StatusLabel = "NO ALVO" | "SUPEROU" | "EM ANDAMENTO" | "ATENCAO" | "CRITICO";

// Helper to calculate individual goal bonus respecting all conditions
const calculateGoalBonus = (goal: Goal, allGoalsInPeriod: Goal[]) => {
  const bonusValue = goal.bonus_value ?? 0;
  if (bonusValue <= 0) return 0;
  
  const progress = calculateProgress(goal);
  
  // Check if blocked by another goal
  const blockingGoal = goal.blocked_by_goal_id 
    ? allGoalsInPeriod.find(g => g.id === goal.blocked_by_goal_id)
    : null;
  const isBlocked = blockingGoal ? calculateProgress(blockingGoal) < 100 : false;
  if (isBlocked) return 0;
  
  // Check only_counts_after_100 threshold
  if (goal.only_counts_after_100 && progress < 100) return 0;
  
  const bonusPctInfo = getBonusPctFromTiers(progress, goal.custom_bonus_tiers);
  return (bonusValue * bonusPctInfo.pct) / 100;
};

const calculateProgress = (goal: Goal) => {
  const isLowerBetter = goal.direction === "lower_is_better";
  if (isLowerBetter) {
    if (goal.target_value === 0) return goal.current_value === 0 ? 100 : 0;
    if (goal.current_value <= goal.target_value) {
      return 100 + ((goal.target_value - goal.current_value) / goal.target_value) * 100;
    }
    return Math.max(0, (goal.target_value / goal.current_value) * 100);
  }
  return goal.target_value > 0 ? (goal.current_value / goal.target_value) * 100 : 0;
};

const formatCurrency = (value: number) =>
  value.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL"
  });

const formatPeriodLabel = (period: string) => {
  if (period.includes("Q")) return period;
  const [year, month] = period.split("-");
  const months = ["Janeiro", "Fevereiro", "Marco", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
  return `${months[parseInt(month) - 1]} ${year}`;
};

const initialsFromName = (name: string) => {
  const parts = name.split(" ").filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
};

const avatarBgByIndex = (index: number) => {
  const classes = ["bg-blue-100 text-blue-700", "bg-violet-100 text-violet-700", "bg-blue-100 text-blue-700", "bg-amber-100 text-amber-700", "bg-indigo-100 text-indigo-700"];
  return classes[index % classes.length];
};

const statusStyle = (status: StatusLabel) => {
  if (status === "SUPEROU") return "bg-blue-100 text-blue-700 border-blue-200";
  if (status === "NO ALVO") return "bg-blue-100 text-blue-700 border-blue-200";
  if (status === "EM ANDAMENTO") return "bg-blue-100 text-blue-700 border-blue-200";
  if (status === "ATENCAO") return "bg-amber-100 text-amber-700 border-amber-200";
  return "bg-rose-100 text-rose-700 border-rose-200";
};

const progressColor = (progress: number) => {
  if (progress >= 100) return "#00b388";
  if (progress >= 70) return "#f59e0b";
  return "#ef4444";
};

const statusByProgress = (progress: number): StatusLabel => {
  if (progress >= 110) return "SUPEROU";
  if (progress >= 100) return "NO ALVO";
  if (progress >= 70) return "EM ANDAMENTO";
  if (progress >= 40) return "ATENCAO";
  return "CRITICO";
};

export function PDIManagerDashboard({ isAdmin, userId }: PDIManagerDashboardProps) {
  const { toast } = useToast();
  const [goals, setGoals] = useState<Goal[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [selectedPeriodType, setSelectedPeriodType] = useState<string>("all");
  const [selectedPeriod, setSelectedPeriod] = useState<string>("all");
  const [selectedEmployee, setSelectedEmployee] = useState<string>("all");
  const [selectedRows, setSelectedRows] = useState<Set<string>>(new Set());

  const loadData = async () => {
    try {
      const [goalsRes, employeesRes] = await Promise.all([
        supabase.from("pdi_goals").select("*").order("created_at", { ascending: false }),
        supabase.from("pdi_employees").select("*").eq("is_active", true).order("name")
      ]);

      if (goalsRes.error) throw goalsRes.error;
      if (employeesRes.error) throw employeesRes.error;

      setGoals((goalsRes.data || []) as Goal[]);
      setEmployees((employeesRes.data || []) as Employee[]);
    } catch (error) {
      console.error("Error loading data:", error);
      toast({ title: "Erro", description: "Erro ao carregar dados", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, [toast]);

  const periods = useMemo(() => [...new Set(goals.map((g) => g.period_reference))].sort().reverse(), [goals]);

  const filteredGoals = useMemo(
    () =>
      goals.filter((goal) => {
        if (selectedPeriodType !== "all" && goal.period_type !== selectedPeriodType) return false;
        if (selectedPeriod !== "all" && goal.period_reference !== selectedPeriod) return false;
        if (selectedEmployee !== "all" && goal.employee_id !== selectedEmployee) return false;
        return true;
      }),
    [goals, selectedPeriodType, selectedPeriod, selectedEmployee]
  );

  const employeeRows = useMemo(() => {
    const matchedRows = employees
      .map((employee) => {
        const employeeGoals = filteredGoals.filter(
          (goal) =>
            goal.employee_id === employee.id ||
            goal.employee_email?.toLowerCase() === employee.email?.toLowerCase()
        );
        if (employeeGoals.length === 0) return null;

        const completedGoals = employeeGoals.filter((goal) => calculateProgress(goal) >= 100).length;
        const avgProgress = employeeGoals.reduce((acc, g) => acc + calculateProgress(g), 0) / employeeGoals.length;

        let totalPotentialBonus = 0;
        let totalCurrentBonus = 0;

        const goalsByPeriod: Record<string, Goal[]> = {};
        employeeGoals.forEach((goal) => {
          const key = goal.period_reference;
          if (!goalsByPeriod[key]) goalsByPeriod[key] = [];
          goalsByPeriod[key].push(goal);
        });

        Object.values(goalsByPeriod).forEach((periodGoals) => {
          const weightedGoals = periodGoals.filter((g) => g.goal_type === "weighted" && (g.bonus_value ?? 0) > 0);
          const individualGoals = periodGoals.filter((g) => g.goal_type !== "weighted" && (g.bonus_value ?? 0) > 0);

          if (weightedGoals.length > 0) {
            const totalWeight = weightedGoals.reduce((acc, g) => acc + g.weight, 0) || 1;
            const weightedProgress = weightedGoals.reduce((acc, g) => acc + calculateProgress(g) * (g.weight / totalWeight), 0);
            const periodBonusTotal = weightedGoals.reduce((acc, g) => acc + (g.bonus_value ?? 0), 0);
            totalPotentialBonus += periodBonusTotal;
            const bonusPct = getBonusPercentage(weightedProgress, weightedGoals[0].period_type === "trimestral", weightedGoals[0].bonus_type);
            totalCurrentBonus += (periodBonusTotal * bonusPct) / 100;
          }

          individualGoals.forEach((goal) => {
            const bonusValue = goal.bonus_value ?? 0;
            totalPotentialBonus += bonusValue;
            const bonusPct = getBonusPercentage(calculateProgress(goal), goal.period_type === "trimestral", goal.bonus_type);
            totalCurrentBonus += (bonusValue * bonusPct) / 100;
          });
        });

        const achievedPct = totalPotentialBonus > 0 ? (totalCurrentBonus / totalPotentialBonus) * 100 : 0;
        const status = statusByProgress(avgProgress);

        return {
          employee,
          employeeGoals,
          goalsCount: employeeGoals.length,
          completedGoals,
          avgProgress,
          totalCurrentBonus,
          totalPotentialBonus,
          achievedPct,
          status
        };
      });

    const matchedGoalIds = new Set(
      matchedRows
        .filter(Boolean)
        .flatMap((row) => row?.employeeGoals?.map((g: Goal) => g.id) || [])
    );

    const orphanGoals = filteredGoals.filter((goal) => !matchedGoalIds.has(goal.id));
    const orphanMap = orphanGoals.reduce<Record<string, Goal[]>>((acc, goal) => {
      const key = goal.employee_email || "sem-email";
      if (!acc[key]) acc[key] = [];
      acc[key].push(goal);
      return acc;
    }, {});

    const orphanRows = Object.entries(orphanMap).map(([email, employeeGoals], idx) => {
      const completedGoals = employeeGoals.filter((goal) => calculateProgress(goal) >= 100).length;
      const avgProgress = employeeGoals.reduce((acc, g) => acc + calculateProgress(g), 0) / employeeGoals.length;
      let totalPotentialBonus = 0;
      let totalCurrentBonus = 0;

      employeeGoals.forEach((goal) => {
        const bonusValue = goal.bonus_value ?? 0;
        totalPotentialBonus += bonusValue;
        const bonusPct = getBonusPercentage(
          calculateProgress(goal),
          goal.period_type === "trimestral",
          goal.bonus_type
        );
        totalCurrentBonus += (bonusValue * bonusPct) / 100;
      });

      return {
        employee: {
          id: `orphan-${idx}`,
          user_id: "",
          email,
          name: email,
          role: "Sem cadastro em colaboradores",
          department: null
        },
        employeeGoals,
        goalsCount: employeeGoals.length,
        completedGoals,
        avgProgress,
        totalCurrentBonus,
        totalPotentialBonus,
        achievedPct: totalPotentialBonus > 0 ? (totalCurrentBonus / totalPotentialBonus) * 100 : 0,
        status: statusByProgress(avgProgress) as StatusLabel
      };
    });

    return [...matchedRows, ...orphanRows]
      .filter(Boolean)
      .sort((a, b) => (b?.avgProgress || 0) - (a?.avgProgress || 0)) as Array<{
      employee: Employee;
      employeeGoals?: Goal[];
      goalsCount: number;
      completedGoals: number;
      avgProgress: number;
      totalCurrentBonus: number;
      totalPotentialBonus: number;
      achievedPct: number;
      status: StatusLabel;
    }>;
  }, [employees, filteredGoals]);

  const totalCurrentBonus = employeeRows.reduce((acc, row) => acc + row.totalCurrentBonus, 0);
  const totalPotentialBonus = employeeRows.reduce((acc, row) => acc + row.totalPotentialBonus, 0);
  const averageProgress = filteredGoals.length > 0 ? filteredGoals.reduce((acc, g) => acc + calculateProgress(g), 0) / filteredGoals.length : 0;
  const completedGoals = filteredGoals.filter((g) => g.status === "concluida" || calculateProgress(g) >= 100).length;

  const toggleRow = (id: string, checked: boolean) => {
    const next = new Set(selectedRows);
    if (checked) next.add(id);
    else next.delete(id);
    setSelectedRows(next);
  };

  const toggleAll = (checked: boolean) => {
    if (checked) {
      setSelectedRows(new Set(employeeRows.map((row) => row.employee.id)));
    } else {
      setSelectedRows(new Set());
    }
  };

  return (
    <div className="space-y-5">
      <Tabs defaultValue="goals" className="w-full">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <TabsList>
            <TabsTrigger value="goals">Metas</TabsTrigger>
            <TabsTrigger value="employees">Colaboradores</TabsTrigger>
            {isAdmin && <TabsTrigger value="managers">Gestores</TabsTrigger>}
          </TabsList>
        </div>

        <TabsContent value="goals" className="space-y-4 mt-4">
          <div className="flex flex-wrap items-center gap-2 md:gap-3">
            <div className="rounded-full border border-slate-200 bg-white px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-slate-500">
              Colaboradores <span className="ml-1 text-slate-700">{employeeRows.length}</span>
            </div>
            <div className="rounded-full border border-slate-200 bg-white px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-slate-500">
              Total de Metas <span className="ml-1 text-slate-700">{filteredGoals.length}</span>
            </div>
            <div className="rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-blue-600">
              Progresso <span className="ml-1 text-blue-700">{averageProgress.toFixed(0)}%</span>
            </div>
            <div className="rounded-full border border-slate-200 bg-white px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-slate-500">
              Concluidas <span className="ml-1 text-slate-700">{completedGoals}</span>
            </div>
          </div>

          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 rounded-lg border border-slate-200 bg-white p-3">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2">
                <Filter className="h-4 w-4 text-slate-400" />
                <Select value={selectedEmployee} onValueChange={setSelectedEmployee}>
                  <SelectTrigger className="h-9 w-[210px] border-none text-xs shadow-none">
                    <SelectValue placeholder="Todos os Colaboradores" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos os Colaboradores</SelectItem>
                    {employees.map((emp) => (
                      <SelectItem key={emp.id} value={emp.id}>
                        {emp.name || emp.email}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="h-4 w-px bg-slate-200" />

              <div className="flex items-center gap-2">
                <CalendarDays className="h-4 w-4 text-slate-400" />
                <span className="text-[11px] font-bold uppercase text-slate-400">Periodo:</span>
                <Select value={selectedPeriod} onValueChange={setSelectedPeriod}>
                  <SelectTrigger className="h-9 w-[190px] border-none text-xs shadow-none">
                    <SelectValue placeholder="Periodo" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos</SelectItem>
                    {periods.map((period) => (
                      <SelectItem key={period} value={period}>
                        {formatPeriodLabel(period)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <Select value={selectedPeriodType} onValueChange={setSelectedPeriodType}>
                <SelectTrigger className="h-9 w-[130px] text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos</SelectItem>
                  <SelectItem value="mensal">Mensal</SelectItem>
                  <SelectItem value="trimestral">Trimestral</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <Button onClick={() => setCreateDialogOpen(true)} className="gap-2 bg-blue-600 hover:bg-blue-700">
              <Plus className="h-4 w-4" />
              Nova Meta
            </Button>
          </div>

          <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[980px] border-collapse">
                <thead>
                  <tr className="bg-slate-50 text-left text-[11px] font-bold uppercase tracking-wide text-slate-500">
                    <th className="w-10 px-4 py-3">
                      <Checkbox
                        checked={employeeRows.length > 0 && selectedRows.size === employeeRows.length}
                        onCheckedChange={toggleAll}
                        aria-label="Selecionar todos"
                      />
                    </th>
                    <th className="px-4 py-3">Colaborador / Cargo</th>
                    <th className="px-4 py-3">Progresso das Metas</th>
                    <th className="px-4 py-3 text-right">Bonificacao Atual</th>
                    <th className="px-4 py-3 text-right">Potencial</th>
                    <th className="px-4 py-3 text-center">Status</th>
                    <th className="w-12 px-4 py-3" />
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {loading ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-10 text-center text-sm text-slate-500">
                        Carregando metas...
                      </td>
                    </tr>
                  ) : employeeRows.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-10 text-center text-sm text-slate-500">
                        Nenhuma meta encontrada para os filtros selecionados.
                      </td>
                    </tr>
                  ) : (
                    employeeRows.map((row, index) => {
                      const progressRounded = Math.round(row.avgProgress);
                      const progressForRing = Math.max(0, Math.min(progressRounded, 100));
                      const ringColor = progressColor(progressRounded);
                      const ringDeg = (progressForRing / 100) * 360;

                      return (
                        <tr key={row.employee.id} className="group hover:bg-slate-50">
                          <td className="px-4 py-3">
                            <Checkbox
                              checked={selectedRows.has(row.employee.id)}
                              onCheckedChange={(checked) => toggleRow(row.employee.id, !!checked)}
                              aria-label={`Selecionar ${row.employee.name || row.employee.email}`}
                            />
                          </td>

                          <td className="px-4 py-3">
                            <div className="flex items-center gap-3">
                              <div className={`flex h-8 w-8 items-center justify-center rounded text-xs font-bold ${avatarBgByIndex(index)}`}>
                                {initialsFromName(row.employee.name || row.employee.email)}
                              </div>
                              <div>
                                <div className="text-sm font-semibold text-slate-800">{row.employee.name || row.employee.email}</div>
                                <div className="text-[11px] text-slate-500">{row.employee.role || "Colaborador"}</div>
                              </div>
                            </div>
                          </td>

                          <td className="px-4 py-3">
                            <div className="flex items-center gap-3">
                              <div className="relative h-8 w-8 rounded-full" style={{ background: `conic-gradient(${ringColor} ${ringDeg}deg, #e2e8f0 ${ringDeg}deg)` }}>
                                <div className="absolute inset-[4px] rounded-full bg-white" />
                                <span className="absolute inset-0 flex items-center justify-center text-[10px] font-bold text-slate-700">{progressRounded}%</span>
                              </div>
                              <div className="w-24">
                                <div className="h-1 overflow-hidden rounded-full bg-slate-200">
                                  <div className="h-full" style={{ width: `${Math.min(progressRounded, 100)}%`, backgroundColor: ringColor }} />
                                </div>
                                <div className="mt-1 text-[10px] text-slate-400">
                                  {row.completedGoals}/{row.goalsCount} Metas
                                </div>
                              </div>
                            </div>
                          </td>

                          <td className="px-4 py-3 text-right">
                            <div className="text-sm font-bold text-slate-700">{formatCurrency(row.totalCurrentBonus)}</div>
                            <div className="text-[10px] text-slate-400">{row.achievedPct.toFixed(0)}% atingido</div>
                          </td>

                          <td className="px-4 py-3 text-right">
                            <div className="text-sm font-semibold text-slate-400">{formatCurrency(row.totalPotentialBonus)}</div>
                          </td>

                          <td className="px-4 py-3 text-center">
                            <span className={`inline-flex rounded border px-2 py-0.5 text-[10px] font-bold uppercase ${statusStyle(row.status)}`}>
                              {row.status}
                            </span>
                          </td>

                          <td className="px-4 py-3 text-center">
                            <button className="opacity-0 transition-opacity group-hover:opacity-100 text-slate-400 hover:text-slate-700">
                              <MoreHorizontal className="h-4 w-4" />
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-4 py-3">
              <div className="text-xs text-slate-500">Exibindo {employeeRows.length} de {employees.length} colaboradores</div>
              <div className="flex items-center gap-8">
                <div className="text-right">
                  <div className="text-[10px] font-bold uppercase text-slate-400">Total Pago</div>
                  <div className="text-base font-bold text-slate-700">{formatCurrency(totalCurrentBonus)}</div>
                </div>
                <div className="text-right">
                  <div className="text-[10px] font-bold uppercase text-slate-400">Total Potencial</div>
                  <div className="text-base font-bold text-slate-500">{formatCurrency(totalPotentialBonus)}</div>
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <div className="rounded-lg border border-slate-200 bg-white p-4">
              <h3 className="text-sm font-semibold text-slate-700">Detalhamento das Metas</h3>
              <p className="text-xs text-slate-500 mt-1">
                Tipos de meta, progresso individual e cadastro de metas por colaborador.
              </p>
            </div>
            <PDIGoalsList
              goals={filteredGoals}
              employees={employees}
              loading={loading}
              onRefresh={loadData}
              isManager={true}
              userId={userId}
            />
          </div>

          <div className="flex justify-center">
            <button className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-blue-600">
              Carregar mais
              <ChevronDown className="h-3.5 w-3.5" />
            </button>
          </div>
        </TabsContent>

        <TabsContent value="employees" className="mt-4">
          <PDIEmployeesManager />
        </TabsContent>

        {isAdmin && (
          <TabsContent value="managers" className="mt-4">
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
