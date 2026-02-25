import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Settings, Save, Clock, CalendarIcon, Trash2, Plus, Users, UserCheck } from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { cn } from "@/lib/utils";

const WEEKDAYS = [
  { value: 1, label: "Segunda" },
  { value: 2, label: "Terça" },
  { value: 3, label: "Quarta" },
  { value: 4, label: "Quinta" },
  { value: 5, label: "Sexta" },
  { value: 6, label: "Sábado" },
  { value: 7, label: "Domingo" },
];

type DaySchedule = { day: number; start: string; end: string };
type SLAConfig = {
  id: string;
  sla_target_minutes: number;
  day_schedules: DaySchedule[];
  updated_at: string;
};
type Holiday = {
  id: string;
  holiday_date: string;
  name: string;
};
type Agent = {
  id: string;
  user_id: string;
  is_active: boolean;
};
type Colaborador = {
  user_id: string;
  name: string;
  email: string;
};

export function SLAConfigPanel() {
  const queryClient = useQueryClient();

  // --- State ---
  const [slaTarget, setSlaTarget] = useState(120);
  const [daySchedules, setDaySchedules] = useState<Map<number, { start: string; end: string }>>(new Map());
  const [enabledDays, setEnabledDays] = useState<Set<number>>(new Set());
  const [newHolidayDate, setNewHolidayDate] = useState<Date>();
  const [newHolidayName, setNewHolidayName] = useState("");
  const [holidayPopoverOpen, setHolidayPopoverOpen] = useState(false);

  // --- Queries ---
  const { data: config, isLoading: configLoading } = useQuery({
    queryKey: ["sla-config"],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("sla_business_hours")
        .select("*")
        .limit(1)
        .single();
      if (error) throw error;
      return data as SLAConfig;
    },
  });

  const { data: holidays, isLoading: holidaysLoading } = useQuery({
    queryKey: ["sla-holidays"],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("sla_holidays")
        .select("*")
        .order("holiday_date", { ascending: true });
      if (error) throw error;
      return data as Holiday[];
    },
  });

  const { data: agents } = useQuery({
    queryKey: ["sla-agents"],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("sla_registration_agents")
        .select("*");
      if (error) throw error;
      return data as Agent[];
    },
  });

  const { data: colaboradores } = useQuery({
    queryKey: ["colaboradores-list"],
    queryFn: async () => {
      const { data: roles } = await supabase
        .from("user_roles")
        .select("user_id")
        .eq("role", "colaborador");
      if (!roles || roles.length === 0) return [];
      const ids = roles.map((r) => r.user_id);
      const { data: profiles } = await supabase
        .from("profiles")
        .select("id, name, email")
        .in("id", ids);
      return (profiles || []).map((p) => ({
        user_id: p.id,
        name: p.name || p.email || "Sem nome",
        email: p.email || "",
      })) as Colaborador[];
    },
  });

  // --- Sync state from config ---
  useEffect(() => {
    if (config) {
      setSlaTarget(config.sla_target_minutes || 120);
      const schedules = (config.day_schedules || []) as DaySchedule[];
      const map = new Map<number, { start: string; end: string }>();
      const enabled = new Set<number>();
      for (const s of schedules) {
        map.set(s.day, { start: s.start, end: s.end });
        enabled.add(s.day);
      }
      // Fill defaults for missing days
      for (const wd of WEEKDAYS) {
        if (!map.has(wd.value)) {
          map.set(wd.value, { start: "08:00", end: "18:00" });
        }
      }
      setDaySchedules(map);
      setEnabledDays(enabled);
    }
  }, [config]);

  // --- Mutations ---
  const saveConfigMutation = useMutation({
    mutationFn: async () => {
      const schedules: DaySchedule[] = [];
      enabledDays.forEach((day) => {
        const s = daySchedules.get(day);
        if (s) schedules.push({ day, start: s.start, end: s.end });
      });
      const { data: { session } } = await supabase.auth.getSession();
      const { error } = await (supabase as any)
        .from("sla_business_hours")
        .update({
          sla_target_minutes: slaTarget,
          day_schedules: schedules,
          updated_by: session?.user?.id,
          updated_at: new Date().toISOString(),
        })
        .eq("id", config!.id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["sla-config"] });
      toast.success("Configuração salva!");
    },
    onError: () => toast.error("Erro ao salvar configuração"),
  });

  const addHolidayMutation = useMutation({
    mutationFn: async () => {
      if (!newHolidayDate || !newHolidayName.trim()) throw new Error("Preencha data e nome");
      const { data: { session } } = await supabase.auth.getSession();
      const { error } = await (supabase as any)
        .from("sla_holidays")
        .insert({
          holiday_date: format(newHolidayDate, "yyyy-MM-dd"),
          name: newHolidayName.trim(),
          created_by: session?.user?.id,
        });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["sla-holidays"] });
      setNewHolidayDate(undefined);
      setNewHolidayName("");
      setHolidayPopoverOpen(false);
      toast.success("Feriado adicionado!");
    },
    onError: (e: any) => toast.error(e?.message || "Erro ao adicionar feriado"),
  });

  const deleteHolidayMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await (supabase as any).from("sla_holidays").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["sla-holidays"] });
      toast.success("Feriado removido");
    },
    onError: () => toast.error("Erro ao remover feriado"),
  });

  const toggleAgentMutation = useMutation({
    mutationFn: async ({ userId, shouldBeAgent, existingAgent }: { userId: string; shouldBeAgent: boolean; existingAgent?: Agent }) => {
      if (shouldBeAgent && !existingAgent) {
        const { error } = await (supabase as any).from("sla_registration_agents").insert({ user_id: userId, is_active: true });
        if (error) throw error;
      } else if (shouldBeAgent && existingAgent && !existingAgent.is_active) {
        const { error } = await (supabase as any).from("sla_registration_agents").update({ is_active: true }).eq("id", existingAgent.id);
        if (error) throw error;
      } else if (!shouldBeAgent && existingAgent) {
        const { error } = await (supabase as any).from("sla_registration_agents").update({ is_active: false }).eq("id", existingAgent.id);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["sla-agents"] });
      toast.success("Agente atualizado");
    },
    onError: () => toast.error("Erro ao atualizar agente"),
  });

  // --- Helpers ---
  const toggleDay = (day: number) => {
    setEnabledDays((prev) => {
      const next = new Set(prev);
      if (next.has(day)) next.delete(day);
      else next.add(day);
      return next;
    });
  };

  const updateDayTime = (day: number, field: "start" | "end", value: string) => {
    setDaySchedules((prev) => {
      const next = new Map(prev);
      const current = next.get(day) || { start: "08:00", end: "18:00" };
      next.set(day, { ...current, [field]: value });
      return next;
    });
  };

  const formatSLA = (minutes: number) => {
    if (minutes < 60) return `${minutes} minutos`;
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return m > 0 ? `${h}h ${m}min` : `${h} hora${h > 1 ? "s" : ""}`;
  };

  if (configLoading) {
    return <div className="text-center py-8 text-muted-foreground">Carregando...</div>;
  }

  const agentMap = new Map(agents?.map((a) => [a.user_id, a]) || []);

  return (
    <div className="space-y-6">
      {/* Horário Comercial por Dia */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Clock className="h-5 w-5" />
            Horário Comercial por Dia
          </CardTitle>
          <CardDescription>
            Defina o expediente para cada dia da semana. Dias desmarcados não são úteis.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {WEEKDAYS.map((wd) => {
            const enabled = enabledDays.has(wd.value);
            const schedule = daySchedules.get(wd.value) || { start: "08:00", end: "18:00" };
            return (
              <div key={wd.value} className="flex items-center gap-3 flex-wrap">
                <label className="flex items-center gap-2 w-28 cursor-pointer">
                  <Checkbox
                    checked={enabled}
                    onCheckedChange={() => toggleDay(wd.value)}
                  />
                  <span className={cn("text-sm font-medium", !enabled && "text-muted-foreground line-through")}>
                    {wd.label}
                  </span>
                </label>
                <Input
                  type="time"
                  value={schedule.start}
                  onChange={(e) => updateDayTime(wd.value, "start", e.target.value)}
                  disabled={!enabled}
                  className="w-28"
                />
                <span className="text-muted-foreground text-sm">até</span>
                <Input
                  type="time"
                  value={schedule.end}
                  onChange={(e) => updateDayTime(wd.value, "end", e.target.value)}
                  disabled={!enabled}
                  className="w-28"
                />
              </div>
            );
          })}
        </CardContent>
      </Card>

      {/* Meta de SLA */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Settings className="h-5 w-5" />
            Meta de SLA
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-3">
            <Input
              type="number"
              min={1}
              value={slaTarget}
              onChange={(e) => setSlaTarget(Number(e.target.value))}
              className="w-32"
            />
            <span className="text-sm text-muted-foreground flex items-center gap-1">
              <Clock className="h-4 w-4" />
              {formatSLA(slaTarget)}
            </span>
          </div>
          <Button
            onClick={() => saveConfigMutation.mutate()}
            disabled={saveConfigMutation.isPending || !config}
            className="gap-2 mt-4"
          >
            <Save className="h-4 w-4" />
            Salvar Horários e Meta
          </Button>
        </CardContent>
      </Card>

      {/* Feriados */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <CalendarIcon className="h-5 w-5" />
            Feriados
          </CardTitle>
          <CardDescription>
            Datas que serão excluídas do cálculo de SLA
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Add holiday form */}
          <div className="flex flex-wrap items-end gap-3">
            <div className="space-y-1">
              <Label>Data</Label>
              <Popover open={holidayPopoverOpen} onOpenChange={setHolidayPopoverOpen}>
                <PopoverTrigger asChild>
                  <Button variant="outline" className={cn("w-[180px] justify-start text-left font-normal", !newHolidayDate && "text-muted-foreground")}>
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {newHolidayDate ? format(newHolidayDate, "dd/MM/yyyy") : "Selecionar data"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={newHolidayDate}
                    onSelect={(d) => { setNewHolidayDate(d); setHolidayPopoverOpen(false); }}
                    className="p-3 pointer-events-auto"
                    locale={ptBR}
                  />
                </PopoverContent>
              </Popover>
            </div>
            <div className="space-y-1 flex-1 min-w-[150px]">
              <Label>Nome do feriado</Label>
              <Input
                placeholder="Ex: Natal"
                value={newHolidayName}
                onChange={(e) => setNewHolidayName(e.target.value)}
              />
            </div>
            <Button
              onClick={() => addHolidayMutation.mutate()}
              disabled={addHolidayMutation.isPending || !newHolidayDate || !newHolidayName.trim()}
              size="sm"
              className="gap-1"
            >
              <Plus className="h-4 w-4" />
              Adicionar
            </Button>
          </div>

          {/* Holiday list */}
          {holidaysLoading ? (
            <p className="text-sm text-muted-foreground">Carregando feriados...</p>
          ) : !holidays || holidays.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nenhum feriado cadastrado</p>
          ) : (
            <div className="space-y-2">
              {holidays.map((h) => (
                <div key={h.id} className="flex items-center justify-between p-2 rounded-lg border">
                  <div className="flex items-center gap-3">
                    <Badge variant="outline">{format(new Date(h.holiday_date + "T12:00:00"), "dd/MM/yyyy")}</Badge>
                    <span className="text-sm">{h.name}</span>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-destructive"
                    onClick={() => deleteHolidayMutation.mutate(h.id)}
                    disabled={deleteHolidayMutation.isPending}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Agentes de Cadastro */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Users className="h-5 w-5" />
            Agentes de Cadastro
          </CardTitle>
          <CardDescription>
            Selecione quais colaboradores receberão cadastros pelo round-robin
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!colaboradores || colaboradores.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nenhum colaborador encontrado</p>
          ) : (
            <div className="space-y-3">
              {colaboradores.map((col) => {
                const existing = agentMap.get(col.user_id);
                const isAgent = existing?.is_active === true;
                return (
                  <label key={col.user_id} className="flex items-center gap-3 p-3 rounded-lg border cursor-pointer hover:bg-muted/50 transition-colors">
                    <Checkbox
                      checked={isAgent}
                      onCheckedChange={(checked) =>
                        toggleAgentMutation.mutate({
                          userId: col.user_id,
                          shouldBeAgent: !!checked,
                          existingAgent: existing,
                        })
                      }
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium">{col.name}</p>
                      <p className="text-xs text-muted-foreground truncate">{col.email}</p>
                    </div>
                    {isAgent && (
                      <Badge variant="default" className="gap-1">
                        <UserCheck className="h-3 w-3" />
                        Ativo
                      </Badge>
                    )}
                  </label>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
