import { useEffect, useState, useMemo } from "react";
import { motion } from "framer-motion";

interface Goal {
  title: string;
  target_value: number;
  current_value: number;
  super_meta: number;
}

interface TVQuarterlyGoalPanelProps {
  goal: Goal;
}

// Formata números em formato compacto pt-BR (1.97M, 2.1M)
const formatCompact = (value: number): string => {
  if (value >= 1_000_000) {
    const millions = value / 1_000_000;
    return new Intl.NumberFormat("pt-BR", {
      maximumFractionDigits: 2,
      minimumFractionDigits: 0,
    }).format(millions) + "M";
  }
  if (value >= 1_000) {
    return new Intl.NumberFormat("pt-BR", {
      maximumFractionDigits: 0,
    }).format(value / 1000) + "K";
  }
  return new Intl.NumberFormat("pt-BR").format(value);
};

// Formata valor monetário completo
const formatCurrency = (value: number): string => {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value);
};

// Componente do Gauge SVG
function GoalGauge({
  current,
  meta,
  superMeta,
}: {
  current: number;
  meta: number;
  superMeta: number;
}) {
  const [animatedProgress, setAnimatedProgress] = useState(0);

  // Progresso baseado na super meta (arco completo = super meta)
  const progressToSuper = superMeta > 0 ? Math.min(current / superMeta, 1) : 0;
  
  // Porcentagem baseada na meta normal
  const percentOfMeta = meta > 0 ? Math.min((current / meta) * 100, 100) : 0;
  
  // Posição do marcador da meta no arco
  const metaPosition = superMeta > 0 ? meta / superMeta : 0.94;
  
  const isBatida = current >= meta;
  const isSuperBatida = current >= superMeta;
  const faltam = Math.max(meta - current, 0);

  // Animação do progresso
  useEffect(() => {
    const duration = 2000;
    const steps = 60;
    const increment = progressToSuper / steps;
    let currentStep = 0;

    const timer = setInterval(() => {
      currentStep += increment;
      if (currentStep >= progressToSuper) {
        setAnimatedProgress(progressToSuper);
        clearInterval(timer);
      } else {
        setAnimatedProgress(currentStep);
      }
    }, duration / steps);

    return () => clearInterval(timer);
  }, [progressToSuper]);

  // Configurações do SVG - AUMENTADO para ocupar mais espaço
  const size = 600;
  const strokeWidth = 56;
  const radius = (size - strokeWidth) / 2;
  const center = size / 2;

  // Função para calcular ponto no arco
  const getPointOnArc = (progress: number) => {
    const angle = Math.PI * (1 - progress); // 180° a 0°
    return {
      x: center + radius * Math.cos(angle),
      y: center - radius * Math.sin(angle),
    };
  };

  // Path do arco (semicírculo)
  const arcPath = `M ${center - radius} ${center} A ${radius} ${radius} 0 0 1 ${center + radius} ${center}`;

  // Circunferência do semicírculo
  const circumference = Math.PI * radius;

  // Posições dos marcadores
  const metaPoint = getPointOnArc(metaPosition);
  const superPoint = getPointOnArc(1);
  const progressPoint = getPointOnArc(animatedProgress);

  return (
    <div className="relative flex flex-col items-center">
      {/* SVG do Gauge */}
      <svg
        width={size}
        height={size / 2 + 40}
        viewBox={`0 0 ${size} ${size / 2 + 40}`}
        className="overflow-visible"
        aria-label={`Progresso da meta: ${Math.round(percentOfMeta)}%`}
      >
        <defs>
          {/* Gradiente do arco */}
          <linearGradient id="arcGradient" x1="0%" y1="50%" x2="100%" y2="50%">
            <stop offset="0%" stopColor="#ef4444" />
            <stop offset="35%" stopColor="#f97316" />
            <stop offset="65%" stopColor="#eab308" />
            <stop offset="100%" stopColor="#22c55e" />
          </linearGradient>

          {/* Glow filter */}
          <filter id="glowFilter" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="4" result="coloredBlur" />
            <feMerge>
              <feMergeNode in="coloredBlur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          {/* Shadow filter para marcadores */}
          <filter id="markerGlow" x="-100%" y="-100%" width="300%" height="300%">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Track (base) */}
        <path
          d={arcPath}
          fill="none"
          stroke="#1f2937"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          opacity={0.6}
        />

        {/* Arco de progresso */}
        <motion.path
          d={arcPath}
          fill="none"
          stroke="url(#arcGradient)"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          filter="url(#glowFilter)"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: circumference * (1 - animatedProgress) }}
          transition={{ duration: 2, ease: "easeOut" }}
        />

        {/* Marcador META (verde) */}
        <g filter="url(#markerGlow)">
          <circle
            cx={metaPoint.x}
            cy={metaPoint.y}
            r={18}
            fill="#22c55e"
          />
          <text
            x={metaPoint.x + 28}
            y={metaPoint.y - 10}
            fill="#22c55e"
            fontSize="20"
            fontWeight="bold"
          >
            {formatCompact(meta)}
          </text>
        </g>

        {/* Marcador SUPER (dourado) */}
        <g filter="url(#markerGlow)">
          <circle
            cx={superPoint.x}
            cy={superPoint.y}
            r={18}
            fill="#fbbf24"
          />
          <text
            x={superPoint.x + 10}
            y={superPoint.y + 40}
            fill="#fbbf24"
            fontSize="20"
            fontWeight="bold"
            textAnchor="middle"
          >
            {formatCompact(superMeta)}
          </text>
        </g>

        {/* Dot do progresso atual */}
        <motion.circle
          cx={progressPoint.x}
          cy={progressPoint.y}
          r={16}
          fill="white"
          filter="url(#markerGlow)"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.5 }}
        />

        {/* Label 0 */}
        <text
          x={center - radius}
          y={center + 30}
          fill="rgba(255,255,255,0.5)"
          fontSize="22"
          fontWeight="bold"
          textAnchor="middle"
        >
          0
        </text>

        {/* Percentual no topo esquerdo */}
        <text
          x={center - radius + 50}
          y={50}
          fill="white"
          fontSize="48"
          fontWeight="900"
        >
          {Math.round(percentOfMeta)}%
        </text>
      </svg>

      {/* Conteúdo central sobre o gauge */}
      <div className="absolute top-32 left-1/2 -translate-x-1/2 text-center">
        <p className="text-white/50 text-lg font-semibold tracking-widest uppercase mb-3">
          Meta Atual
        </p>
        <motion.p
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="text-7xl md:text-9xl font-black text-white"
        >
          {formatCompact(current)}
        </motion.p>
      </div>

      {/* Mensagem de status */}
      <motion.div
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ delay: 1.8, type: "spring" }}
        className="mt-4"
      >
        {isBatida ? (
          <div className="bg-gradient-to-r from-yellow-500 via-amber-500 to-yellow-600 text-black font-black text-base md:text-lg px-6 py-2 rounded-full shadow-lg shadow-yellow-500/40 flex items-center gap-2">
            <span>🏆</span>
            BATEMOS A METAAAAAAAAA!
            <span>🏆</span>
          </div>
        ) : (
          <div className="bg-white/10 backdrop-blur-sm text-white/80 font-medium text-sm px-5 py-2 rounded-full border border-white/10">
            Faltam <span className="font-bold text-white">{formatCompact(faltam)}</span> para bater a meta
          </div>
        )}
      </motion.div>
    </div>
  );
}

