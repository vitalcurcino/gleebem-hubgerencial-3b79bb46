import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { TVQuarterlyGoalPanel } from "@/components/tv/TVQuarterlyGoalPanel";
import { TVMonthlySalesPanel } from "@/components/tv/TVMonthlySalesPanel";
import { TVMeetingsPanel } from "@/components/tv/TVMeetingsPanel";
import { motion, AnimatePresence } from "framer-motion";
import { startOfMonth, endOfMonth, startOfDay, endOfDay, addDays } from "date-fns";

const ROTATION_INTERVAL = 15000; // 15 segundos por painel

interface AggregatedGoal {
  title: string;
  target_value: number;
  current_value: number;
  super_meta: number;
}

interface MonthlyGoal {
  title: string;
  target_value: number;
  current_value: number;
}

interface Meeting {
  id: string;
  title: string;
  scheduled_at: string;
  status: string;
  lead_name: string | null;
  owner_name: string | null;
}

interface MeetingsData {
  meetings: Meeting[];
  countMonth: number;
  countToday: number;
  countNext7Days: number;
  monthGoal?: number;
}

const TVDashboard = () => {
  const [currentPanelIndex, setCurrentPanelIndex] = useState(0);

  // Busca metas trimestrais agregadas do pdi_goals
  const { data: quarterlyGoals, isLoading } = useQuery({
    queryKey: ["tv-quarterly-goals"],
    queryFn: async () => {
      const now = new Date();
      const currentQuarter = Math.ceil((now.getMonth() + 1) / 3);
      const year = now.getFullYear();
      const quarterRef = `${year}-Q${currentQuarter}`;
      
      // Busca Meta Trimestral e Meta Desafio
      const { data, error } = await supabase
        .from("pdi_goals")
        .select("title, target_value, current_value")
        .eq("period_type", "trimestral")
        .eq("period_reference", quarterRef)
        .in("title", ["Meta Trimestral", "Meta Desafio"]);
      
      if (error) throw error;
      
      if (!data || data.length === 0) return null;

      // Como current_value é sincronizado, pega apenas um valor (não soma)
      const grouped: Record<string, { target: number; current: number }> = {};
      
      data.forEach((goal) => {
        if (!grouped[goal.title]) {
          grouped[goal.title] = { 
            target: goal.target_value, 
            current: Number(goal.current_value) || 0 
          };
        }
        // Não soma mais - todos têm o mesmo valor sincronizado
      });

      // Pega a meta trimestral como principal e meta desafio como super
      const metaTrimestral = grouped["Meta Trimestral"];
      const metaDesafio = grouped["Meta Desafio"];

      if (!metaTrimestral) return null;

      const result: AggregatedGoal = {
        title: "Meta Trimestral",
        target_value: metaTrimestral.target,
        current_value: metaTrimestral.current,
        super_meta: metaDesafio?.target || metaTrimestral.target * 1.15,
      };

      return result;
    },
    refetchInterval: 30000,
  });

  // Busca metas mensais de Vendas Fechadas
  const { data: monthlySalesGoal } = useQuery({
    queryKey: ["tv-monthly-sales-goal"],
    queryFn: async () => {
      const now = new Date();
      const year = now.getFullYear();
      const month = String(now.getMonth() + 1).padStart(2, "0");
      const monthRef = `${year}-${month}`;
      
      const { data, error } = await supabase
        .from("pdi_goals")
        .select("title, target_value, current_value")
        .eq("period_type", "mensal")
        .eq("period_reference", monthRef)
        .eq("title", "Vendas Fechadas");
      
      if (error) throw error;
      if (!data || data.length === 0) return null;

      // Pega o primeiro registro encontrado
      const vendasFechadas = data[0];

      const result: MonthlyGoal = {
        title: "Vendas Fechadas",
        target_value: vendasFechadas.target_value,
        current_value: Number(vendasFechadas.current_value) || 0,
      };

      return result;
    },
    refetchInterval: 30000,
  });

  // Busca dados de reuniões e meta mensal de reuniões
  const { data: meetingsData } = useQuery({
    queryKey: ["tv-meetings"],
    queryFn: async () => {
      const now = new Date();
      const year = now.getFullYear();
      const month = String(now.getMonth() + 1).padStart(2, "0");
      const monthRef = `${year}-${month}`;
      const monthStart = startOfMonth(now).toISOString();
      const monthEnd = endOfMonth(now).toISOString();
      const todayStart = startOfDay(now).toISOString();
      const todayEnd = endOfDay(now).toISOString();
      const next7End = endOfDay(addDays(now, 7)).toISOString();

      // Busca meta mensal de Reuniões Qualificadas e Agendadas
      const { data: goalData } = await supabase
        .from("pdi_goals")
        .select("target_value")
        .eq("period_type", "mensal")
        .eq("period_reference", monthRef)
        .eq("title", "Reuniões Qualificadas e Agendadas")
        .limit(1)
        .maybeSingle();

      // Busca reuniões agendadas do mês
      const { data: monthMeetings, error: monthError } = await supabase
        .from("meetings")
        .select("*")
        .eq("status", "scheduled")
        .gte("scheduled_at", monthStart)
        .lte("scheduled_at", monthEnd);

      if (monthError) throw monthError;

      // Conta reuniões de hoje
      const countToday = (monthMeetings || []).filter(m => {
        const scheduledAt = new Date(m.scheduled_at);
        return scheduledAt >= new Date(todayStart) && scheduledAt <= new Date(todayEnd);
      }).length;

      // Conta reuniões dos próximos 7 dias
      const countNext7Days = (monthMeetings || []).filter(m => {
        const scheduledAt = new Date(m.scheduled_at);
        return scheduledAt >= now && scheduledAt <= new Date(next7End);
      }).length;

      // Busca próximas reuniões ordenadas
      const { data: upcomingMeetings, error: upcomingError } = await supabase
        .from("meetings")
        .select("*")
        .eq("status", "scheduled")
        .gte("scheduled_at", now.toISOString())
        .order("scheduled_at", { ascending: true })
        .limit(10);

      if (upcomingError) throw upcomingError;

      return {
        meetings: upcomingMeetings || [],
        countMonth: monthMeetings?.length || 0,
        countToday,
        countNext7Days,
        monthGoal: goalData?.target_value,
      } as MeetingsData;
    },
    refetchInterval: 30000,
  });

  // Painéis disponíveis
  const panels = [
    { type: "quarterly-goal", data: quarterlyGoals || null },
    { type: "monthly-sales", data: monthlySalesGoal || null },
    { type: "meetings", data: meetingsData || null },
  ];

  const activePanels = panels.filter(p => p.data !== null);

  // Rotação automática
  useEffect(() => {
    if (activePanels.length <= 1) return;
    
    const interval = setInterval(() => {
      setCurrentPanelIndex((prev) => (prev + 1) % activePanels.length);
    }, ROTATION_INTERVAL);

    return () => clearInterval(interval);
  }, [activePanels.length]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-slate-900 to-black flex items-center justify-center">
        <div className="animate-pulse text-white text-2xl">Carregando...</div>
      </div>
    );
  }

  if (activePanels.length === 0) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-slate-900 to-black flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-4xl font-bold text-white mb-4">Nenhuma Meta Configurada</h1>
          <p className="text-gray-400 text-xl">Configure metas trimestrais "Meta Trimestral" e "Meta Desafio" no módulo PDI</p>
        </div>
      </div>
    );
  }

  const currentPanel = activePanels[currentPanelIndex];

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-slate-900 to-black overflow-hidden">
      <AnimatePresence mode="wait">
        <motion.div
          key={currentPanelIndex}
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 1.05 }}
          transition={{ duration: 0.5 }}
          className="min-h-screen"
        >
          {currentPanel.type === "quarterly-goal" && currentPanel.data && (
            <TVQuarterlyGoalPanel goal={currentPanel.data as AggregatedGoal} />
          )}
          {currentPanel.type === "monthly-sales" && currentPanel.data && (
            <TVMonthlySalesPanel goal={currentPanel.data as MonthlyGoal} />
          )}
          {currentPanel.type === "meetings" && currentPanel.data && (
            <TVMeetingsPanel
              meetings={(currentPanel.data as MeetingsData).meetings}
              countMonth={(currentPanel.data as MeetingsData).countMonth}
              countToday={(currentPanel.data as MeetingsData).countToday}
              countNext7Days={(currentPanel.data as MeetingsData).countNext7Days}
              monthGoal={(currentPanel.data as MeetingsData).monthGoal}
            />
          )}
        </motion.div>
      </AnimatePresence>

      {/* Indicadores de painéis - clicáveis */}
      {activePanels.length > 1 && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 flex gap-3">
          {activePanels.map((_, idx) => (
            <button
              key={idx}
              onClick={() => setCurrentPanelIndex(idx)}
              aria-label={`Ir para painel ${idx + 1}`}
              className={`w-4 h-4 rounded-full transition-all cursor-pointer hover:scale-125 focus:outline-none focus:ring-2 focus:ring-white/50 ${
                idx === currentPanelIndex 
                  ? "bg-white scale-125 shadow-lg shadow-white/30" 
                  : "bg-white/30 hover:bg-white/60"
              }`}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default TVDashboard;