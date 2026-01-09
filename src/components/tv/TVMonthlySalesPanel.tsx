import { useEffect, useState } from "react";
import { motion } from "framer-motion";

interface MonthlySalesGoal {
  title: string;
  target_value: number;
  current_value: number;
}

interface TVMonthlySalesPanelProps {
  goal: MonthlySalesGoal;
}

// Formata números em formato compacto pt-BR (1,97M, 4,5K)
const formatCompact = (value: number): string => {
  if (value >= 1_000_000) {
    const millions = value / 1_000_000;
    return new Intl.NumberFormat("pt-BR", {
      maximumFractionDigits: 2,
      minimumFractionDigits: 0,
    }).format(millions) + "M";
  }
  if (value >= 1_000) {
    const thousands = value / 1000;
    return new Intl.NumberFormat("pt-BR", {
      maximumFractionDigits: 1,
      minimumFractionDigits: 0,
    }).format(thousands) + "K";
  }
  return new Intl.NumberFormat("pt-BR").format(value);
};

// Componente do Gauge SVG - apenas uma meta
function SalesGauge({
  current,
  meta,
}: {
  current: number;
  meta: number;
}) {
  const [animatedProgress, setAnimatedProgress] = useState(0);

  // Progresso baseado na meta
  const progressToMeta = meta > 0 ? Math.min(current / meta, 1) : 0;
  
  // Porcentagem baseada na meta
  const percentOfMeta = meta > 0 ? Math.min((current / meta) * 100, 100) : 0;
  
  const isBatida = current >= meta;
  const faltam = Math.max(meta - current, 0);

  // Animação do progresso
  useEffect(() => {
    const duration = 2000;
    const steps = 60;
    const increment = progressToMeta / steps;
    let currentStep = 0;

    const timer = setInterval(() => {
      currentStep += increment;
      if (currentStep >= progressToMeta) {
        setAnimatedProgress(progressToMeta);
        clearInterval(timer);
      } else {
        setAnimatedProgress(currentStep);
      }
    }, duration / steps);

    return () => clearInterval(timer);
  }, [progressToMeta]);

  // Configurações do SVG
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
  const metaPoint = getPointOnArc(1); // Meta no final do arco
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
          {/* Gradiente do arco - vermelho → amarelo → verde */}
          <linearGradient id="salesArcGradient" x1="0%" y1="50%" x2="100%" y2="50%">
            <stop offset="0%" stopColor="#ef4444" />
            <stop offset="50%" stopColor="#eab308" />
            <stop offset="100%" stopColor="#22c55e" />
          </linearGradient>

          {/* Glow filter */}
          <filter id="salesGlowFilter" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="4" result="coloredBlur" />
            <feMerge>
              <feMergeNode in="coloredBlur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          {/* Shadow filter para marcadores */}
          <filter id="salesMarkerGlow" x="-100%" y="-100%" width="300%" height="300%">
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
          stroke="url(#salesArcGradient)"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          filter="url(#salesGlowFilter)"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: circumference * (1 - animatedProgress) }}
          transition={{ duration: 2, ease: "easeOut" }}
        />

        {/* Marcador META (verde) no final */}
        <g filter="url(#salesMarkerGlow)">
          <circle
            cx={metaPoint.x}
            cy={metaPoint.y}
            r={18}
            fill="#22c55e"
          />
          <text
            x={metaPoint.x + 10}
            y={metaPoint.y + 40}
            fill="#22c55e"
            fontSize="20"
            fontWeight="bold"
            textAnchor="middle"
          >
            {formatCompact(meta)}
          </text>
        </g>

        {/* Dot do progresso atual */}
        <motion.circle
          cx={progressPoint.x}
          cy={progressPoint.y}
          r={16}
          fill="white"
          filter="url(#salesMarkerGlow)"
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
          Vendas Atual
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
          <div className="bg-gradient-to-r from-green-500 via-emerald-500 to-green-600 text-black font-black text-base md:text-lg px-6 py-2 rounded-full shadow-lg shadow-green-500/40 flex items-center gap-2">
            <span>🏆</span>
            META DE VENDAS BATIDA!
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

