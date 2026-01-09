import { motion } from "framer-motion";
import { CalendarClock, Clock, User } from "lucide-react";
import { format, isToday, formatDistanceToNow, isBefore } from "date-fns";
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
      <div className="flex-shrink-0 w-32">
        <p className="text-sm font-medium text-blue-400">
          {formatMeetingDate(meeting.scheduled_at)}
        </p>
      </div>
      
      <div className="flex-1 min-w-0">
        <p className="text-white font-semibold truncate">{meeting.title}</p>
        {meeting.lead_name && (
          <p className="text-white/50 text-sm truncate flex items-center gap-1">
            <User className="w-3 h-3" />
            {meeting.lead_name}
          </p>
        )}
      </div>
      
      {meeting.owner_name && (
        <div className="flex-shrink-0">
          <span className="px-3 py-1 rounded-full bg-white/10 text-white/70 text-xs font-medium">
            {meeting.owner_name}
          </span>
        </div>
      )}
      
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
  monthGoal = 0,
}: TVMeetingsPanelProps) {
  const nextMeeting = meetings.length > 0 ? meetings[0] : null;
  
  const hasGoal = monthGoal > 0;
  const progress = hasGoal ? (countMonth / monthGoal) * 100 : 0;
  const progressCapped = Math.min(progress, 100);
  
  // Cor de fundo dinâmica baseada no progresso
  const getBackgroundColor = () => {
    if (!hasGoal) return "#0a0a1a";
    if (progress >= 100) return "#0a1a14";
    return "#0a0a1a";
  };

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
            animate={{ rotate: [0, 10, -10, 0] }}
            transition={{ duration: 2, repeat: Infinity, repeatDelay: 3, ease: "easeInOut" }}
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
        {/* Coluna esquerda - KPI principal + Card de Meta */}
        <div className="flex-1 flex flex-col lg:flex-row gap-6">
          {/* Card KPI Hero */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.2 }}
            className="flex-1 bg-gradient-to-br from-blue-500/20 via-cyan-500/10 to-transparent backdrop-blur-md border border-blue-500/30 rounded-3xl p-8 lg:p-12"
          >
            <div className="flex items-start gap-6">
              <div className="p-6 rounded-2xl bg-blue-500/30 shadow-lg shadow-blue-500/20">
                <CalendarClock className="w-16 h-16 text-blue-400" aria-label="Ícone de calendário com relógio" />
              </div>
              
              <div className="flex-1">
                <p className="text-white/60 text-lg font-semibold tracking-widest uppercase mb-2">
                  Agendadas no mês
                </p>
                
                <motion.p
                  initial={{ scale: 0.5, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ delay: 0.4, type: "spring" }}
                  className="text-9xl lg:text-[12rem] font-black text-white leading-none"
                >
                  {countMonth}
                </motion.p>
                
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
              </div>
            </div>
          </motion.div>
          
          {/* Card de Meta - Simples */}
          {hasGoal && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              className="lg:w-64 bg-white/5 backdrop-blur-md border border-white/10 rounded-3xl p-6 flex flex-col justify-center"
            >
              <div className="flex items-center gap-2 mb-3">
                <div className={`w-3 h-3 rounded-full ${progress >= 100 ? "bg-green-500" : "bg-emerald-500"}`} />
                <p className="text-white/60 text-sm font-semibold tracking-widest uppercase">
                  META
                </p>
              </div>
              
              <p className="text-5xl lg:text-6xl font-black text-white mb-4">
                {monthGoal}
              </p>
              
              {/* Porcentagem grande */}
              <div className="mt-auto">
                <p className={`text-4xl font-black ${progress >= 100 ? "text-green-400" : "text-white"}`}>
                  {Math.round(progress)}%
                </p>
                <p className="text-white/50 text-sm">atingido</p>
              </div>
            </motion.div>
          )}
        </div>
        
        {/* Coluna direita - Lista de reuniões */}
        <div className="lg:w-[450px] flex flex-col">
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
