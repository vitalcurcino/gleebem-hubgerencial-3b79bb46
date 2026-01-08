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
  const [animatedPercentage, setAnimatedPercentage] = useState(0);
  const [showConfetti, setShowConfetti] = useState(false);

  const targetValue = goal?.target_value ?? 0;
  const currentValue = goal?.current_value ?? 0;
  const superMeta = goal?.super_meta ?? targetValue;
  
  // Calcula porcentagem baseada na super meta como 100%
  const percentage = superMeta > 0 ? Math.min((currentValue / superMeta) * 100, 100) : 0;
  const percentageOfTarget = targetValue > 0 ? (currentValue / targetValue) * 100 : 0;
  const isBatida = targetValue > 0 && currentValue >= targetValue;
  const isSuperBatida = superMeta > 0 && currentValue >= superMeta;

  // Posição da marca da meta no arco (94% de 2.1M = 1.97M)
  const metaPosition = superMeta > 0 ? (targetValue / superMeta) * 100 : 94;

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

  // Animação do valor
  useEffect(() => {
    const duration = 2000;
    const steps = 60;
    const increment = percentage / steps;
    let current = 0;

    const timer = setInterval(() => {
      current += increment;
      if (current >= percentage) {
        setAnimatedPercentage(percentage);
        clearInterval(timer);
        
        if (isBatida) {
          setShowConfetti(true);
          setTimeout(() => setShowConfetti(false), 5000);
        }
      } else {
        setAnimatedPercentage(current);
      }
    }, duration / steps);

    return () => clearInterval(timer);
  }, [percentage, isBatida]);

  // Cor do progresso baseada na porcentagem da meta
  const progressColor = useMemo(() => {
    if (isSuperBatida) return "#22c55e";
    if (isBatida) return "#22c55e";
    if (percentageOfTarget > 75) return "#eab308";
    if (percentageOfTarget > 50) return "#f97316";
    return "#ef4444";
  }, [percentageOfTarget, isBatida, isSuperBatida]);

  // Calcula o ângulo do arco (0 a 180 graus)
  const needleAngle = useMemo(() => {
    return -90 + (animatedPercentage * 1.8);
  }, [animatedPercentage]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-8 relative overflow-hidden bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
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
        className="text-center mb-16"
      >
        <h1 className="text-5xl md:text-7xl font-black text-white tracking-tight">
          TODO DIA É DIA DE <span className="text-transparent bg-clip-text bg-gradient-to-r from-yellow-400 to-orange-500">FECHAMENTO</span>
        </h1>
        {goal?.title && (
          <p className="text-2xl text-white/50 mt-4 font-medium">{goal.title}</p>
        )}
      </motion.div>

      {/* Container principal */}
      <div className="flex items-center justify-center gap-20 w-full max-w-7xl">
        
        {/* Velocímetro central */}
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.3, duration: 0.5 }}
          className="relative flex flex-col items-center"
        >
          {/* SVG do velocímetro */}
          <div className="relative">
            <svg viewBox="0 0 300 180" className="w-[500px] md:w-[600px]">
              <defs>
                <linearGradient id="arcGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#ef4444" />
                  <stop offset="40%" stopColor="#f97316" />
                  <stop offset="70%" stopColor="#eab308" />
                  <stop offset="94%" stopColor="#eab308" />
                  <stop offset="100%" stopColor="#22c55e" />
                </linearGradient>
                <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
                  <feGaussianBlur stdDeviation="3" result="coloredBlur"/>
                  <feMerge>
                    <feMergeNode in="coloredBlur"/>
                    <feMergeNode in="SourceGraphic"/>
                  </feMerge>
                </filter>
                <filter id="shadow">
                  <feDropShadow dx="0" dy="2" stdDeviation="3" floodOpacity="0.3"/>
                </filter>
              </defs>

              {/* Arco de fundo */}
              <path
                d="M 30 150 A 120 120 0 0 1 270 150"
                fill="none"
                stroke="rgba(255,255,255,0.08)"
                strokeWidth="20"
                strokeLinecap="round"
              />

              {/* Arco de progresso animado */}
              <motion.path
                d="M 30 150 A 120 120 0 0 1 270 150"
                fill="none"
                stroke="url(#arcGradient)"
                strokeWidth="20"
                strokeLinecap="round"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: animatedPercentage / 100 }}
                transition={{ duration: 2, ease: "easeOut" }}
              />

              {/* Agulha */}
              <motion.g
                initial={{ rotate: -90 }}
                animate={{ rotate: needleAngle }}
                transition={{ duration: 2, ease: "easeOut" }}
                style={{ transformOrigin: "150px 150px" }}
              >
                <line
                  x1="150"
                  y1="150"
                  x2="150"
                  y2="50"
                  stroke={progressColor}
                  strokeWidth="6"
                  strokeLinecap="round"
                  filter="url(#glow)"
                />
                <polygon
                  points="150,45 143,65 157,65"
                  fill={progressColor}
                  filter="url(#glow)"
                />
              </motion.g>

              {/* Centro da agulha */}
              <circle cx="150" cy="150" r="16" fill="#1e293b" stroke={progressColor} strokeWidth="4" />
              <circle cx="150" cy="150" r="8" fill={progressColor} />
            </svg>

            {/* Labels abaixo do arco */}
            <div className="absolute bottom-0 left-0 right-0 flex justify-between px-4">
              <span className="text-white/60 text-lg font-semibold">R$ 0</span>
              <span className="text-green-400 text-lg font-bold">{formatCurrency(superMeta)}</span>
            </div>

            {/* Marcador da meta no arco */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 1 }}
              className="absolute"
              style={{
                top: "15%",
                right: "12%",
              }}
            >
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-yellow-500 rounded-full animate-pulse" />
                <span className="text-yellow-500 font-bold text-lg whitespace-nowrap">
                  {formatCurrency(targetValue)}
                </span>
              </div>
            </motion.div>
          </div>

          {/* Valor realizado */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1 }}
            className="text-center mt-8"
          >
            <p className="text-5xl md:text-6xl font-black text-white">
              {formatCurrency(currentValue)}
            </p>
            <p className="text-white/40 text-xl mt-2">Realizado</p>
          </motion.div>
        </motion.div>

        {/* Painel lateral direito */}
        <motion.div
          initial={{ opacity: 0, x: 50 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.6 }}
          className="flex flex-col gap-6"
        >
          {/* Porcentagem */}
          <div className="text-center mb-4">
            <motion.p 
              className="text-8xl md:text-9xl font-black"
              style={{ color: progressColor }}
            >
              {Math.round(percentageOfTarget)}%
            </motion.p>
            <p className="text-white/40 text-xl">da meta</p>
          </div>

          {/* Card Meta */}
          <div className={`p-6 rounded-2xl border-2 transition-all backdrop-blur-sm ${
            isBatida 
              ? "border-green-500 bg-green-500/10 shadow-lg shadow-green-500/20" 
              : "border-white/10 bg-white/5"
          }`}>
            <div className="flex items-center gap-2 mb-2">
              <Target className={`h-5 w-5 ${isBatida ? "text-green-400" : "text-white/50"}`} />
              <span className={`text-sm font-semibold uppercase tracking-wider ${isBatida ? "text-green-400" : "text-white/50"}`}>
                Meta
              </span>
              {isBatida && <Trophy className="h-5 w-5 text-yellow-400 ml-auto" />}
            </div>
            <p className="text-3xl md:text-4xl font-black text-white">{formatCurrency(targetValue)}</p>
          </div>

          {/* Card Super Meta */}
          <div className={`p-6 rounded-2xl border-2 transition-all backdrop-blur-sm ${
            isSuperBatida 
              ? "border-purple-500 bg-purple-500/10 shadow-lg shadow-purple-500/20" 
              : "border-white/10 bg-white/5"
          }`}>
            <div className="flex items-center gap-2 mb-2">
              <Zap className={`h-5 w-5 ${isSuperBatida ? "text-purple-400" : "text-white/50"}`} />
              <span className={`text-sm font-semibold uppercase tracking-wider ${isSuperBatida ? "text-purple-400" : "text-white/50"}`}>
                Super Meta
              </span>
              {isSuperBatida && <span className="ml-auto text-2xl">🔥</span>}
            </div>
            <p className="text-3xl md:text-4xl font-black text-white">{formatCurrency(superMeta)}</p>
          </div>
        </motion.div>
      </div>

      {/* Badge de meta atingida */}
      {isBatida && !isSuperBatida && (
        <motion.div
          initial={{ scale: 0, y: 50 }}
          animate={{ scale: 1, y: 0 }}
          transition={{ delay: 2.5, type: "spring", bounce: 0.5 }}
          className="mt-12"
        >
          <div className="bg-gradient-to-r from-green-500 to-emerald-600 text-white font-black text-2xl px-10 py-4 rounded-full shadow-2xl shadow-green-500/30 flex items-center gap-4">
            <Trophy className="h-8 w-8" />
            META ATINGIDA!
            <Trophy className="h-8 w-8" />
          </div>
        </motion.div>
      )}

      {/* Badge Super Meta */}
      {isSuperBatida && (
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: 2.5, type: "spring", bounce: 0.5 }}
          className="mt-12"
        >
          <div className="bg-gradient-to-r from-yellow-500 via-amber-500 to-orange-500 text-black font-black text-2xl md:text-3xl px-10 py-4 rounded-full shadow-2xl shadow-yellow-500/40 flex items-center gap-4">
            <span className="text-3xl">🏆</span>
            SUPER META BATIDA!
            <span className="text-3xl">🏆</span>
          </div>
        </motion.div>
      )}
    </div>
  );
}