// Componente do Card lateral
function MetaCard({
  label,
  value,
  color,
  isActive,
}: {
  label: string;
  value: number;
  color: "green" | "yellow";
  isActive: boolean;
}) {
  const colorClasses = {
    green: {
      dot: "bg-green-500",
      border: isActive ? "border-green-500/50" : "border-white/10",
      bg: isActive ? "bg-green-500/10" : "bg-white/5",
      label: isActive ? "text-green-400" : "text-white/50",
    },
    yellow: {
      dot: "bg-yellow-500",
      border: isActive ? "border-yellow-500/50" : "border-white/10",
      bg: isActive ? "bg-yellow-500/10" : "bg-white/5",
      label: isActive ? "text-yellow-400" : "text-white/50",
    },
  };

  const classes = colorClasses[color];

  return (
    <div
      className={`px-16 py-12 rounded-3xl border-2 backdrop-blur-sm transition-all min-w-[320px] ${classes.border} ${classes.bg}`}
    >
      <div className="flex items-center gap-4 mb-4">
        <div className={`w-5 h-5 rounded-full ${classes.dot}`} />
        <p className={`text-base font-bold tracking-widest uppercase ${classes.label}`}>
          {label}
        </p>
      </div>
      <p className="text-6xl md:text-7xl font-black text-white">{formatCompact(value)}</p>
    </div>
  );
}

