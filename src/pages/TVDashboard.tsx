import { useEffect, useState, useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { TVQuarterlyGoalPanel } from "@/components/tv/TVQuarterlyGoalPanel";
import { motion, AnimatePresence } from "framer-motion";

const ROTATION_INTERVAL = 15000; // 15 segundos por painel

const TVDashboard = () => {
  const [currentPanelIndex, setCurrentPanelIndex] = useState(0);

  // Busca metas trimestrais do pdi_goals
  const { data: quarterlyGoals, isLoading } = useQuery({
    queryKey: ["tv-quarterly-goals"],
    queryFn: async () => {
      const now = new Date();
      const currentQuarter = Math.ceil((now.getMonth() + 1) / 3);
      const year = now.getFullYear();
      const quarterRef = `${year}-Q${currentQuarter}`;
      
      const { data, error } = await supabase
        .from("pdi_goals")
        .select("*")
        .eq("period_type", "trimestral")
        .eq("period_reference", quarterRef)
        .eq("goal_type", "coletivo");
      
      if (error) throw error;
      return data || [];
    },
    refetchInterval: 30000, // Atualiza a cada 30 segundos
  });

  // Painéis disponíveis
  const panels = [
    { type: "quarterly-goal", data: quarterlyGoals?.[0] || null },
    // Adicione mais painéis aqui conforme necessário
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
          <p className="text-gray-400 text-xl">Configure metas trimestrais coletivas no módulo PDI</p>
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
          {currentPanel.type === "quarterly-goal" && (
            <TVQuarterlyGoalPanel goal={currentPanel.data} />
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