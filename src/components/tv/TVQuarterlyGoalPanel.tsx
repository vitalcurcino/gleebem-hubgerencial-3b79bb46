import { useEffect, useState, useMemo } from "react";
import { motion } from "framer-motion";
import Confetti from "react-confetti";
import { Trophy, Target, Zap } from "lucide-react";

interface Goal {
  title: string;
  target_value: number;
  current_value: number;
  super_meta: number;
}

interface TVQuarterlyGoalPanelProps {
  goal: Goal;
}

export function TVQuarterlyGoalPanel({ goal }: TVQuarterlyGoalPanelProps) {
  const [animatedValue, setAnimatedValue] = useState(0);
  const [showConfetti, setShowConfetti] = useState(false);

  const targetValue = goal?.target_value ?? 0;
  const currentValue = goal?.current_value ?? 0;
  const superMeta = goal?.super_meta ?? targetValue;
  
  const percentage = targetValue > 0 ? Math.min((currentValue / targetValue) * 100, 150) : 0;
  const isBatida = targetValue > 0 && currentValue >= targetValue;
  const isSuperBatida = superMeta > 0 && currentValue >= superMeta;

  // Formata valores em R$ brasileiro
  const formatCurrency = (value: number | undefined | null) => {
    const v = value ?? 0;
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(v);
  };

  // Formata valores resumidos (1.9M, 2.1M)
  const formatShort = (value: number | undefined | null) => {
    const v = value ?? 0;
    if (v >= 1000000) {
      return `${(v / 1000000).toFixed(1).replace(".", ",")}M`;
    }
    if (v >= 1000) {
      return `${(v / 1000).toFixed(0)}K`;
    }
    return v.toFixed(0);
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

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-8 relative overflow-hidden">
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
        className="text-center mb-12"
      >
        <h1 className="text-4xl md:text-6xl font-black text-white tracking-tight">
          TODO DIA É DIA DE <span className="text-transparent bg-clip-text bg-gradient-to-r from-yellow-400 to-orange-500">FECHAMENTO</span>
        </h1>
        {goal?.title && (
          <p className="text-xl text-white/60 mt-2">{goal.title}</p>
        )}
      </motion.div>

      {/* Container central */}
      <div className="flex items-center justify-center gap-16 w-full max-w-6xl">
        {/* Porcentagem à esquerda */}
        <motion.div
          initial={{ opacity: 0, x: -50 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 1.5 }}
          className="text-left"
        >
          <p className="text-7xl md:text-9xl font-black text-transparent bg-clip-text bg-gradient-to-b from-white to-white/40">
            {Math.round(percentage)}%
          </p>
          <p className="text-white/40 text-xl mt-2">da meta</p>
        </motion.div>

        {/* Velocímetro central */}
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.3, duration: 0.5 }}
          className="relative flex flex-col items-center"
        >
          <svg viewBox="0 0 260 150" className="w-[420px] md:w-[520px]">
            <defs>
              {/* Gradiente do arco */}
              <linearGradient id="gaugeGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#ef4444" />
                <stop offset="50%" stopColor="#eab308" />
                <stop offset="100%" stopColor="#22c55e" />
              </linearGradient>
              {/* Glow effect */}
              <filter id="glow">
                <feGaussianBlur stdDeviation="2" result="coloredBlur"/>
                <feMerge>
                  <feMergeNode in="coloredBlur"/>
                  <feMergeNode in="SourceGraphic"/>
                </feMerge>
              </filter>
            </defs>

            {/* Arco de fundo */}
            <path
              d="M 40 105 A 90 90 0 0 1 220 105"
              fill="none"
              stroke="rgba(255,255,255,0.1)"
              strokeWidth="14"
              strokeLinecap="round"
            />

            {/* Arco de progresso */}
            <motion.path
              d="M 40 105 A 90 90 0 0 1 220 105"
              fill="none"
              stroke="url(#gaugeGradient)"
              strokeWidth="14"
              strokeLinecap="round"
              filter="url(#glow)"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: Math.min(animatedValue / 100, 1) }}
              transition={{ duration: 2, ease: "easeOut" }}
            />

            {/* Marcadores de tick */}
            {/* Tick 0 */}
            <line x1="40" y1="105" x2="40" y2="118" stroke="white" strokeWidth="2" />
            {/* Tick Meta */}
            <line x1="195" y1="30" x2="202" y2="38" stroke="#eab308" strokeWidth="2" />
            {/* Tick Super */}
            <line x1="220" y1="105" x2="220" y2="118" stroke="#22c55e" strokeWidth="2" />

            {/* Marcador R$ 0 - esquerda */}
            <text x="40" y="135" fill="rgba(255,255,255,0.7)" fontSize="10" fontWeight="600" textAnchor="middle">R$ 0</text>
            
            {/* Marcador Meta (1.97M) - posição ~94% do arco */}
            <text x="210" y="32" fill="#eab308" fontSize="10" fontWeight="bold" textAnchor="start">R$ 1.970.000</text>
            
            {/* Marcador Super Meta (2.1M) - final */}
            <text x="220" y="135" fill="#22c55e" fontSize="10" fontWeight="bold" textAnchor="middle">R$ 2.100.000</text>

            {/* Agulha */}
            <motion.g
              initial={{ rotate: -90 }}
              animate={{ rotate: gaugeAngle - 90 }}
              transition={{ duration: 2, ease: "easeOut" }}
              style={{ transformOrigin: "130px 105px" }}
            >
              <polygon
                points="130,30 125,105 135,105"
                fill={progressColor}
                filter="url(#glow)"
              />
            </motion.g>

            {/* Centro da agulha */}
            <circle cx="130" cy="105" r="12" fill={progressColor} filter="url(#glow)" />
            <circle cx="130" cy="105" r="6" fill="white" />
          </svg>

          {/* Valor atual abaixo do velocímetro */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1 }}
            className="text-center mt-4"
          >
            <p className="text-4xl md:text-5xl font-black text-white">
              {formatCurrency(currentValue)}
            </p>
            <p className="text-white/50 text-lg mt-1">Realizado</p>
          </motion.div>
        </motion.div>

        {/* Cards de Meta e Super Meta à direita */}
        <motion.div
          initial={{ opacity: 0, x: 50 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.6 }}
          className="flex flex-col gap-4"
        >
          <div className={`p-5 rounded-xl border-2 transition-all ${isBatida ? "border-green-500 bg-green-500/20" : "border-white/20 bg-white/5"}`}>
            <div className="flex items-center gap-2 mb-2">
              <Target className={`h-5 w-5 ${isBatida ? "text-green-400" : "text-white/60"}`} />
              <span className={`text-sm font-medium ${isBatida ? "text-green-400" : "text-white/60"}`}>META</span>
            </div>
            <p className="text-3xl md:text-4xl font-black text-white">{formatCurrency(targetValue)}</p>
          </div>

          <div className={`p-5 rounded-xl border-2 transition-all ${isSuperBatida ? "border-purple-500 bg-purple-500/20" : "border-white/20 bg-white/5"}`}>
            <div className="flex items-center gap-2 mb-2">
              <Zap className={`h-5 w-5 ${isSuperBatida ? "text-purple-400" : "text-white/60"}`} />
              <span className={`text-sm font-medium ${isSuperBatida ? "text-purple-400" : "text-white/60"}`}>SUPER META</span>
            </div>
            <p className="text-3xl md:text-4xl font-black text-white">{formatCurrency(superMeta)}</p>
          </div>
        </motion.div>
      </div>

      {/* Badge de meta atingida */}
      {isBatida && (
        <motion.div
          initial={{ scale: 0, rotate: -10 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ delay: 2.5, type: "spring", bounce: 0.5 }}
          className="absolute top-8 right-8"
        >
          <div className="bg-gradient-to-r from-green-500 to-emerald-600 text-white px-6 py-3 rounded-xl font-bold text-xl flex items-center gap-3 shadow-lg shadow-green-500/30">
            <Trophy className="h-6 w-6" />
            META ATINGIDA!
          </div>
        </motion.div>
      )}

      {/* Badge Super Meta */}
      {isSuperBatida && (
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: 3, type: "spring", bounce: 0.5 }}
          className="mt-8"
        >
          <div className="bg-gradient-to-r from-yellow-500 via-amber-500 to-orange-500 text-black font-black text-xl md:text-2xl px-8 py-3 rounded-full shadow-lg shadow-yellow-500/50 flex items-center gap-3">
            <span className="text-2xl">🏆</span>
            BATEMOS A SUPER META!
            <span className="text-2xl">🏆</span>
          </div>
        </motion.div>
      )}
    </div>
  );
}