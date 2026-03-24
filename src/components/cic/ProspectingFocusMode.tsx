import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import { supabase } from "../../integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { Button } from "../ui/button";
import { Badge } from "../ui/badge";
import { Progress } from "../ui/progress";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "../ui/collapsible";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "../ui/dialog";
import { Label } from "../ui/label";
import { Textarea } from "../ui/textarea";
import { Input } from "../ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select";
import { RadioGroup, RadioGroupItem } from "../ui/radio-group";
import { Checkbox } from "../ui/checkbox";
import { ScrollArea } from "../ui/scroll-area";
import { useToast } from "../../hooks/use-toast";
import { 
  Phone, MessageCircle, X, Play, Pause, SkipForward, 
  Target, Clock, Users, Calendar, Trophy, Zap,
  ChevronRight, CheckCircle, Flame, History, ChevronDown, User, MessageSquare, CheckCircle2, Circle
} from "lucide-react";
import Confetti from "react-confetti";

interface Prospect {
  id: string;
  empresa: string;
  segmento: string | null;
  endereco: string | null;
  telefone: string | null;
  avaliacao: number | null;
  status: string;
  contato_nome: string | null;
  created_at: string;
}

interface CallLog {
  id: string;
  prospect_id: string;
  sdr_name: string | null;
  called_at: string;
  status: string;
  outcome: string | null;
  callback_date: string | null;
  notes: string | null;
  duration_seconds: number | null;
}

interface SessionMetrics {
  callsMade: number;
  answered: number;
  meetingsScheduled: number;
  totalDurationSeconds: number;
}

interface ProspectingFocusModeProps {
  onClose: () => void;
  onSessionEnd: () => void;
}

const DURATION_OPTIONS = [
  { value: 30, label: "30 minutos" },
  { value: 45, label: "45 minutos" },
  { value: 60, label: "1 hora" },
  { value: 90, label: "1h 30min" },
  { value: 120, label: "2 horas" },
  { value: 0, label: "Modo livre" },
];

const PITCH_STAGES = [
  { id: "inicio_pitch", label: "InÃƒÂ­cio do Pitch" },
  { id: "situacao", label: "SituaÃƒÂ§ÃƒÂ£o" },
  { id: "problema", label: "Problema" },
  { id: "implicacao", label: "ImplicaÃƒÂ§ÃƒÂ£o do Problema" },
  { id: "necessidade", label: "Necessidade de SoluÃƒÂ§ÃƒÂ£o" },
];

const MOTIVATIONAL_MESSAGES = [
  { threshold: 5, message: "Ã°Å¸â€Â¥ 5 ligaÃƒÂ§ÃƒÂµes! Continue assim!", emoji: "Ã°Å¸â€™Âª" },
  { threshold: 10, message: "Ã°Å¸Å½Â¯ 10 ligaÃƒÂ§ÃƒÂµes! VocÃƒÂª estÃƒÂ¡ on fire!", emoji: "Ã°Å¸â€Â¥" },
  { threshold: 15, message: "Ã¢Â­Â 15 ligaÃƒÂ§ÃƒÂµes! IncrÃƒÂ­vel!", emoji: "Ã¢Â­Â" },
  { threshold: 20, message: "Ã°Å¸Ââ€  20 ligaÃƒÂ§ÃƒÂµes! VocÃƒÂª ÃƒÂ© uma mÃƒÂ¡quina!", emoji: "Ã°Å¸Ââ€ " },
  { threshold: 25, message: "Ã°Å¸Å¡â‚¬ 25 ligaÃƒÂ§ÃƒÂµes! ImparÃƒÂ¡vel!", emoji: "Ã°Å¸Å¡â‚¬" },
];

