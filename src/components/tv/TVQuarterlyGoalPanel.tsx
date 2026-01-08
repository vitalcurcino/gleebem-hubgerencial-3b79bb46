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
  
  // Porcentagem baseada na META (não super meta)
  const percentage = targetValue > 0 ? (currentValue / targetValue) * 100 : 0;
  const displayPercentage = Math.min(percentage, 120); // Limita em 120% para o visual
  const isBatida = targetValue > 0 && currentValue >= targetValue;
  const isSuperBatida = superMeta > 0 && currentValue >= superMeta;

  // Formata valores em formato curto (1.9M, 2.1M)
  const formatShort = (value: number | undefined | null) => {
    const v = value ?? 0;
    if (v >= 1000000) {
      const millions = v / 1000000;
      return `${millions.toFixed(1).replace(".", ",")}M`;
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
    const targetAnim = Math.min(percentage, 100); // Anima até 100% no arco
    const increment = targetAnim / steps;
    let current = 0;

    const timer = setInterval(() => {
      current += increment;
      if (current >= targetAnim) {
        setAnimatedPercentage(targetAnim);
        clearInterval(timer);
        
        if (isBatida) {
          setShowConfetti(true);
          setTimeout(() => setShowConfetti(false), 6000);
        }
      } else {
        setAnimatedPercentage(current);
      }
    }, duration / steps);

    return () => clearInterval(timer);
  }, [percentage, isBatida]);

  // Cor do progresso
  const progressColor = useMemo(() => {
    if (isSuperBatida) return "#22c55e";
    if (isBatida) return "#22c55e";
    if (percentage > 75) return "#eab308";
    if (percentage > 50) return "#f97316";
    return "#ef4444";
  }, [percentage, isBatida, isSuperBatida]);

  // Ângulo da agulha (0 a 180 graus)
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
          colors={["#ffd700", "#ff6b6b", "#4ecdc4", "#45b7d1", "#f7dc6f", "#a855f7"]}
        />
      )}

      {/* Título */}
      <motion.div
        initial={{ opacity: 0, y: -30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="text-center mb-8"
      >
        <h1 className="text-4xl md:text-6xl font-black text-white tracking-tight flex items-center justify-center gap-4">
          TODO DIA É DIA DE <span className="text-transparent bg-clip-text bg-gradient-to-r from-yellow-400 to-orange-500">FECHAMENTO</span>
          <span className="text-4xl">🔥</span>
        </h1>
      </motion.div>

      {/* Container principal */}
      <div className="flex items-center justify-center gap-12 w-full max-w-6xl">
        
        {/* Velocímetro central */}
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.3, duration: 0.5 }}
          className="relative flex flex-col items-center"
        >
          {/* Label META ATINGIDA no topo */}
          {isBatida && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 1.5 }}
              className="mb-2"
            >
              <span className="text-green-400 text-sm font-bold uppercase tracking-widest">
                ✓ META ATINGIDA
              </span>
            </motion.div>
          )}

          {/* Valor atual grande no topo */}
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.8 }}
            className="mb-4"
          >
            <p className="text-6xl md:text-8xl font-black text-white">
              {formatShort(currentValue)}
            </p>
          </motion.div>

          {/* SVG do velocímetro */}
          <div className="relative">
            <svg viewBox="0 0 300 160" className="w-[450px] md:w-[550px]">
              <defs>
                <linearGradient id="arcGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#ef4444" />
                  <stop offset="35%" stopColor="#f97316" />
                  <stop offset="65%" stopColor="#eab308" />
                  <stop offset="100%" stopColor="#22c55e" />
                </linearGradient>
                <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
                  <feGaussianBlur stdDeviation="4" result="coloredBlur"/>
                  <feMerge>
                    <feMergeNode in="coloredBlur"/>
                    <feMergeNode in="SourceGraphic"/>
                  </feMerge>
                </filter>
              </defs>

              {/* Arco de fundo */}
              <path
                d="M 30 140 A 120 120 0 0 1 270 140"
                fill="none"
                stroke="rgba(255,255,255,0.08)"
                strokeWidth="24"
                strokeLinecap="round"
              />

              {/* Arco de progresso */}
              <motion.path
                d="M 30 140 A 120 120 0 0 1 270 140"
                fill="none"
                stroke="url(#arcGradient)"
                strokeWidth="24"
                strokeLinecap="round"
                filter="url(#glow)"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: animatedPercentage / 100 }}
                transition={{ duration: 2, ease: "easeOut" }}
              />

              {/* Agulha */}
              <motion.g
                initial={{ rotate: -90 }}
                animate={{ rotate: needleAngle }}
                transition={{ duration: 2, ease: "easeOut" }}
                style={{ transformOrigin: "150px 140px" }}
              >
                <line
                  x1="150"
                  y1="140"
                  x2="150"
                  y2="45"
                  stroke="white"
                  strokeWidth="5"
                  strokeLinecap="round"
                  filter="url(#glow)"
                />
              </motion.g>

              {/* Centro */}
              <circle cx="150" cy="140" r="12" fill="#1e293b" stroke="white" strokeWidth="3" />
            </svg>

            {/* Labels do arco */}
            <div className="absolute bottom-2 left-0 right-0 flex justify-between px-6">
              <span className="text-white/50 text-lg font-bold">0</span>
              <span className="text-green-400 text-lg font-bold">{formatShort(targetValue)}</span>
            </div>
          </div>

          {/* Badge central */}
          {isBatida && (
            <motion.div
              initial={{ scale: 0, rotate: -10 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ delay: 2, type: "spring", bounce: 0.5 }}
              className="mt-6"
            >
              <div className="bg-gradient-to-r from-yellow-500 via-amber-500 to-orange-500 text-black font-black text-lg md:text-xl px-8 py-3 rounded-full shadow-2xl shadow-yellow-500/40 flex items-center gap-3">
                <span className="text-2xl">🏆</span>
                BATEMOS A META, PORRA!
                <span className="text-2xl">🏆</span>
              </div>
            </motion.div>
          )}
        </motion.div>

        {/* Cards laterais */}
        <motion.div
          initial={{ opacity: 0, x: 50 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.6 }}
          className="flex flex-col gap-6"
        >
          {/* Card Meta */}
          <div className={`p-6 rounded-2xl border-2 transition-all min-w-[200px] ${
            isBatida 
              ? "border-green-500/50 bg-green-500/10" 
              : "border-white/10 bg-white/5"
          }`}>
            <div className="flex items-center gap-2 mb-1">
              <Target className={`h-5 w-5 ${isBatida ? "text-green-400" : "text-white/40"}`} />
              <span className={`text-sm font-bold uppercase tracking-wider ${isBatida ? "text-green-400" : "text-white/40"}`}>
                Meta
              </span>
            </div>
            <p className="text-4xl md:text-5xl font-black text-white">{formatShort(targetValue)}</p>
          </div>

          {/* Card Super Meta */}
          <div className={`p-6 rounded-2xl border-2 transition-all min-w-[200px] ${
            isSuperBatida 
              ? "border-purple-500/50 bg-purple-500/10" 
              : "border-white/10 bg-white/5"
          }`}>
            <div className="flex items-center gap-2 mb-1">
              <Zap className={`h-5 w-5 ${isSuperBatida ? "text-purple-400" : "text-white/40"}`} />
              <span className={`text-sm font-bold uppercase tracking-wider ${isSuperBatida ? "text-purple-400" : "text-white/40"}`}>
                Super
              </span>
            </div>
            <p className="text-4xl md:text-5xl font-black text-white">{formatShort(superMeta)}</p>
          </div>
        </motion.div>
      </div>

      {/* Super Meta Badge */}
      {isSuperBatida && (
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: 3, type: "spring", bounce: 0.5 }}
          className="mt-8"
        >
          <div className="bg-gradient-to-r from-purple-600 via-pink-500 to-purple-600 text-white font-black text-xl md:text-2xl px-10 py-4 rounded-full shadow-2xl shadow-purple-500/40 flex items-center gap-4 animate-pulse">
            <span className="text-3xl">🚀</span>
            SUPER META DESTRUÍDA!
            <span className="text-3xl">🚀</span>
          </div>
        </motion.div>
      )}
    </div>
  );
}