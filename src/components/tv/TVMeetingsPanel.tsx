import { useEffect, useState } from "react";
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

// Componente do Gauge SVG
function MeetingsGauge({
  current,
  meta,
}: {
  current: number;
  meta: number;
}) {
  const [animatedProgress, setAnimatedProgress] = useState(0);

  const progressToMeta = meta > 0 ? Math.min(current / meta, 1) : 0;
  const percentOfMeta = meta > 0 ? Math.min((current / meta) * 100, 100) : 0;
  
  const isBatida = current >= meta;
  const faltam = Math.max(meta - current, 0);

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

  const size = 600;
  const strokeWidth = 56;
  const radius = (size - strokeWidth) / 2;
  const center = size / 2;

  const getPointOnArc = (progress: number) => {
    const angle = Math.PI * (1 - progress);
    return {
      x: center + radius * Math.cos(angle),
      y: center - radius * Math.sin(angle),
    };
  };

  const arcPath = `M ${center - radius} ${center} A ${radius} ${radius} 0 0 1 ${center + radius} ${center}`;
  const circumference = Math.PI * radius;

  const metaPoint = getPointOnArc(1);
  const progressPoint = getPointOnArc(animatedProgress);

  return (
    <div className="relative flex flex-col items-center">
      <svg
        width={size}
        height={size / 2 + 40}
        viewBox={`0 0 ${size} ${size / 2 + 40}`}
        className="overflow-visible"
        aria-label={`Progresso da meta: ${Math.round(percentOfMeta)}%`}
      >
        <defs>
          <linearGradient id="meetingsArcGradient" x1="0%" y1="50%" x2="100%" y2="50%">
            <stop offset="0%" stopColor="#ef4444" />
            <stop offset="50%" stopColor="#eab308" />
            <stop offset="100%" stopColor="#22c55e" />
          </linearGradient>

          <filter id="meetingsGlowFilter" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="4" result="coloredBlur" />
            <feMerge>
              <feMergeNode in="coloredBlur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          <filter id="meetingsMarkerGlow" x="-100%" y="-100%" width="300%" height="300%">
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
          stroke="url(#meetingsArcGradient)"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          filter="url(#meetingsGlowFilter)"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: circumference * (1 - animatedProgress) }}
          transition={{ duration: 2, ease: "easeOut" }}
        />

        {/* Marcador META (verde) no final */}
        <g filter="url(#meetingsMarkerGlow)">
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
            {meta}
          </text>
        </g>

        {/* Dot do progresso atual */}
        <motion.circle
          cx={progressPoint.x}
          cy={progressPoint.y}
          r={16}
          fill={percentOfMeta >= 100 ? "#22c55e" : percentOfMeta >= 50 ? "#eab308" : "#ef4444"}
          filter="url(#meetingsMarkerGlow)"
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
          Reuniões Agendadas
        </p>
        <motion.p
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="text-7xl md:text-9xl font-black text-white whitespace-nowrap"
        >
          {current}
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
            <span>🎯</span>
            META DE REUNIÕES BATIDA!
            <span>🎯</span>
          </div>
        ) : (
          <div className="bg-white/10 backdrop-blur-sm text-white/80 font-medium text-sm px-5 py-2 rounded-full border border-white/10">
            Faltam <span className="font-bold text-white">{faltam}</span> para bater a meta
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
      <p className="text-6xl md:text-7xl font-black text-white whitespace-nowrap">{value}</p>
    </div>
  );
}

export function TVMeetingsPanel({
  countMonth,
  monthGoal = 0,
}: TVMeetingsPanelProps) {
  const hasGoal = monthGoal > 0;
  const isBatida = countMonth >= monthGoal;
  const percentage = monthGoal > 0 ? Math.min((countMonth / monthGoal) * 100, 100) : 0;

  // Cor de fundo dinâmica baseada no progresso
  const getBackgroundColor = () => {
    if (percentage >= 100) {
      return "#0a1a14"; // Verde escuro
    } else if (percentage >= 50) {
      return "#1a1a0a"; // Amarelo escuro
    } else {
      return "#1a0a0a"; // Vermelho escuro
    }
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
        className="text-center mb-10 z-10"
      >
        <h1 className="text-5xl md:text-6xl lg:text-7xl font-black text-white flex items-center justify-center gap-4 flex-wrap">
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-cyan-500 to-blue-500">
            REUNIÕES AGENDADAS
          </span>
          <motion.span 
            className="text-4xl md:text-5xl inline-block"
            animate={{ 
              rotate: [0, 10, -10, 0],
            }}
            transition={{ 
              duration: 2, 
              repeat: Infinity, 
              repeatDelay: 3,
              ease: "easeInOut"
            }}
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
      <div className="flex flex-col lg:flex-row items-center justify-center gap-12 lg:gap-20 z-10 px-8">
        {/* Gauge */}
        {hasGoal && (
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.2 }}
          >
            <MeetingsGauge
              current={countMonth}
              meta={monthGoal}
            />
          </motion.div>
        )}

        {/* Card lateral - Meta */}
        {hasGoal && (
          <motion.div
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.4 }}
          >
            <MetaCard
              label="Meta do Mês"
              value={monthGoal}
              isActive={isBatida}
            />
          </motion.div>
        )}

        {/* Estado sem meta configurada */}
        {!hasGoal && (
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="text-center"
          >
            <p className="text-white/50 text-lg font-semibold tracking-widest uppercase mb-3">
              Reuniões Agendadas
            </p>
            <p className="text-9xl font-black text-white">{countMonth}</p>
            <p className="text-white/50 mt-4">Configure a meta "Reuniões Qualificadas e Agendadas" no PDI</p>
          </motion.div>
        )}
      </div>
    </div>
  );
}
