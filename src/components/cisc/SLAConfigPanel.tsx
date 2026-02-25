import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Settings, Save, Clock } from "lucide-react";
import { toast } from "sonner";

const WEEKDAYS = [
  { value: 1, label: "Seg" },
  { value: 2, label: "Ter" },
  { value: 3, label: "Qua" },
  { value: 4, label: "Qui" },
  { value: 5, label: "Sex" },
  { value: 6, label: "Sáb" },
  { value: 7, label: "Dom" },
];

type SLAConfig = {
  id: string;
  start_time: string;
  end_time: string;
  working_days: number[];
  sla_target_minutes: number;
  updated_by: string | null;
  updated_at: string;
};

export function SLAConfigPanel() {
  const queryClient = useQueryClient();
  const [startTime, setStartTime] = useState("08:00");
  const [endTime, setEndTime] = useState("18:00");
  const [workingDays, setWorkingDays] = useState<number[]>([1, 2, 3, 4, 5]);
  const [slaTarget, setSlaTarget] = useState(120);

  const { data: config, isLoading } = useQuery({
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

  useEffect(() => {
    if (config) {
      setStartTime(config.start_time?.slice(0, 5) || "08:00");
      setEndTime(config.end_time?.slice(0, 5) || "18:00");
      setWorkingDays(config.working_days || [1, 2, 3, 4, 5]);
      setSlaTarget(config.sla_target_minutes || 120);
    }
  }, [config]);

  const saveMutation = useMutation({
    mutationFn: async () => {
      const { data: { session } } = await supabase.auth.getSession();
      const { error } = await (supabase as any)
        .from("sla_business_hours")
        .update({
          start_time: startTime,
          end_time: endTime,
          working_days: workingDays,
          sla_target_minutes: slaTarget,
          updated_by: session?.user?.id,
          updated_at: new Date().toISOString(),
        })
        .eq("id", config!.id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["sla-config"] });
      toast.success("Configuração de SLA salva!");
    },
    onError: () => {
      toast.error("Erro ao salvar configuração");
    },
  });

  const toggleDay = (day: number) => {
    setWorkingDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day].sort()
    );
  };

  if (isLoading) {
    return <div className="text-center py-8 text-muted-foreground">Carregando...</div>;
  }

  const formatSLA = (minutes: number) => {
    if (minutes < 60) return `${minutes} minutos`;
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return m > 0 ? `${h}h ${m}min` : `${h} hora${h > 1 ? "s" : ""}`;
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <Settings className="h-5 w-5" />
          Configuração de SLA
        </CardTitle>
        <CardDescription>
          Defina o horário comercial e a meta de SLA para cálculo do tempo de resposta dos cadastros
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="start-time">Início do expediente</Label>
            <Input
              id="start-time"
              type="time"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="end-time">Fim do expediente</Label>
            <Input
              id="end-time"
              type="time"
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label>Dias úteis</Label>
          <div className="flex flex-wrap gap-3">
            {WEEKDAYS.map((day) => (
              <label key={day.value} className="flex items-center gap-2 cursor-pointer">
                <Checkbox
                  checked={workingDays.includes(day.value)}
                  onCheckedChange={() => toggleDay(day.value)}
                />
                <span className="text-sm">{day.label}</span>
              </label>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="sla-target">Meta de SLA (minutos)</Label>
          <div className="flex items-center gap-3">
            <Input
              id="sla-target"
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
        </div>

        <Button
          onClick={() => saveMutation.mutate()}
          disabled={saveMutation.isPending || !config}
          className="gap-2"
        >
          <Save className="h-4 w-4" />
          Salvar Configuração
        </Button>
      </CardContent>
    </Card>
  );
}
