import { useEffect, useState, useMemo } from "react";
import { motion } from "framer-motion";
import Confetti from "react-confetti";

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
  
  const percentage = targetValue > 0 ? (currentValue / targetValue) * 100 : 0;
  const isBatida = currentValue >= targetValue;
  const isSuperBatida = currentValue >= superMeta;

  // Formata em milhões (1,97M, 2,10M)
  const formatMillions = (value: number) => {
    if (value >= 1000000) {
      const m = value / 1000000;
      if (m % 1 === 0) return `${m}M`;
      return `${m.toFixed(2).replace(".", ",")}M`;
    }
    if (value >= 1000) return `${(value / 1000).toFixed(0)}K`;
    return value.toString();
  };

  // Animação
  useEffect(() => {
    const duration = 2000;
    const steps = 60;
    const target = Math.min(percentage, 100);
    const increment = target / steps;
    let current = 0;

    const timer = setInterval(() => {
      current += increment;
      if (current >= target) {
        setAnimatedPercentage(target);
        clearInterval(timer);
        if (isBatida) {
          setShowConfetti(true);
          setTimeout(() => setShowConfetti(false), 8000);
        }
      } else {
        setAnimatedPercentage(current);
      }
    }, duration / steps);

    return () => clearInterval(timer);
  }, [percentage, isBatida]);

  const needleAngle = useMemo(() => -90 + (animatedPercentage * 1.8), [animatedPercentage]);

  // Posições dos marcadores no arco (em graus, 0 = esquerda, 180 = direita)
  // Meta (1.97M) está em ~94% do caminho até super (2.1M)
  // Se o arco vai de 0 a META (100%), precisamos calcular onde ficam os marcadores
  // Marcador verde (META) = final do arco (180°)
  // Marcador dourado (SUPER) = um pouco além, mas como o arco termina na meta, 
  // vamos colocar o dourado fora do arco como indicador

  return (
    <div className="min-h-screen flex flex-col items-center justify-center relative overflow-hidden bg-[#0f1729]">
      {/* Confetti */}
      {showConfetti && (
        <Confetti
          width={window.innerWidth}
          height={window.innerHeight}
          recycle={true}
          numberOfPieces={200}
          gravity={0.05}
          colors={["#ffd700", "#ff6b6b", "#4ecdc4", "#45b7d1", "#f7dc6f", "#a855f7", "#22c55e"]}
        />
      )}

      {/* Título */}
      <motion.h1
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-4xl md:text-5xl font-black text-white mb-12 flex items-center gap-3"
      >
        TODO DIA É DIA DE{" "}
        <span className="text-transparent bg-clip-text bg-gradient-to-r from-yellow-400 to-orange-500">
          FECHAMENTO
        </span>
        <span className="text-4xl">🔥</span>
      </motion.h1>

      {/* Container principal */}
      <div className="flex items-center gap-16">
        {/* Área do velocímetro */}
        <div className="flex flex-col items-center">
          {/* Label meta atingida */}
          {isBatida && (
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 1.5 }}
              className="text-green-400 text-sm font-bold tracking-widest mb-1"
            >
              ✓ META ATINGIDA
            </motion.p>
          )}

          {/* Valor atual grande */}
          <motion.p
            initial={{ opacity: 0, scale: 0.5 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.5 }}
            className="text-7xl md:text-8xl font-black text-white mb-4"
          >
            {formatMillions(currentValue)}
          </motion.p>

          {/* Velocímetro SVG */}
          <div className="relative w-[420px] h-[240px]">
            <svg viewBox="0 0 200 120" className="w-full h-full">
              <defs>
                <linearGradient id="gaugeGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#ef4444" />
                  <stop offset="30%" stopColor="#f97316" />
                  <stop offset="60%" stopColor="#eab308" />
                  <stop offset="100%" stopColor="#22c55e" />
                </linearGradient>
                <filter id="glow">
                  <feGaussianBlur stdDeviation="2" result="coloredBlur"/>
                  <feMerge>
                    <feMergeNode in="coloredBlur"/>
                    <feMergeNode in="SourceGraphic"/>
                  </feMerge>
                </filter>
              </defs>

              {/* Arco fundo */}
              <path
                d="M 15 90 A 85 85 0 0 1 185 90"
                fill="none"
                stroke="rgba(255,255,255,0.1)"
                strokeWidth="16"
                strokeLinecap="round"
              />

              {/* Arco progresso */}
              <motion.path
                d="M 15 90 A 85 85 0 0 1 185 90"
                fill="none"
                stroke="url(#gaugeGrad)"
                strokeWidth="16"
                strokeLinecap="round"
                filter="url(#glow)"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: animatedPercentage / 100 }}
                transition={{ duration: 2, ease: "easeOut" }}
              />

              {/* Marcador verde (META - 1,97M) no final do arco */}
              <circle cx="185" cy="90" r="6" fill="#22c55e" filter="url(#glow)" />
              
              {/* Marcador dourado (SUPER - 2,10M) um pouco acima/fora */}
              <circle cx="195" cy="70" r="6" fill="#fbbf24" filter="url(#glow)" />

              {/* Agulha - alinhada com centro */}
              <motion.line
                x1="100"
                y1="90"
                x2="100"
                y2="20"
                stroke="white"
                strokeWidth="4"
                strokeLinecap="round"
                initial={{ rotate: -90 }}
                animate={{ rotate: needleAngle }}
                transition={{ duration: 2, ease: "easeOut" }}
                style={{ transformOrigin: "100px 90px" }}
              />

              {/* Centro da agulha */}
              <circle cx="100" cy="90" r="10" fill="#1e293b" stroke="white" strokeWidth="3" />
              <circle cx="100" cy="90" r="4" fill="white" />
            </svg>

            {/* Label 0 - embaixo do vermelho (esquerda) */}
            <span className="absolute bottom-4 left-2 text-white/60 text-lg font-bold">0</span>

            {/* Porcentagem - acima do relógio, lado esquerdo */}
            <motion.span
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 1 }}
              className="absolute top-2 left-8 text-white text-2xl font-black"
            >
              {Math.round(percentage)}%
            </motion.span>

            {/* Label META (verde) */}
            <span className="absolute bottom-4 right-0 text-green-400 text-sm font-bold">
              {formatMillions(targetValue)}
            </span>

            {/* Label SUPER (dourado) */}
            <span className="absolute top-8 right-0 text-yellow-400 text-sm font-bold">
              {formatMillions(superMeta)}
            </span>
          </div>

          {/* Badge */}
          {isBatida && (
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 2, type: "spring" }}
              className="mt-4"
            >
              <div className="bg-gradient-to-r from-yellow-500 to-amber-500 text-black font-black text-lg px-6 py-2 rounded-full flex items-center gap-2 shadow-lg shadow-yellow-500/30">
                <span>🏆</span>
                BATEMOS A METAAAAAAAAA!
                <span>🏆</span>
              </div>
            </motion.div>
          )}
        </div>

        {/* Cards laterais */}
        <motion.div
          initial={{ opacity: 0, x: 30 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.4 }}
          className="flex flex-col gap-4"
        >
          {/* META */}
          <div className={`px-8 py-5 rounded-xl border-2 ${isBatida ? "border-green-500/50 bg-green-500/10" : "border-white/20 bg-white/5"}`}>
            <div className="flex items-center gap-2 mb-1">
              <div className="w-3 h-3 rounded-full bg-green-500" />
              <p className={`text-xs font-bold tracking-widest ${isBatida ? "text-green-400" : "text-white/50"}`}>
                META
              </p>
            </div>
            <p className="text-4xl font-black text-white">
              {formatMillions(targetValue)}
            </p>
          </div>

          {/* SUPER */}
          <div className={`px-8 py-5 rounded-xl border-2 ${isSuperBatida ? "border-yellow-500/50 bg-yellow-500/10" : "border-white/20 bg-white/5"}`}>
            <div className="flex items-center gap-2 mb-1">
              <div className="w-3 h-3 rounded-full bg-yellow-500" />
              <p className={`text-xs font-bold tracking-widest ${isSuperBatida ? "text-yellow-400" : "text-white/50"}`}>
                SUPER
              </p>
            </div>
            <p className="text-4xl font-black text-white">
              {formatMillions(superMeta)}
            </p>
          </div>
        </motion.div>
      </div>

      {/* Super badge */}
      {isSuperBatida && (
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: 3, type: "spring" }}
          className="mt-8"
        >
          <div className="bg-gradient-to-r from-yellow-500 to-amber-600 text-black font-black text-xl px-8 py-3 rounded-full flex items-center gap-3 shadow-lg shadow-yellow-500/30">
            <span>🚀</span>
            SUPER META DESTRUÍDA!
            <span>🚀</span>
          </div>
        </motion.div>
      )}
    </div>
  );
}