export function TVQuarterlyGoalPanel({ goal }: TVQuarterlyGoalPanelProps) {
  const targetValue = goal?.target_value ?? 0;
  const currentValue = goal?.current_value ?? 0;
  const superMeta = goal?.super_meta ?? targetValue;

  const isBatida = currentValue >= targetValue;
  const isSuperBatida = currentValue >= superMeta;

  return (
    <div className="min-h-screen flex flex-col items-center justify-center relative overflow-hidden bg-[#0a0f1a]">
      {/* Fundo decorativo com estrelas/pontos */}
      <div 
        className="absolute inset-0 opacity-30"
        style={{
          backgroundImage: `
            radial-gradient(circle at 20% 30%, rgba(34, 197, 94, 0.15) 0%, transparent 25%),
            radial-gradient(circle at 80% 70%, rgba(251, 191, 36, 0.1) 0%, transparent 25%),
            radial-gradient(circle at 50% 50%, rgba(139, 92, 246, 0.08) 0%, transparent 50%),
            radial-gradient(1px 1px at 10% 10%, white 1px, transparent 1px),
            radial-gradient(1px 1px at 30% 80%, white 1px, transparent 1px),
            radial-gradient(1px 1px at 70% 20%, white 1px, transparent 1px),
            radial-gradient(1px 1px at 90% 60%, white 1px, transparent 1px),
            radial-gradient(1px 1px at 50% 40%, white 1px, transparent 1px),
            radial-gradient(1px 1px at 15% 55%, white 1px, transparent 1px),
            radial-gradient(1px 1px at 85% 35%, white 1px, transparent 1px)
          `,
          backgroundSize: "100% 100%, 100% 100%, 100% 100%, 100px 100px, 150px 150px, 120px 120px, 80px 80px, 200px 200px, 130px 130px, 170px 170px",
        }}
      />

      {/* Título */}
      <motion.div
        initial={{ opacity: 0, y: -30 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center mb-10 z-10"
      >
        <h1 className="text-5xl md:text-6xl lg:text-7xl font-black text-white flex items-center justify-center gap-4 flex-wrap">
          TODO DIA É DIA DE{" "}
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-yellow-400 via-orange-500 to-red-500">
            FECHAMENTO
          </span>
          <motion.span 
            className="text-5xl md:text-6xl inline-block"
            animate={{ 
              rotate: [0, -8, 8, -8, 8, 0],
              scale: [1, 1.1, 1, 1.1, 1],
            }}
            transition={{ 
              duration: 0.6, 
              repeat: Infinity, 
              repeatDelay: 1.5,
              ease: "easeInOut"
            }}
          >
            🔥
          </motion.span>
        </h1>
      </motion.div>

      {/* Container principal - responsivo */}
      <div className="flex flex-col lg:flex-row items-center justify-center gap-12 lg:gap-20 z-10 px-8">
        {/* Gauge */}
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.2 }}
        >
          <GoalGauge
            current={currentValue}
            meta={targetValue}
            superMeta={superMeta}
          />
        </motion.div>

        {/* Cards laterais */}
        <motion.div
          initial={{ opacity: 0, x: 30 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.4 }}
          className="flex flex-row lg:flex-col gap-4"
        >
          <MetaCard
            label="Meta"
            value={targetValue}
            color="green"
            isActive={isBatida}
          />
          <MetaCard
            label="Super"
            value={superMeta}
            color="yellow"
            isActive={isSuperBatida}
          />
        </motion.div>
      </div>

      {/* Badge Super Meta */}
      {isSuperBatida && (
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: 2.5, type: "spring" }}
          className="mt-8 z-10"
        >
          <div className="bg-gradient-to-r from-purple-600 via-fuchsia-500 to-purple-600 text-white font-black text-xl px-8 py-3 rounded-full shadow-2xl shadow-purple-500/40 flex items-center gap-3 animate-pulse">
            <span>🚀</span>
            SUPER META DESTRUÍDA!
            <span>🚀</span>
          </div>
        </motion.div>
      )}
    </div>
  );
}