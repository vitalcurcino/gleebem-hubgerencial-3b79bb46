import { motion } from "framer-motion";

interface MonthlySalesGoal {
  title: string;
  target_value: number;
  current_value: number;
  super_meta: number;
}

interface TVMonthlySalesPanelProps {
  goal: MonthlySalesGoal;
}

const formatCompact = (value: number): string => {
  if (value >= 1_000_000) {
    return `${(value / 1_000_000).toFixed(2).replace(".", ",")}M`;
  }
  if (value >= 1_000) {
    return `${(value / 1_000).toFixed(1).replace(".", ",")}K`;
  }
  return value.toLocaleString("pt-BR");
};

const formatCurrency = (value: number): string => {
  return value.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  });
};

const SalesGauge = ({ goal }: { goal: MonthlySalesGoal }) => {
  const percentage = Math.min((goal.current_value / goal.target_value) * 100, 150);
  const superPercentage = (goal.super_meta / goal.target_value) * 100;
  
  const isBatida = goal.current_value >= goal.target_value;
  const isSuperBatida = goal.current_value >= goal.super_meta;

  // SVG Arc calculations
  const size = 400;
  const strokeWidth = 35;
  const radius = (size - strokeWidth) / 2;
  const circumference = Math.PI * radius; // Semi-circle
  
  const progressOffset = circumference - (Math.min(percentage, 100) / 100) * circumference;
  const superProgressOffset = circumference - (Math.min(percentage, superPercentage) / superPercentage) * circumference;

  return (
    <div className="relative flex flex-col items-center">
      <svg width={size} height={size / 2 + 40} className="overflow-visible">
        <defs>
          <linearGradient id="salesGaugeGradient" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#22c55e" />
            <stop offset="50%" stopColor="#84cc16" />
            <stop offset="100%" stopColor="#eab308" />
          </linearGradient>
          <linearGradient id="salesSuperGradient" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#eab308" />
            <stop offset="100%" stopColor="#f97316" />
          </linearGradient>
          <filter id="salesGlow">
            <feGaussianBlur stdDeviation="4" result="coloredBlur" />
            <feMerge>
              <feMergeNode in="coloredBlur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Background arc */}
        <path
          d={`M ${strokeWidth / 2} ${size / 2} A ${radius} ${radius} 0 0 1 ${size - strokeWidth / 2} ${size / 2}`}
          fill="none"
          stroke="rgba(255,255,255,0.1)"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
        />

        {/* Progress arc */}
        <motion.path
          d={`M ${strokeWidth / 2} ${size / 2} A ${radius} ${radius} 0 0 1 ${size - strokeWidth / 2} ${size / 2}`}
          fill="none"
          stroke="url(#salesGaugeGradient)"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: progressOffset }}
          transition={{ duration: 2, ease: "easeOut", delay: 0.5 }}
          filter="url(#salesGlow)"
        />

        {/* Super progress arc (if above 100%) */}
        {percentage > 100 && (
          <motion.path
            d={`M ${strokeWidth / 2} ${size / 2} A ${radius} ${radius} 0 0 1 ${size - strokeWidth / 2} ${size / 2}`}
            fill="none"
            stroke="url(#salesSuperGradient)"
            strokeWidth={strokeWidth + 4}
            strokeLinecap="round"
            strokeDasharray={circumference}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset: superProgressOffset }}
            transition={{ duration: 1.5, ease: "easeOut", delay: 2 }}
            filter="url(#salesGlow)"
          />
        )}

        {/* Meta marker */}
        <g transform={`translate(${size - strokeWidth / 2}, ${size / 2})`}>
          <motion.circle
            r="8"
            fill="#22c55e"
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 1, type: "spring" }}
          />
          <motion.text
            y="-20"
            textAnchor="middle"
            fill="#22c55e"
            fontSize="14"
            fontWeight="bold"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1.2 }}
          >
            META
          </motion.text>
        </g>

        {/* Super Meta marker */}
        {superPercentage <= 150 && (
          <g transform={`translate(${size / 2 + radius * Math.cos(Math.PI * (1 - superPercentage / 100))}, ${size / 2 - radius * Math.sin(Math.PI * superPercentage / 100)})`}>
            <motion.circle
              r="6"
              fill="#eab308"
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 1.3, type: "spring" }}
            />
          </g>
        )}
      </svg>

      {/* Center content */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/4 text-center">
        <motion.div
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.8, type: "spring", stiffness: 100 }}
        >
          <div className="text-6xl md:text-7xl font-black text-white mb-2">
            {formatCompact(goal.current_value)}
          </div>
          <div className="text-xl md:text-2xl text-gray-400">
            de {formatCompact(goal.target_value)}
          </div>
          <motion.div
            className={`text-3xl md:text-4xl font-bold mt-4 ${
              isSuperBatida
                ? "text-orange-400"
                : isBatida
                ? "text-green-400"
                : "text-blue-400"
            }`}
            animate={isBatida ? { scale: [1, 1.1, 1] } : {}}
            transition={{ duration: 0.5, repeat: isBatida ? Infinity : 0, repeatDelay: 2 }}
          >
            {percentage.toFixed(1)}%
          </motion.div>
        </motion.div>
      </div>

      {/* Status message */}
      <motion.div
        className="mt-8 text-center"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 1.5 }}
      >
        {isSuperBatida ? (
          <span className="text-2xl md:text-3xl font-bold text-orange-400">
            🎯 SUPER META BATIDA! 🎯
          </span>
        ) : isBatida ? (
          <span className="text-2xl md:text-3xl font-bold text-green-400">
            ✅ META BATIDA!
          </span>
        ) : percentage >= 80 ? (
          <span className="text-xl md:text-2xl text-yellow-400">
            Quase lá! Faltam {formatCurrency(goal.target_value - goal.current_value)}
          </span>
        ) : (
          <span className="text-xl md:text-2xl text-gray-400">
            Faltam {formatCurrency(goal.target_value - goal.current_value)} para a meta
          </span>
        )}
      </motion.div>
    </div>
  );
};

