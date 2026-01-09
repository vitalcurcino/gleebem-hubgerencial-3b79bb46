import { motion } from "framer-motion";

interface Meeting {
  id: string;
  title: string;
  scheduled_at: string;
  status: string;
  lead_name: string | null;
  owner_name: string | null;
}

interface TVMeetingsPanelProps {
  meetings: Meeting[];
  countMonth: number;
  countToday: number;
  countNext7Days: number;
  monthGoal?: number;
}

export function TVMeetingsPanel({
  countMonth,
  monthGoal = 0,
}: TVMeetingsPanelProps) {
  const hasGoal = monthGoal > 0;
  const isBatida = countMonth >= monthGoal;
  const percentage = monthGoal > 0 ? (countMonth / monthGoal) * 100 : 0;
  const percentageCapped = Math.min(percentage, 100);
  const faltam = Math.max(monthGoal - countMonth, 0);

  // Cor de fundo dinâmica baseada no progresso
  const getBackgroundColor = () => {
    if (percentage >= 100) {
      return "#0a1a14"; // Verde escuro
    } else if (percentage >= 50) {
      return "#1a1a0a"; // Amarelo escuro
    } else {
      return "#0a0a1a"; // Azul escuro
    }
  };

  // Cor do progresso
  const getProgressColor = () => {
    if (percentage >= 100) return "from-green-500 to-emerald-400";
    if (percentage >= 50) return "from-yellow-500 to-amber-400";
    return "from-blue-500 to-cyan-400";
  };

  // Cor do número grande baseada no progresso (vermelho -> amarelo -> verde)
  const getNumberColor = () => {
    if (percentage >= 100) {
      return "rgb(34, 197, 94)"; // green-500
    }
    if (percentage >= 50) {
      // Amarelo para verde (50% - 100%)
      const progress = (percentage - 50) / 50;
      const r = Math.round(234 + (34 - 234) * progress);
      const g = Math.round(179 + (197 - 179) * progress);
      const b = Math.round(8 + (94 - 8) * progress);
      return `rgb(${r}, ${g}, ${b})`;
    }
    // Vermelho para amarelo (0% - 50%)
    const progress = percentage / 50;
    const r = Math.round(239 + (234 - 239) * progress);
    const g = Math.round(68 + (179 - 68) * progress);
    const b = Math.round(68 + (8 - 68) * progress);
    return `rgb(${r}, ${g}, ${b})`;
  };

  const getNumberShadow = () => {
    if (percentage >= 100) {
      return "0 0 100px rgba(34, 197, 94, 0.4)";
    }
    if (percentage >= 50) {
      return "0 0 100px rgba(234, 179, 8, 0.4)";
    }
    return "0 0 100px rgba(239, 68, 68, 0.4)";
  };

  const monthName = new Date().toLocaleDateString("pt-BR", { month: "long" });

  return (
    <div 
      className="min-h-screen flex flex-col items-center justify-center relative overflow-hidden transition-colors duration-1000"
      style={{ backgroundColor: getBackgroundColor() }}
    >
      {/* Fundo decorativo com estrelas */}
      <div 
        className="absolute inset-0 opacity-30"
        style={{
          backgroundImage: `
            radial-gradient(1px 1px at 10% 10%, white 1px, transparent 1px),
            radial-gradient(1px 1px at 30% 80%, white 1px, transparent 1px),
            radial-gradient(1px 1px at 70% 20%, white 1px, transparent 1px),
            radial-gradient(1px 1px at 90% 60%, white 1px, transparent 1px),
            radial-gradient(1px 1px at 50% 40%, white 1px, transparent 1px),
            radial-gradient(1px 1px at 15% 55%, white 1px, transparent 1px),
            radial-gradient(1px 1px at 85% 35%, white 1px, transparent 1px)
          `,
          backgroundSize: "100px 100px, 150px 150px, 120px 120px, 80px 80px, 200px 200px, 130px 130px, 170px 170px",
        }}
      />

      {/* Título */}
      <motion.div
        initial={{ opacity: 0, y: -30 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center mb-12 z-10"
      >
        <h1 className="text-5xl md:text-6xl lg:text-7xl font-black text-white flex items-center justify-center gap-4 flex-wrap">
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-cyan-500 to-blue-500">
            REUNIÕES AGENDADAS
          </span>
          <motion.span 
            className="text-4xl md:text-5xl inline-block"
            animate={{ rotate: [0, 10, -10, 0] }}
            transition={{ duration: 2, repeat: Infinity, repeatDelay: 3, ease: "easeInOut" }}
          >
            📅
          </motion.span>
        </h1>
        <motion.p
          className="text-xl md:text-2xl text-gray-400 mt-2 capitalize"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
        >
          {monthName} {new Date().getFullYear()}
        </motion.p>
      </motion.div>

      {/* Container principal */}
      <div className="flex flex-col items-center gap-8 z-10 px-8 w-full max-w-4xl">
        {/* Número grande */}
        <motion.div
          initial={{ scale: 0.5, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.3, type: "spring" }}
          className="text-center"
        >
          <motion.p
            className="text-[12rem] md:text-[16rem] lg:text-[20rem] font-black leading-none transition-colors duration-1000"
            style={{ 
              color: getNumberColor(),
              textShadow: getNumberShadow()
            }}
          >
            {countMonth}
          </motion.p>
        </motion.div>

        {/* Barra de progresso */}
        {hasGoal && (
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="w-full max-w-2xl"
          >
            {/* Labels */}
            <div className="flex justify-between items-end mb-3">
              <div>
                <p className="text-white/50 text-sm font-medium uppercase tracking-wider">Progresso</p>
                <p className="text-4xl font-black text-white">{Math.round(percentage)}%</p>
              </div>
              <div className="text-right">
                <p className="text-white/50 text-sm font-medium uppercase tracking-wider">Meta</p>
                <p className="text-4xl font-black text-green-400">{monthGoal}</p>
              </div>
            </div>

            {/* Barra */}
            <div className="h-6 bg-white/10 rounded-full overflow-hidden backdrop-blur-sm">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${percentageCapped}%` }}
                transition={{ delay: 0.7, duration: 1.5, ease: "easeOut" }}
                className={`h-full rounded-full bg-gradient-to-r ${getProgressColor()} shadow-lg`}
                style={{ boxShadow: "0 0 30px rgba(59, 130, 246, 0.5)" }}
              />
            </div>

            {/* Status */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 1.2 }}
              className="mt-4 text-center"
            >
              {isBatida ? (
                <div className="inline-flex items-center gap-2 bg-gradient-to-r from-green-500 via-emerald-500 to-green-600 text-black font-black text-lg px-8 py-3 rounded-full shadow-lg shadow-green-500/40">
                  <span>🎯</span>
                  META BATIDA!
                  <span>🎯</span>
                </div>
              ) : (
                <p className="text-white/60 text-lg">
                  Faltam <span className="font-bold text-white text-2xl">{faltam}</span> para bater a meta
                </p>
              )}
            </motion.div>
          </motion.div>
        )}

        {/* Estado sem meta */}
        {!hasGoal && (
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5 }}
            className="text-white/40 text-lg"
          >
            Configure a meta "Reuniões Qualificadas e Agendadas" no PDI
          </motion.p>
        )}
      </div>
    </div>
  );
}