// Componente do Card lateral - apenas um
function MetaCard({
  label,
  value,
  isActive,
}: {
  label: string;
  value: number;
  isActive: boolean;
}) {
  const classes = {
    dot: "bg-green-500",
    border: isActive ? "border-green-500/50" : "border-white/10",
    bg: isActive ? "bg-green-500/10" : "bg-white/5",
    label: isActive ? "text-green-400" : "text-white/50",
  };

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

export function TVMonthlySalesPanel({ goal }: TVMonthlySalesPanelProps) {
  const targetValue = goal?.target_value ?? 0;
  const currentValue = goal?.current_value ?? 0;

  const isBatida = currentValue >= targetValue;
  const percentage = targetValue > 0 ? Math.min((currentValue / targetValue) * 100, 100) : 0;

  // Cor de fundo dinâmica baseada no progresso
  const getBackgroundGradient = () => {
    if (percentage >= 100) {
      // Verde suave quando bateu a meta
      return "radial-gradient(circle at 50% 50%, rgba(34, 197, 94, 0.15) 0%, transparent 50%)";
    } else if (percentage >= 50) {
      // Amarelo suave quando está na metade
      return "radial-gradient(circle at 50% 50%, rgba(234, 179, 8, 0.12) 0%, transparent 50%)";
    } else {
      // Vermelho bem suave quando está baixo
      return "radial-gradient(circle at 50% 50%, rgba(239, 68, 68, 0.08) 0%, transparent 50%)";
    }
  };

  // Get current month name
  const monthName = new Date().toLocaleDateString("pt-BR", { month: "long" });

  return (
    <div className="min-h-screen flex flex-col items-center justify-center relative overflow-hidden bg-[#0a0f1a]">
      {/* Fundo decorativo dinâmico baseado no progresso */}
      <div 
        className="absolute inset-0 opacity-50 transition-all duration-1000"
        style={{
          backgroundImage: `
            ${getBackgroundGradient()},
            radial-gradient(1px 1px at 10% 10%, white 1px, transparent 1px),
            radial-gradient(1px 1px at 30% 80%, white 1px, transparent 1px),
            radial-gradient(1px 1px at 70% 20%, white 1px, transparent 1px),
            radial-gradient(1px 1px at 90% 60%, white 1px, transparent 1px),
            radial-gradient(1px 1px at 50% 40%, white 1px, transparent 1px),
            radial-gradient(1px 1px at 15% 55%, white 1px, transparent 1px),
            radial-gradient(1px 1px at 85% 35%, white 1px, transparent 1px)
          `,
          backgroundSize: "100% 100%, 100px 100px, 150px 150px, 120px 120px, 80px 80px, 200px 200px, 130px 130px, 170px 170px",
        }}
      />

      {/* Título */}
      <motion.div
        initial={{ opacity: 0, y: -30 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center mb-10 z-10"
      >
        <h1 className="text-5xl md:text-6xl lg:text-7xl font-black text-white flex items-center justify-center gap-4 flex-wrap">
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-green-400 via-emerald-500 to-teal-500">
            VENDAS FECHADAS
          </span>
          <motion.span 
            className="text-4xl md:text-5xl inline-block"
            animate={{ 
              scale: [1, 1.2, 1],
            }}
            transition={{ 
              duration: 1, 
              repeat: Infinity, 
              repeatDelay: 2,
              ease: "easeInOut"
            }}
          >
            💰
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
      <div className="flex flex-col lg:flex-row items-center justify-center gap-12 lg:gap-20 z-10 px-8">
        {/* Gauge */}
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.2 }}
        >
          <SalesGauge
            current={currentValue}
            meta={targetValue}
          />
        </motion.div>

        {/* Card lateral - apenas meta */}
        <motion.div
          initial={{ opacity: 0, x: 30 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.4 }}
        >
          <MetaCard
            label="Meta do Mês"
            value={targetValue}
            isActive={isBatida}
          />
        </motion.div>
      </div>
    </div>
  );
}