const MetaCard = ({ 
  label, 
  value, 
  isActive, 
  color 
}: { 
  label: string; 
  value: number; 
  isActive: boolean; 
  color: "green" | "yellow";
}) => {
  const colorClasses = {
    green: "from-green-500/20 to-green-600/10 border-green-500/50",
    yellow: "from-yellow-500/20 to-yellow-600/10 border-yellow-500/50",
  };

  return (
    <motion.div
      className={`relative p-6 rounded-2xl border-2 bg-gradient-to-br ${colorClasses[color]} backdrop-blur-sm`}
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 1 }}
      whileHover={{ scale: 1.02 }}
    >
      {isActive && (
        <motion.div
          className="absolute inset-0 rounded-2xl border-2 border-current"
          style={{ borderColor: color === "green" ? "#22c55e" : "#eab308" }}
          animate={{ opacity: [0.5, 1, 0.5] }}
          transition={{ duration: 2, repeat: Infinity }}
        />
      )}
      <div className="text-lg text-gray-400 mb-2">{label}</div>
      <div className={`text-3xl md:text-4xl font-bold ${color === "green" ? "text-green-400" : "text-yellow-400"}`}>
        {formatCurrency(value)}
      </div>
    </motion.div>
  );
};

export const TVMonthlySalesPanel = ({ goal }: TVMonthlySalesPanelProps) => {
  const isBatida = goal.current_value >= goal.target_value;
  const isSuperBatida = goal.current_value >= goal.super_meta;

  // Get current month name
  const monthName = new Date().toLocaleDateString("pt-BR", { month: "long" });

  return (
    <div className="min-h-screen p-8 flex flex-col">
      {/* Header */}
      <motion.div
        className="text-center mb-8"
        initial={{ opacity: 0, y: -30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
      >
        <h1 className="text-4xl md:text-5xl font-black flex items-center justify-center gap-4">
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

      {/* Main gauge */}
      <div className="flex-1 flex items-center justify-center">
        <SalesGauge goal={goal} />
      </div>

      {/* Bottom cards */}
      <motion.div
        className="grid grid-cols-2 gap-6 max-w-2xl mx-auto w-full mt-8"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.8 }}
      >
        <MetaCard
          label="Meta do Mês"
          value={goal.target_value}
          isActive={isBatida && !isSuperBatida}
          color="green"
        />
        <MetaCard
          label="Super Meta"
          value={goal.super_meta}
          isActive={isSuperBatida}
          color="yellow"
        />
      </motion.div>
    </div>
  );
};
