import { useEffect, useState, useMemo } from "react";
import { motion } from "framer-motion";
import Confetti from "react-confetti";
import { Trophy, Target, Zap } from "lucide-react";

interface Goal {
  id: string;
  title: string;
  target_value: number;
  current_value: number;
  bonus_value?: number | null;
  description?: string | null;
}

interface TVQuarterlyGoalPanelProps {
  goal: Goal | null;
}

export function TVQuarterlyGoalPanel({ goal }: TVQuarterlyGoalPanelProps) {
  const [animatedValue, setAnimatedValue] = useState(0);
  const [showConfetti, setShowConfetti] = useState(false);

  const targetValue = goal?.target_value || 20000000;
  const currentValue = goal?.current_value || 0;
  const superMeta = goal?.bonus_value || targetValue * 1.15; // Super meta 15% acima
  
  const percentage = Math.min((currentValue / targetValue) * 100, 150);
  const isBatida = currentValue >= targetValue;
  const isSuperBatida = currentValue >= superMeta;

  // Formata valores em milhões
  const formatValue = (value: number) => {
    if (value >= 1000000) {
      return `${(value / 1000000).toFixed(1).replace(".0", "")}M`;
    }
    if (value >= 1000) {
      return `${(value / 1000).toFixed(0)}K`;
    }
    return value.toFixed(0);
  };

  // Animação do valor
  useEffect(() => {
    const duration = 2000;
    const steps = 60;
    const increment = percentage / steps;
    let current = 0;

    const timer = setInterval(() => {
      current += increment;
      if (current >= percentage) {
        setAnimatedValue(percentage);
        clearInterval(timer);
        
        if (isBatida) {
          setShowConfetti(true);
          setTimeout(() => setShowConfetti(false), 5000);
        }
      } else {
        setAnimatedValue(current);
      }
    }, duration / steps);

    return () => clearInterval(timer);
  }, [percentage, isBatida]);

  // Calcula o ângulo do velocímetro (0 a 180 graus)
  const gaugeAngle = useMemo(() => {
    return Math.min(animatedValue * 1.8, 180);
  }, [animatedValue]);

  // Cor do progresso
  const progressColor = useMemo(() => {
    if (isSuperBatida) return "#22c55e"; // Verde
    if (isBatida) return "#eab308"; // Amarelo/Dourado
    if (percentage > 75) return "#f97316"; // Laranja
    if (percentage > 50) return "#eab308"; // Amarelo
    return "#ef4444"; // Vermelho
  }, [percentage, isBatida, isSuperBatida]);

  if (!goal) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-white/50 text-2xl">Sem dados de meta trimestral</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-8 relative">
      {showConfetti && (
        <Confetti
          width={window.innerWidth}
          height={window.innerHeight}
          recycle={false}
          numberOfPieces={500}
          gravity={0.1}
          colors={["#ffd700", "#ff6b6b", "#4ecdc4", "#45b7d1", "#f7dc6f"]}
        />
      )}

      {/* Título */}
      <motion.div
        initial={{ opacity: 0, y: -30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="text-center mb-8"
      >
        <h1 className="text-4xl md:text-6xl font-black text-white tracking-tight">
          TODO DIA É DIA DE <span className="text-transparent bg-clip-text bg-gradient-to-r from-yellow-400 to-orange-500">FECHAMENTO</span>
        </h1>
        {goal.title && (
          <p className="text-xl text-white/60 mt-2">{goal.title}</p>
        )}
      </motion.div>

      {/* Meta atingida label */}
      {isBatida && (
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.5, type: "spring" }}
          className="absolute top-32 right-32"
        >
          <div className="bg-gradient-to-r from-green-500 to-emerald-600 text-white px-4 py-2 rounded-lg font-bold text-lg flex items-center gap-2">
            <Trophy className="h-5 w-5" />
            META ATINGIDA
          </div>
        </motion.div>
      )}

      {/* Velocímetro */}
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ delay: 0.3, duration: 0.5 }}
        className="relative w-[500px] h-[280px] md:w-[600px] md:h-[340px]"
      >
        {/* Fundo do velocímetro */}
        <svg viewBox="0 0 200 120" className="w-full h-full">
          <defs>
            {/* Gradiente do arco */}
            <linearGradient id="gaugeGradient" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#ef4444" />
              <stop offset="33%" stopColor="#f97316" />
              <stop offset="66%" stopColor="#eab308" />
              <stop offset="100%" stopColor="#22c55e" />
            </linearGradient>
            {/* Glow effect */}
            <filter id="glow">
              <feGaussianBlur stdDeviation="3" result="coloredBlur"/>
              <feMerge>
                <feMergeNode in="coloredBlur"/>
                <feMergeNode in="SourceGraphic"/>
              </feMerge>
            </filter>
          </defs>

          {/* Arco de fundo */}
          <path
            d="M 20 100 A 80 80 0 0 1 180 100"
            fill="none"
            stroke="rgba(255,255,255,0.1)"
            strokeWidth="16"
            strokeLinecap="round"
          />

          {/* Arco de progresso */}
          <motion.path
            d="M 20 100 A 80 80 0 0 1 180 100"
            fill="none"
            stroke="url(#gaugeGradient)"
            strokeWidth="16"
            strokeLinecap="round"
            filter="url(#glow)"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: animatedValue / 100 }}
            transition={{ duration: 2, ease: "easeOut" }}
          />

          {/* Marcadores */}
          <text x="15" y="115" fill="white" fontSize="8" fontWeight="bold">0</text>
          <text x="175" y="115" fill="white" fontSize="8" fontWeight="bold">{formatValue(targetValue)}</text>

          {/* Agulha */}
          <motion.g
            initial={{ rotate: -90 }}
            animate={{ rotate: gaugeAngle - 90 }}
            transition={{ duration: 2, ease: "easeOut" }}
            style={{ transformOrigin: "100px 100px" }}
          >
            <line
              x1="100"
              y1="100"
              x2="100"
              y2="35"
              stroke={progressColor}
              strokeWidth="4"
              strokeLinecap="round"
              filter="url(#glow)"
            />
          </motion.g>

          {/* Centro da agulha */}
          <circle cx="100" cy="100" r="8" fill={progressColor} filter="url(#glow)" />
          <circle cx="100" cy="100" r="4" fill="white" />
        </svg>

        {/* Valor atual no centro */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1 }}
          className="absolute bottom-0 left-1/2 -translate-x-1/2 text-center"
        >
          <p className="text-5xl md:text-7xl font-black text-white">
            {formatValue(currentValue)}
          </p>
        </motion.div>
      </motion.div>

      {/* Badge de meta batida */}
      {isBatida && (
        <motion.div
          initial={{ scale: 0, rotate: -10 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ delay: 2.5, type: "spring", bounce: 0.5 }}
          className="mt-4"
        >
          <div className="bg-gradient-to-r from-yellow-500 via-amber-500 to-orange-500 text-black font-black text-xl md:text-2xl px-8 py-3 rounded-full shadow-lg shadow-yellow-500/50 flex items-center gap-3">
            <span className="text-2xl">🏆</span>
            BATEMOS A META, PORRA!
            <span className="text-2xl">🏆</span>
          </div>
        </motion.div>
      )}

      {/* Cards de Meta e Super Meta */}
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.6 }}
        className="absolute bottom-24 right-12 md:right-24 flex flex-col gap-4"
      >
        <div className={`p-4 rounded-xl border-2 ${isBatida ? "border-green-500 bg-green-500/20" : "border-white/20 bg-white/5"}`}>
          <div className="flex items-center gap-2 mb-1">
            <Target className={`h-5 w-5 ${isBatida ? "text-green-400" : "text-white/60"}`} />
            <span className={`text-sm font-medium ${isBatida ? "text-green-400" : "text-white/60"}`}>META</span>
          </div>
          <p className="text-3xl md:text-4xl font-black text-white">{formatValue(targetValue)}</p>
        </div>

        <div className={`p-4 rounded-xl border-2 ${isSuperBatida ? "border-purple-500 bg-purple-500/20" : "border-white/20 bg-white/5"}`}>
          <div className="flex items-center gap-2 mb-1">
            <Zap className={`h-5 w-5 ${isSuperBatida ? "text-purple-400" : "text-white/60"}`} />
            <span className={`text-sm font-medium ${isSuperBatida ? "text-purple-400" : "text-white/60"}`}>SUPER</span>
          </div>
          <p className="text-3xl md:text-4xl font-black text-white">{formatValue(superMeta)}</p>
        </div>
      </motion.div>

      {/* Porcentagem */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.5 }}
        className="absolute bottom-24 left-12 md:left-24"
      >
        <p className="text-6xl md:text-8xl font-black text-transparent bg-clip-text bg-gradient-to-r from-white to-white/50">
          {Math.round(percentage)}%
        </p>
        <p className="text-white/40 text-lg">da meta</p>
      </motion.div>
    </div>
  );
}