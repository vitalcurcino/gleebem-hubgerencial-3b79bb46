import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { TVQuarterlyGoalPanel } from "@/components/tv/TVQuarterlyGoalPanel";
import { TVMonthlySalesPanel } from "@/components/tv/TVMonthlySalesPanel";
import { motion, AnimatePresence } from "framer-motion";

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
  super_meta: number;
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
        .in("title", ["Vendas Fechadas", "Super Vendas"]);
      
      if (error) throw error;
      if (!data || data.length === 0) return null;

      const grouped: Record<string, { target: number; current: number }> = {};
      
      data.forEach((goal) => {
        if (!grouped[goal.title]) {
          grouped[goal.title] = { 
            target: goal.target_value, 
            current: Number(goal.current_value) || 0 
          };
        }
      });

      const vendasFechadas = grouped["Vendas Fechadas"];
      const superVendas = grouped["Super Vendas"];

      if (!vendasFechadas) return null;

      const result: MonthlyGoal = {
        title: "Vendas Fechadas",
        target_value: vendasFechadas.target,
        current_value: vendasFechadas.current,
        super_meta: superVendas?.target || vendasFechadas.target * 1.15,
      };

      return result;
    },
    refetchInterval: 30000,
  });

  // Painéis disponíveis
  const panels = [
    { type: "quarterly-goal", data: quarterlyGoals || null },
    { type: "monthly-sales", data: monthlySalesGoal || null },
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
            <TVQuarterlyGoalPanel goal={currentPanel.data} />
          )}
          {currentPanel.type === "monthly-sales" && currentPanel.data && (
            <TVMonthlySalesPanel goal={currentPanel.data} />
          )}
        </motion.div>
      </AnimatePresence>

      {/* Indicadores de painéis */}
      {activePanels.length > 1 && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 flex gap-2">
          {activePanels.map((_, idx) => (
            <div
              key={idx}
              className={`w-3 h-3 rounded-full transition-all ${
                idx === currentPanelIndex 
                  ? "bg-white scale-125" 
                  : "bg-white/30"
              }`}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default TVDashboard;