export function ProspectingFocusMode({ onClose, onSessionEnd }: ProspectingFocusModeProps) {
  // Setup state
  const [setupPhase, setSetupPhase] = useState(true);
  const [selectedDuration, setSelectedDuration] = useState<number>(60);
  const [callsGoal, setCallsGoal] = useState<number>(20);
  
  // Session state
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [startTime, setStartTime] = useState<Date | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  
  // Queue state
  const [queue, setQueue] = useState<Prospect[]>([]);
  const [prospectLogs, setProspectLogs] = useState<Record<string, CallLog[]>>({});
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(false);
  
  // Metrics
  const [metrics, setMetrics] = useState<SessionMetrics>({
    callsMade: 0,
    answered: 0,
    meetingsScheduled: 0,
    totalDurationSeconds: 0
  });
  
  // Call log dialog state
  const [showCallLogDialog, setShowCallLogDialog] = useState(false);
  const [callStatus, setCallStatus] = useState("atendeu");
  const [durationMinutes, setDurationMinutes] = useState("");
  const [outcome, setOutcome] = useState("");
  const [callbackDate, setCallbackDate] = useState("");
  const [callbackTime, setCallbackTime] = useState("");
  const [notes, setNotes] = useState("");
  const [pitchStages, setPitchStages] = useState<Record<string, boolean>>({});
  const [lostAttentionAt, setLostAttentionAt] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // Summary state
  const [showSummary, setShowSummary] = useState(false);
  const [showConfetti, setShowConfetti] = useState(false);
  const [motivationalMessage, setMotivationalMessage] = useState<string | null>(null);
  
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const { toast } = useToast();

  const currentProspect = queue[currentIndex];
  const currentLogs = currentProspect ? (prospectLogs[currentProspect.id] || []) : [];
  const remainingSeconds = selectedDuration > 0 
    ? Math.max(0, selectedDuration * 60 - elapsedSeconds) 
    : 0;
  const progressPercent = callsGoal > 0 
    ? Math.min(100, (metrics.callsMade / callsGoal) * 100) 
    : 0;

  // Fetch and prioritize queue
  const fetchQueue = async () => {
    setLoading(true);
    try {
      const today = new Date().toISOString().split('T')[0];
      
      // Fetch all prospects
      const { data: prospects, error: prospectsError } = await supabase
        .from("outbound_prospects")
        .select("*");
      
      if (prospectsError) throw prospectsError;
      
      // Fetch all call logs
      const { data: callLogs, error: logsError } = await supabase
        .from("outbound_call_logs")
        .select("*")
        .order("called_at", { ascending: false });
      
      if (logsError) throw logsError;
      
      // Group logs by prospect
      const logsByProspect: Record<string, CallLog[]> = {};
      (callLogs || []).forEach(log => {
        if (!logsByProspect[log.prospect_id]) {
          logsByProspect[log.prospect_id] = [];
        }
        logsByProspect[log.prospect_id].push(log);
      });
      
      // Filter out completed prospects (with meetings scheduled)
      const activeProspects = (prospects || []).filter(p => {
        const logs = logsByProspect[p.id] || [];
        return !logs.some(l => l.outcome === "agendou_reuniao");
      });
      
      // Prioritize queue
      const withPriority = activeProspects.map(prospect => {
        const logs = logsByProspect[prospect.id] || [];
        const hasCallbackToday = logs.some(l => 
          l.outcome === "callback" && 
          l.callback_date && 
          l.callback_date.startsWith(today)
        );
        const neverContacted = logs.length === 0;
        const lastCallNoAnswer = logs.length > 0 && logs[0]?.status !== "atendeu";
        
        let priority = 3; // Default
        if (hasCallbackToday) priority = 1;
        else if (neverContacted) priority = 2;
        else if (lastCallNoAnswer) priority = 2.5;
        
        return { ...prospect, priority, callbackTime: logs.find(l => l.callback_date)?.callback_date };
      });
      
      // Sort by priority, then by callback time (for today's callbacks), then by created_at
      withPriority.sort((a, b) => {
        if (a.priority !== b.priority) return a.priority - b.priority;
        if (a.callbackTime && b.callbackTime) {
          return new Date(a.callbackTime).getTime() - new Date(b.callbackTime).getTime();
        }
        return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
      });
      
      setQueue(withPriority);
      setProspectLogs(logsByProspect);
    } catch (error) {
      console.error("Erro ao buscar fila:", error);
      toast({
        title: "Erro",
        description: "NÃƒÂ£o foi possÃƒÂ­vel carregar os leads.",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  // Start session
  const startSession = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("UsuÃƒÂ¡rio nÃƒÂ£o autenticado");
      
      const { data: profile } = await supabase
        .from("profiles")
        .select("name, email")
        .eq("id", user.id)
        .single();
      
      const { data, error } = await supabase
        .from("prospecting_sessions")
        .insert({
          sdr_id: user.id,
          sdr_name: profile?.name || profile?.email || user.email,
          planned_duration_minutes: selectedDuration || null,
          calls_goal: callsGoal
        })
        .select()
        .single();
      
      if (error) throw error;
      
      setSessionId(data.id);
      setStartTime(new Date());
      setSetupPhase(false);
      
      await fetchQueue();
    } catch (error: any) {
      console.error("Erro ao iniciar sessÃƒÂ£o:", error);
      toast({
        title: "Erro",
        description: error.message || "NÃƒÂ£o foi possÃƒÂ­vel iniciar a sessÃƒÂ£o.",
        variant: "destructive"
      });
    }
  };

  // Timer effect
  useEffect(() => {
    if (!setupPhase && !isPaused && startTime) {
      timerRef.current = setInterval(() => {
        const now = new Date();
        const elapsed = Math.floor((now.getTime() - startTime.getTime()) / 1000);
        setElapsedSeconds(elapsed);
        
        // Check if time is up for timed sessions
        if (selectedDuration > 0 && elapsed >= selectedDuration * 60) {
          endSession();
        }
      }, 1000);
    }
    
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, [setupPhase, isPaused, startTime, selectedDuration]);

  // End session
  const endSession = async () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
    }
    
    try {
      if (sessionId) {
        const durationMinutes = Math.floor(elapsedSeconds / 60);
        
        await supabase
          .from("prospecting_sessions")
          .update({
            ended_at: new Date().toISOString(),
            duration_minutes: durationMinutes,
            calls_made: metrics.callsMade,
            answered: metrics.answered,
            meetings_scheduled: metrics.meetingsScheduled
          })
          .eq("id", sessionId);
      }
      
      setShowSummary(true);
      
      // Show confetti if goal was reached
      if (metrics.callsMade >= callsGoal) {
        setShowConfetti(true);
        setTimeout(() => setShowConfetti(false), 5000);
      }
    } catch (error) {
      console.error("Erro ao encerrar sessÃƒÂ£o:", error);
    }
  };

  // Register call
  const handleSubmitCall = async () => {
    if (!currentProspect) return;
    
    setIsSubmitting(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("UsuÃƒÂ¡rio nÃƒÂ£o autenticado");
      
      const { data: profile } = await supabase
        .from("profiles")
        .select("name, email")
        .eq("id", user.id)
        .single();
      
      // Parse duration
      let durationSeconds: number | null = null;
      if (durationMinutes) {
        const minutes = parseFloat(durationMinutes);
        if (!isNaN(minutes)) {
          durationSeconds = Math.round(minutes * 60);
        }
      }
      
      // Parse callback date
      let callbackDatetime: string | null = null;
      if (outcome === "callback" && callbackDate) {
        const timeStr = callbackTime || "10:00";
        callbackDatetime = `${callbackDate}T${timeStr}:00`;
      }
      
      const pitchProgress = {
        stages: pitchStages,
        lost_attention_at: lostAttentionAt || null
      };
      
      const fullNotes = notes 
        ? `${notes}\n\n[Pitch Progress: ${JSON.stringify(pitchProgress)}]`
        : `[Pitch Progress: ${JSON.stringify(pitchProgress)}]`;
      
      const { error } = await supabase
        .from("outbound_call_logs")
        .insert({
          prospect_id: currentProspect.id,
          sdr_id: user.id,
          sdr_name: profile?.name || profile?.email || user.email,
          status: callStatus,
          duration_seconds: durationSeconds,
          outcome: outcome || null,
          notes: fullNotes,
          callback_date: callbackDatetime
        });
      
      if (error) throw error;
      
      // Update metrics
      const newMetrics = {
        ...metrics,
        callsMade: metrics.callsMade + 1,
        answered: callStatus === "atendeu" ? metrics.answered + 1 : metrics.answered,
        meetingsScheduled: outcome === "agendou_reuniao" ? metrics.meetingsScheduled + 1 : metrics.meetingsScheduled,
        totalDurationSeconds: metrics.totalDurationSeconds + (durationSeconds || 0)
      };
      setMetrics(newMetrics);
      
      // Check for motivational messages
      const milestone = MOTIVATIONAL_MESSAGES.find(m => m.threshold === newMetrics.callsMade);
      if (milestone) {
        setMotivationalMessage(milestone.message);
        setTimeout(() => setMotivationalMessage(null), 3000);
      }
      
      // Check for first meeting
      if (outcome === "agendou_reuniao" && newMetrics.meetingsScheduled === 1) {
        setShowConfetti(true);
        setTimeout(() => setShowConfetti(false), 3000);
        toast({
          title: "Ã°Å¸Å½â€° Primeira reuniÃƒÂ£o agendada!",
          description: "ParabÃƒÂ©ns! Continue assim!"
        });
      }
      
      // Check if goal reached
      if (newMetrics.callsMade === callsGoal) {
        setShowConfetti(true);
        setTimeout(() => setShowConfetti(false), 5000);
        toast({
          title: "Ã°Å¸Ââ€  Meta atingida!",
          description: `VocÃƒÂª completou ${callsGoal} ligaÃƒÂ§ÃƒÂµes! IncrÃƒÂ­vel!`
        });
      }
      
      // Reset form and advance
      resetCallForm();
      setShowCallLogDialog(false);
      advanceToNext();
      
    } catch (error: any) {
      console.error("Erro ao registrar ligaÃƒÂ§ÃƒÂ£o:", error);
      toast({
        title: "Erro",
        description: error.message || "NÃƒÂ£o foi possÃƒÂ­vel registrar a ligaÃƒÂ§ÃƒÂ£o.",
        variant: "destructive"
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetCallForm = () => {
    setCallStatus("atendeu");
    setDurationMinutes("");
    setOutcome("");
    setCallbackDate("");
    setCallbackTime("");
    setNotes("");
    setPitchStages({});
    setLostAttentionAt("");
  };

  const advanceToNext = () => {
    if (currentIndex < queue.length - 1) {
      setCurrentIndex(currentIndex + 1);
    } else {
      toast({
        title: "Fim da fila",
        description: "VocÃƒÂª percorreu todos os leads disponÃƒÂ­veis!"
      });
    }
  };

  const skipCurrent = () => {
    advanceToNext();
  };

  const openWhatsApp = (telefone: string | null) => {
    if (!telefone) return;
    const cleanPhone = telefone.replace(/\D/g, "");
    const formattedPhone = cleanPhone.startsWith("55") ? cleanPhone : `55${cleanPhone}`;
    window.open(`https://wa.me/+${formattedPhone}?text=Ol%C3%A1`, "_blank");
  };

  const formatTime = (seconds: number) => {
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    
    if (hrs > 0) {
      return `${hrs}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // Setup phase UI
  if (setupPhase) {
    return (
      <div className="fixed inset-0 bg-background z-50 flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Target className="h-6 w-6 text-primary" />
              Iniciar Bloco de ProspecÃƒÂ§ÃƒÂ£o
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-2">
              <Label>DuraÃƒÂ§ÃƒÂ£o do Bloco</Label>
              <Select 
                value={selectedDuration.toString()} 
                onValueChange={(v) => setSelectedDuration(parseInt(v))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {DURATION_OPTIONS.map(opt => (
                    <SelectItem key={opt.value} value={opt.value.toString()}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div className="space-y-2">
              <Label>Meta de LigaÃƒÂ§ÃƒÂµes</Label>
              <Input
                type="number"
                value={callsGoal}
                onChange={(e) => setCallsGoal(parseInt(e.target.value) || 0)}
                min={1}
                max={100}
              />
              <p className="text-xs text-muted-foreground">
                Quantas ligaÃƒÂ§ÃƒÂµes vocÃƒÂª quer fazer nesse bloco?
              </p>
            </div>
            
            <div className="flex gap-2">
              <Button variant="outline" onClick={onClose} className="flex-1">
                Cancelar
              </Button>
              <Button onClick={startSession} className="flex-1">
                <Play className="h-4 w-4 mr-2" />
                Iniciar
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Summary phase UI
  if (showSummary) {
    const avgDuration = metrics.callsMade > 0 
      ? Math.round(metrics.totalDurationSeconds / metrics.callsMade / 60 * 10) / 10 
      : 0;
    const goalReached = metrics.callsMade >= callsGoal;
    
    return (
      <div className="fixed inset-0 bg-background z-50 flex items-center justify-center p-4">
        {showConfetti && <Confetti recycle={false} numberOfPieces={200} />}
        
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <div className="mx-auto mb-4 p-4 rounded-full bg-primary/10">
              {goalReached ? (
                <Trophy className="h-12 w-12 text-primary" />
              ) : (
                <CheckCircle className="h-12 w-12 text-primary" />
              )}
            </div>
            <CardTitle className="text-2xl">
              {goalReached ? "Ã°Å¸Ââ€  Meta Atingida!" : "Bloco Finalizado!"}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-2 gap-4">
              <div className="text-center p-4 bg-muted rounded-lg">
                <p className="text-3xl font-bold text-primary">{metrics.callsMade}</p>
                <p className="text-sm text-muted-foreground">LigaÃƒÂ§ÃƒÂµes</p>
              </div>
              <div className="text-center p-4 bg-muted rounded-lg">
                <p className="text-3xl font-bold text-blue-500">{metrics.answered}</p>
                <p className="text-sm text-muted-foreground">Atenderam</p>
              </div>
              <div className="text-center p-4 bg-muted rounded-lg">
                <p className="text-3xl font-bold text-blue-500">{metrics.meetingsScheduled}</p>
                <p className="text-sm text-muted-foreground">ReuniÃƒÂµes</p>
              </div>
              <div className="text-center p-4 bg-muted rounded-lg">
                <p className="text-3xl font-bold">{formatTime(elapsedSeconds)}</p>
                <p className="text-sm text-muted-foreground">Tempo Total</p>
              </div>
            </div>
            
            {avgDuration > 0 && (
              <div className="text-center p-3 bg-muted/50 rounded-lg">
                <p className="text-sm text-muted-foreground">
                  Tempo mÃƒÂ©dio por ligaÃƒÂ§ÃƒÂ£o: <strong>{avgDuration} min</strong>
                </p>
              </div>
            )}
            
            <Button onClick={() => { onSessionEnd(); onClose(); }} className="w-full">
              Finalizar
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Main focus mode UI
  return (
    <div className="fixed inset-0 bg-background z-50 flex flex-col">
      {showConfetti && <Confetti recycle={false} numberOfPieces={200} />}
      
      {/* Motivational toast */}
      {motivationalMessage && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-60 bg-primary text-primary-foreground px-6 py-3 rounded-full shadow-lg animate-bounce">
          <span className="font-semibold">{motivationalMessage}</span>
        </div>
      )}
      
      {/* Header */}
      <div className="border-b bg-card p-4">
        <div className="container mx-auto flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <Flame className="h-5 w-5 text-orange-500" />
              <span className="font-semibold">Modo Foco</span>
            </div>
            
            {/* Timer */}
            <div className="flex items-center gap-2 bg-muted px-4 py-2 rounded-full">
              <Clock className="h-4 w-4" />
              <span className="font-mono text-lg font-bold">
                {selectedDuration > 0 ? formatTime(remainingSeconds) : formatTime(elapsedSeconds)}
              </span>
              <Button
                variant="ghost"
                size="icon"
                className="h-6 w-6"
                onClick={() => setIsPaused(!isPaused)}
              >
                {isPaused ? <Play className="h-3 w-3" /> : <Pause className="h-3 w-3" />}
              </Button>
            </div>
          </div>
          
          <Button variant="outline" onClick={endSession}>
            <X className="h-4 w-4 mr-2" />
            Encerrar Bloco
          </Button>
        </div>
      </div>
      
      {/* Progress bar */}
      <div className="bg-card border-b px-4 py-3">
        <div className="container mx-auto space-y-2">
          <div className="flex justify-between text-sm">
            <span>Progresso: {metrics.callsMade}/{callsGoal} ligaÃƒÂ§ÃƒÂµes</span>
            <span>{Math.round(progressPercent)}%</span>
          </div>
          <Progress value={progressPercent} className="h-3" />
        </div>
      </div>
      
      {/* Main content */}
      <div className="flex-1 overflow-auto p-4">
        <div className="container mx-auto max-w-4xl grid md:grid-cols-3 gap-6">
          
          {/* Current Lead - Main focus */}
          <div className="md:col-span-2 space-y-4">
            {loading ? (
              <Card className="p-8">
                <div className="flex justify-center">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                </div>
              </Card>
            ) : currentProspect ? (
              <Card className="border-2 border-primary/20">
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <Badge variant="outline">Lead {currentIndex + 1} de {queue.length}</Badge>
                    <Button variant="ghost" size="sm" onClick={skipCurrent}>
                      <SkipForward className="h-4 w-4 mr-1" />
                      Pular
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <h2 className="text-2xl font-bold">{currentProspect.empresa}</h2>
                    {currentProspect.segmento && (
                      <p className="text-muted-foreground">{currentProspect.segmento}</p>
                    )}
                  </div>
                  
                  {currentProspect.telefone && (
                    <div className="flex items-center gap-2 text-lg">
                      <Phone className="h-5 w-5 text-primary" />
                      <a 
                        href={`tel:${currentProspect.telefone}`} 
                        className="font-mono hover:underline"
                      >
                        {currentProspect.telefone}
                      </a>
                    </div>
                  )}
                  
                  {currentProspect.contato_nome && (
                    <p className="text-sm">Ã°Å¸â€˜Â¤ Contato: {currentProspect.contato_nome}</p>
                  )}
                  
                  {currentProspect.endereco && (
                    <p className="text-sm text-muted-foreground">Ã°Å¸â€œÂ {currentProspect.endereco}</p>
                  )}
                  
                  {/* Call History for callbacks */}
                  {currentLogs.length > 0 && (
                    <Collapsible defaultOpen={currentLogs.some(l => l.outcome === "callback")}>
                      <CollapsibleTrigger asChild>
                        <Button variant="ghost" size="sm" className="w-full justify-between text-muted-foreground hover:text-foreground">
                          <span className="flex items-center gap-2">
                            <History className="h-4 w-4" />
                            HistÃƒÂ³rico ({currentLogs.length} ligaÃƒÂ§ÃƒÂ£o{currentLogs.length > 1 ? "ÃƒÂµes" : ""})
                          </span>
                          <ChevronDown className="h-4 w-4" />
                        </Button>
                      </CollapsibleTrigger>
                      <CollapsibleContent>
                        <div className="space-y-2 mt-2 max-h-[200px] overflow-y-auto">
                          {currentLogs.slice(0, 5).map(log => {
                            const statusMap: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
                              atendeu: { label: "Atendeu", variant: "default" },
                              nao_atendeu: { label: "NÃƒÂ£o Atendeu", variant: "destructive" },
                              ocupado: { label: "Ocupado", variant: "secondary" },
                              caixa_postal: { label: "Caixa Postal", variant: "secondary" },
                              numero_invalido: { label: "InvÃƒÂ¡lido", variant: "destructive" },
                            };
                            const outcomeMap: Record<string, string> = {
                              agendou_reuniao: "Ã°Å¸â€œâ€¦ ReuniÃƒÂ£o",
                              enviou_material: "Ã°Å¸â€œÂ± Material",
                              sem_interesse: "Ã°Å¸Å¡Â« Sem interesse",
                              callback: "Ã°Å¸â€â€ž Callback",
                            };
                            const st = statusMap[log.status] || { label: log.status, variant: "outline" as const };
                            
                            // Parse notes to extract text without SPIN JSON
                            const parseLogNotes = (notes: string | null) => {
                              if (!notes) return null;
                              const match = notes.match(/\[Pitch Progress:\s*\{.*\}\]/s);
                              const text = match ? notes.replace(match[0], "").trim() : notes.trim();
                              return text || null;
                            };
                            
                            const cleanNotes = parseLogNotes(log.notes);
                            const logDate = new Date(log.called_at);
                            
                            return (
                              <div key={log.id} className="border rounded-lg p-3 bg-muted/30 space-y-1.5 text-sm">
                                <div className="flex items-center justify-between">
                                  <Badge variant={st.variant} className="text-xs">{st.label}</Badge>
                                  <span className="text-xs text-muted-foreground">
                                    {logDate.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" })} ÃƒÂ s {logDate.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}
                                  </span>
                                </div>
                                <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                                  {log.sdr_name && (
                                    <span className="flex items-center gap-1"><User className="h-3 w-3" />{log.sdr_name}</span>
                                  )}
                                  {log.outcome && <span>{outcomeMap[log.outcome] || log.outcome}</span>}
                                  {log.callback_date && (
                                    <span className="text-orange-600 dark:text-orange-400">
                                      Ã°Å¸â€œâ€¦ Callback: {new Date(log.callback_date).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" })}, {new Date(log.callback_date).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}
                                    </span>
                                  )}
                                </div>
                                {cleanNotes && (
                                  <div className="flex items-start gap-1.5 text-xs bg-background/50 p-2 rounded">
                                    <MessageSquare className="h-3 w-3 mt-0.5 shrink-0 text-muted-foreground" />
                                    <span>{cleanNotes}</span>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </CollapsibleContent>
                    </Collapsible>
                  )}

                  {/* Action buttons */}
                  <div className="grid grid-cols-2 gap-3 pt-4">
                    <Button 
                      size="lg" 
                      className="h-14 text-lg"
                      onClick={() => window.open(`tel:${currentProspect.telefone}`, '_self')}
                      disabled={!currentProspect.telefone}
                    >
                      <Phone className="h-5 w-5 mr-2" />
                      Ligar
                    </Button>
                    <Button 
                      size="lg" 
                      variant="outline"
                      className="h-14 text-lg"
                      onClick={() => openWhatsApp(currentProspect.telefone)}
                      disabled={!currentProspect.telefone}
                    >
                      <MessageCircle className="h-5 w-5 mr-2" />
                      WhatsApp
                    </Button>
                  </div>
                  
                  <Button 
                    size="lg" 
                    variant="secondary"
                    className="w-full h-12"
                    onClick={() => setShowCallLogDialog(true)}
                  >
                    <CheckCircle className="h-5 w-5 mr-2" />
                    Registrar LigaÃƒÂ§ÃƒÂ£o
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <Card className="p-8 text-center">
                <p className="text-muted-foreground">Nenhum lead disponÃƒÂ­vel na fila.</p>
              </Card>
            )}
          </div>
          
          {/* Sidebar - Queue and Metrics */}
          <div className="space-y-4">
            {/* Session metrics */}
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Zap className="h-4 w-4" />
                  SessÃƒÂ£o Atual
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">LigaÃƒÂ§ÃƒÂµes</span>
                  <span className="font-bold text-lg">{metrics.callsMade}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">Atenderam</span>
                  <span className="font-bold text-lg text-blue-500">{metrics.answered}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">ReuniÃƒÂµes</span>
                  <span className="font-bold text-lg text-blue-500">{metrics.meetingsScheduled}</span>
                </div>
              </CardContent>
            </Card>
            
            {/* Queue preview */}
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Users className="h-4 w-4" />
                  PrÃƒÂ³ximos na Fila
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-[200px]">
                  <div className="space-y-2">
                    {queue.slice(currentIndex + 1, currentIndex + 6).map((prospect, idx) => (
                      <div 
                        key={prospect.id}
                        className="flex items-center gap-2 p-2 rounded-lg bg-muted/50 text-sm"
                      >
                        <ChevronRight className="h-3 w-3 text-muted-foreground" />
                        <span className="truncate flex-1">{prospect.empresa}</span>
                      </div>
                    ))}
                    {queue.length <= currentIndex + 1 && (
                      <p className="text-sm text-muted-foreground text-center py-4">
                        Fim da fila
                      </p>
                    )}
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
      
      {/* Call Log Dialog */}
      <Dialog open={showCallLogDialog} onOpenChange={setShowCallLogDialog}>
        <DialogContent className="max-w-md max-h-[90vh]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Phone className="h-5 w-5" />
              Registrar LigaÃƒÂ§ÃƒÂ£o
            </DialogTitle>
            <DialogDescription>
              {currentProspect?.empresa}
            </DialogDescription>
          </DialogHeader>
          
          <ScrollArea className="max-h-[60vh] pr-4">
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Status da LigaÃƒÂ§ÃƒÂ£o</Label>
                <Select value={callStatus} onValueChange={setCallStatus}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="atendeu">Ã¢Å“â€¦ Atendeu</SelectItem>
                    <SelectItem value="nao_atendeu">Ã¢ÂÅ’ NÃƒÂ£o Atendeu</SelectItem>
                    <SelectItem value="ocupado">Ã°Å¸â€Â´ Ocupado</SelectItem>
                    <SelectItem value="caixa_postal">Ã°Å¸â€œÂ­ Caixa Postal</SelectItem>
                    <SelectItem value="numero_invalido">Ã¢Å¡Â Ã¯Â¸Â NÃƒÂºmero InvÃƒÂ¡lido</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              {callStatus === "atendeu" && (
                <>
                  <div className="space-y-2">
                    <Label>DuraÃƒÂ§ÃƒÂ£o (minutos)</Label>
                    <Input
                      type="number"
                      placeholder="Ex: 5"
                      value={durationMinutes}
                      onChange={(e) => setDurationMinutes(e.target.value)}
                      step="0.5"
                      min="0"
                    />
                  </div>
                  
                  <div className="space-y-3 p-3 bg-muted/50 rounded-lg border">
                    <Label className="text-sm font-semibold">Ã°Å¸â€œÅ  Progresso do Pitch (SPIN)</Label>
                    <div className="space-y-2">
                      {PITCH_STAGES.map((stage) => (
                        <div key={stage.id} className="flex items-center space-x-2">
                          <Checkbox
                            id={`focus-${stage.id}`}
                            checked={pitchStages[stage.id] || false}
                            onCheckedChange={(checked) => 
                              setPitchStages(prev => ({ ...prev, [stage.id]: checked as boolean }))
                            }
                          />
                          <Label htmlFor={`focus-${stage.id}`} className="font-normal cursor-pointer text-sm">
                            {stage.label}
                          </Label>
                        </div>
                      ))}
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <Label>Resultado</Label>
                    <RadioGroup value={outcome} onValueChange={setOutcome}>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="agendou_reuniao" id="focus-agendou" />
                        <Label htmlFor="focus-agendou" className="font-normal cursor-pointer">
                          Ã°Å¸â€œâ€¦ Agendou reuniÃƒÂ£o
                        </Label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="enviou_material" id="focus-material" />
                        <Label htmlFor="focus-material" className="font-normal cursor-pointer">
                          Ã°Å¸â€œÂ± Enviou WhatsApp/Material
                        </Label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="sem_interesse" id="focus-sem" />
                        <Label htmlFor="focus-sem" className="font-normal cursor-pointer">
                          Ã°Å¸Å¡Â« Sem interesse
                        </Label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="callback" id="focus-callback" />
                        <Label htmlFor="focus-callback" className="font-normal cursor-pointer">
                          Ã°Å¸â€â€ž Callback
                        </Label>
                      </div>
                    </RadioGroup>
                  </div>
                  
                  {outcome === "callback" && (
                    <div className="space-y-2 p-3 bg-muted/50 rounded-lg">
                      <Label>Quando ligar novamente?</Label>
                      <div className="flex gap-2">
                        <Input
                          type="date"
                          value={callbackDate}
                          onChange={(e) => setCallbackDate(e.target.value)}
                          className="flex-1"
                        />
                        <Input
                          type="time"
                          value={callbackTime}
                          onChange={(e) => setCallbackTime(e.target.value)}
                          className="w-[100px]"
                        />
                      </div>
                    </div>
                  )}
                </>
              )}
              
              <div className="space-y-2">
                <Label>ObservaÃƒÂ§ÃƒÂµes</Label>
                <Textarea
                  placeholder="Notas sobre a ligaÃƒÂ§ÃƒÂ£o..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={2}
                />
              </div>
            </div>
          </ScrollArea>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCallLogDialog(false)}>
              Cancelar
            </Button>
            <Button onClick={handleSubmitCall} disabled={isSubmitting}>
              {isSubmitting ? "Salvando..." : "Salvar e AvanÃƒÂ§ar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
