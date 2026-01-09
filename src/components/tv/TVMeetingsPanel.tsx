import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { CalendarClock, Calendar, Clock, User, AlertCircle } from "lucide-react";
import { format, isToday, addDays, startOfDay, endOfDay, startOfWeek, endOfWeek, formatDistanceToNow, isBefore } from "date-fns";
import { ptBR } from "date-fns/locale";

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

// Formata data relativa em pt-BR
const formatRelativeTime = (dateStr: string): string => {
  const date = new Date(dateStr);
  const now = new Date();
  
  if (isBefore(date, now)) {
    return "agora";
  }
  
  return formatDistanceToNow(date, { 
    addSuffix: false, 
    locale: ptBR 
  });
};

// Formata data para exibição na lista
const formatMeetingDate = (dateStr: string): string => {
  const date = new Date(dateStr);
  
  if (isToday(date)) {
    return `Hoje, ${format(date, "HH:mm", { locale: ptBR })}`;
  }
  
  return format(date, "EEE, dd MMM · HH:mm", { locale: ptBR });
};

// Componente de Card de Meta (similar às outras telas)
function GoalCard({
  countMonth,
  monthGoal,
  progress,
  remaining,
}: {
  countMonth: number;
  monthGoal: number;
  progress: number;
  remaining: number;
}) {
  const isGoalMet = progress >= 100;
  
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.4 }}
      className={`bg-gradient-to-br ${
        isGoalMet 
          ? "from-green-500/20 via-emerald-500/10 to-transparent border-green-500/30" 
          : "from-amber-500/20 via-orange-500/10 to-transparent border-amber-500/30"
      } backdrop-blur-md border rounded-3xl p-8`}
    >
      <div className="flex items-center gap-4 mb-4">
        <div className={`p-3 rounded-xl ${isGoalMet ? "bg-green-500/30" : "bg-amber-500/30"}`}>
          <AlertCircle className={`w-8 h-8 ${isGoalMet ? "text-green-400" : "text-amber-400"}`} />
        </div>
        <div>
          <p className="text-white/60 text-sm font-semibold tracking-widest uppercase">
            Meta do Mês
          </p>
          <p className={`text-4xl font-black ${isGoalMet ? "text-green-400" : "text-amber-400"}`}>
            {monthGoal}
          </p>
        </div>
      </div>
      
      {/* Barra de progresso */}
      <div className="mb-4">
        <div className="h-4 bg-white/10 rounded-full overflow-hidden">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${progress}%` }}
            transition={{ delay: 0.6, duration: 1, ease: "easeOut" }}
            className={`h-full rounded-full ${
              isGoalMet 
                ? "bg-gradient-to-r from-green-500 to-emerald-400" 
                : "bg-gradient-to-r from-amber-500 to-orange-400"
            }`}
          />
        </div>
      </div>
      
      {/* Stats */}
      <div className="flex justify-between text-sm">
        <div>
          <p className="text-white/50">Realizadas</p>
          <p className="text-2xl font-bold text-white">{countMonth}</p>
        </div>
        <div className="text-right">
          <p className="text-white/50">{isGoalMet ? "Excedente" : "Faltam"}</p>
          <p className={`text-2xl font-bold ${isGoalMet ? "text-green-400" : "text-amber-400"}`}>
            {isGoalMet ? countMonth - monthGoal : remaining}
          </p>
        </div>
      </div>
      
      {/* Porcentagem */}
      <div className="mt-4 text-center">
        <p className={`text-5xl font-black ${isGoalMet ? "text-green-400" : "text-white"}`}>
          {Math.round(progress)}%
        </p>
        <p className="text-white/50 text-sm">da meta</p>
      </div>
    </motion.div>
  );
}

// Componente de item da lista
function MeetingItem({
  meeting,
  index,
}: {
  meeting: Meeting;
  index: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: 0.8 + index * 0.1 }}
      className="flex items-center gap-4 py-3 px-4 rounded-xl bg-white/5 border border-white/5 hover:bg-white/10 transition-colors"
    >
      {/* Hora */}
      <div className="flex-shrink-0 w-32">
        <p className="text-sm font-medium text-blue-400">
          {formatMeetingDate(meeting.scheduled_at)}
        </p>
      </div>
      
      {/* Título */}
      <div className="flex-1 min-w-0">
        <p className="text-white font-semibold truncate">{meeting.title}</p>
        {meeting.lead_name && (
          <p className="text-white/50 text-sm truncate flex items-center gap-1">
            <User className="w-3 h-3" />
            {meeting.lead_name}
          </p>
        )}
      </div>
      
      {/* Owner */}
      {meeting.owner_name && (
        <div className="flex-shrink-0">
          <span className="px-3 py-1 rounded-full bg-white/10 text-white/70 text-xs font-medium">
            {meeting.owner_name}
          </span>
        </div>
      )}
      
      {/* Status chip */}
      <div className="flex-shrink-0">
        <span className="px-3 py-1 rounded-full bg-blue-500/20 text-blue-400 text-xs font-medium">
          Agendada
        </span>
      </div>
    </motion.div>
  );
}

// Empty state
function EmptyState() {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ delay: 0.5 }}
      className="flex flex-col items-center justify-center py-12 px-8 bg-white/5 backdrop-blur-md border border-white/10 rounded-2xl"
    >
      <div className="p-4 rounded-full bg-blue-500/20 mb-4">
        <CalendarClock className="w-12 h-12 text-blue-400" />
      </div>
      <h3 className="text-xl font-bold text-white mb-2">Nenhuma reunião agendada</h3>
      <p className="text-white/50 text-center max-w-md">
        Não há reuniões agendadas para este período. Agende uma nova reunião para acompanhar aqui.
      </p>
    </motion.div>
  );
}

export function TVMeetingsPanel({
  meetings,
  countMonth,
  countToday,
  countNext7Days,
  monthGoal = 0,
}: TVMeetingsPanelProps) {
  // Próxima reunião
  const nextMeeting = meetings.length > 0 ? meetings[0] : null;
  
  // Progresso para a meta (se existir)
  const hasGoal = monthGoal > 0;
  const progress = hasGoal ? Math.min((countMonth / monthGoal) * 100, 100) : 0;
  const remaining = hasGoal ? Math.max(monthGoal - countMonth, 0) : 0;
  
  // Cor de fundo dinâmica baseada no progresso
  const getBackgroundColor = () => {
    if (!hasGoal) return "#0a0a1a"; // Azul escuro padrão
    if (progress >= 100) return "#0a1a14"; // Verde escuro
    if (progress >= 50) return "#0a0a1a"; // Azul escuro
    return "#0a0a1a"; // Azul escuro
  };

  // Get current month name
  const monthName = new Date().toLocaleDateString("pt-BR", { month: "long" });
  const year = new Date().getFullYear();

  return (
    <div 
      className="min-h-screen flex flex-col relative overflow-hidden transition-colors duration-1000 p-8 lg:p-12"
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
        className="text-center mb-8 z-10"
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
          {monthName} {year}
        </motion.p>
      </motion.div>

      {/* Container principal - 2 colunas no desktop */}
      <div className="flex-1 flex flex-col lg:flex-row gap-8 z-10">
        {/* Coluna esquerda - KPI principal */}
        <div className="flex-1 flex flex-col gap-6">
          {/* Card KPI Hero */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.2 }}
            className="bg-gradient-to-br from-blue-500/20 via-cyan-500/10 to-transparent backdrop-blur-md border border-blue-500/30 rounded-3xl p-8 lg:p-12"
          >
            <div className="flex items-start gap-6">
              {/* Ícone grande */}
              <div className="p-6 rounded-2xl bg-blue-500/30 shadow-lg shadow-blue-500/20">
                <CalendarClock className="w-16 h-16 text-blue-400" aria-label="Ícone de calendário com relógio" />
              </div>
              
              {/* Conteúdo */}
              <div className="flex-1">
                <p className="text-white/60 text-lg font-semibold tracking-widest uppercase mb-2">
                  Agendadas no mês
                </p>
                
                {/* Número gigante */}
                <motion.p
                  initial={{ scale: 0.5, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ delay: 0.4, type: "spring" }}
                  className="text-9xl lg:text-[12rem] font-black text-white leading-none"
                >
                  {countMonth}
                </motion.p>
                
                {/* Próxima reunião */}
                {nextMeeting && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.6 }}
                    className="mt-4 flex items-center gap-2 text-white/70"
                  >
                    <Clock className="w-4 h-4 text-cyan-400" />
                    <span className="text-sm">
                      Próxima reunião em{" "}
                      <span className="font-semibold text-cyan-400">
                        {formatRelativeTime(nextMeeting.scheduled_at)}
                      </span>
                    </span>
                  </motion.div>
                )}
                
                {/* Barra de progresso (se tiver meta) */}
                {hasGoal && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.7 }}
                    className="mt-6"
                  >
                    <div className="flex justify-between text-sm text-white/60 mb-2">
                      <span>Progresso da meta</span>
                      <span>
                        Meta: <span className="font-bold text-white">{monthGoal}</span> | Faltam{" "}
                        <span className="font-bold text-white">{remaining}</span>
                      </span>
                    </div>
                    <div className="h-3 bg-white/10 rounded-full overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${progress}%` }}
                        transition={{ delay: 0.8, duration: 1, ease: "easeOut" }}
                        className={`h-full rounded-full ${
                          progress >= 100 
                            ? "bg-gradient-to-r from-green-500 to-emerald-400" 
                            : "bg-gradient-to-r from-blue-500 to-cyan-400"
                        }`}
                      />
                    </div>
                  </motion.div>
                )}
              </div>
            </div>
          </motion.div>
          
          {/* Card de Meta */}
          {hasGoal && (
            <GoalCard
              countMonth={countMonth}
              monthGoal={monthGoal}
              progress={progress}
              remaining={remaining}
            />
          )}
        </div>
        
        {/* Coluna direita - Lista de reuniões */}
        <div className="lg:w-[500px] flex flex-col">
          <motion.div
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.6 }}
            className="flex items-center gap-2 mb-4"
          >
            <h2 className="text-xl font-bold text-white">Próximas Reuniões</h2>
            <span className="px-2 py-1 rounded-full bg-blue-500/20 text-blue-400 text-xs font-medium">
              {meetings.length}
            </span>
          </motion.div>
          
          {meetings.length > 0 ? (
            <div className="flex-1 overflow-y-auto space-y-2 pr-2 max-h-[500px]">
              {meetings.slice(0, 10).map((meeting, index) => (
                <MeetingItem key={meeting.id} meeting={meeting} index={index} />
              ))}
            </div>
          ) : (
            <EmptyState />
          )}
        </div>
      </div>

      {/* Status de meta batida */}
      {hasGoal && progress >= 100 && (
        <motion.div
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 1.5, type: "spring" }}
          className="fixed bottom-20 left-1/2 -translate-x-1/2 z-20"
        >
          <div className="bg-gradient-to-r from-green-500 via-emerald-500 to-green-600 text-black font-black text-lg px-8 py-3 rounded-full shadow-lg shadow-green-500/40 flex items-center gap-2">
            <span>🎯</span>
            META DE REUNIÕES BATIDA!
            <span>🎯</span>
          </div>
        </motion.div>
      )}
    </div>
  );
}
