import { useEffect, useState } from "react";
import { supabase } from "../../integrations/supabase/client";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "../ui/dialog";
import { Badge } from "../ui/badge";
import { ScrollArea } from "../ui/scroll-area";
import { History, Phone, Clock, User, Calendar, CheckCircle2, Circle, MessageSquare } from "lucide-react";

interface SpinStages {
  inicio_pitch?: boolean;
  situacao?: boolean;
  problema?: boolean;
  implicacao?: boolean;
  necessidade?: boolean;
}

interface SpinData {
  stages?: SpinStages;
  lost_at?: string;
}

const SPIN_STAGE_LABELS: Record<string, string> = {
  inicio_pitch: "InÃƒÂ­cio do Pitch",
  situacao: "SituaÃƒÂ§ÃƒÂ£o",
  problema: "Problema",
  implicacao: "ImplicaÃƒÂ§ÃƒÂ£o",
  necessidade: "Necessidade",
};

function parseNotes(notes: string): { text: string | null; spin: SpinData | null } {
  // Try to extract [Pitch Progress: {...}] from notes
  const match = notes.match(/\[Pitch Progress:\s*(\{.*\})\]/s);
  if (!match) return { text: notes.trim() || null, spin: null };

  const textPart = notes.replace(match[0], "").trim();
  try {
    const parsed = JSON.parse(match[1]);
    return { text: textPart || null, spin: parsed as SpinData };
  } catch {
    return { text: notes.trim(), spin: null };
  }
}

function NotesDisplay({ notes }: { notes: string }) {
  const { text, spin } = parseNotes(notes);

  return (
    <div className="space-y-2">
      {text && (
        <div className="flex items-start gap-2 text-sm text-muted-foreground bg-muted/50 p-2.5 rounded-lg">
          <MessageSquare className="h-3.5 w-3.5 mt-0.5 shrink-0" />
          <span>{text}</span>
        </div>
      )}
      {spin?.stages && (
        <div className="bg-muted/30 border rounded-lg p-3 space-y-2">
          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Progresso SPIN</p>
          <div className="flex flex-wrap gap-x-4 gap-y-1.5">
            {Object.entries(SPIN_STAGE_LABELS).map(([key, label]) => {
              const completed = spin.stages?.[key as keyof SpinStages] === true;
              const lostHere = spin.lost_at === key;
              return (
                <div key={key} className="flex items-center gap-1.5 text-xs">
                  {completed ? (
                    <CheckCircle2 className="h-3.5 w-3.5 text-blue-500" />
                  ) : lostHere ? (
                    <Circle className="h-3.5 w-3.5 text-destructive" />
                  ) : (
                    <Circle className="h-3.5 w-3.5 text-muted-foreground/40" />
                  )}
                  <span className={completed ? "font-medium" : lostHere ? "text-destructive" : "text-muted-foreground/60"}>
                    {label}
                  </span>
                </div>
              );
            })}
          </div>
          {spin.lost_at && (
            <p className="text-xs text-destructive mt-1">
              Ã¢Å¡Â  Perdeu atenÃƒÂ§ÃƒÂ£o em: {SPIN_STAGE_LABELS[spin.lost_at] || spin.lost_at}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

interface CallLog {
  id: string;
  prospect_id: string;
  sdr_id: string;
  sdr_name: string | null;
  called_at: string;
  status: string;
  duration_seconds: number | null;
  outcome: string | null;
  notes: string | null;
  callback_date: string | null;
}

interface Prospect {
  id: string;
  empresa: string;
  telefone: string | null;
}

interface ProspectCallHistoryProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  prospect: Prospect;
  logs: CallLog[];
}

const statusLabels: Record<string, { label: string; color: string }> = {
  atendeu: { label: "Atendeu", color: "bg-blue-500" },
  nao_atendeu: { label: "NÃƒÂ£o Atendeu", color: "bg-red-500" },
  ocupado: { label: "Ocupado", color: "bg-orange-500" },
  caixa_postal: { label: "Caixa Postal", color: "bg-yellow-500" },
  numero_invalido: { label: "NÃƒÂºmero InvÃƒÂ¡lido", color: "bg-gray-500" }
};

const outcomeLabels: Record<string, string> = {
  agendou_reuniao: "Ã°Å¸â€œâ€¦ Agendou ReuniÃƒÂ£o",
  enviou_material: "Ã°Å¸â€œÂ± Enviou Material",
  sem_interesse: "Ã°Å¸Å¡Â« Sem Interesse",
  callback: "Ã°Å¸â€â€ž Callback"
};

export function ProspectCallHistory({ open, onOpenChange, prospect, logs }: ProspectCallHistoryProps) {
  const [fullLogs, setFullLogs] = useState<CallLog[]>(logs);

  useEffect(() => {
    if (open && logs.length === 0) {
      // Fetch logs if not provided
      const fetchLogs = async () => {
        const { data } = await supabase
          .from("outbound_call_logs")
          .select("*")
          .eq("prospect_id", prospect.id)
          .order("called_at", { ascending: false });
        
        if (data) setFullLogs(data);
      };
      fetchLogs();
    } else {
      setFullLogs(logs);
    }
  }, [open, prospect.id, logs]);

  const formatDuration = (seconds: number | null) => {
    if (!seconds) return null;
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  const formatDateTime = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <History className="h-5 w-5" />
            HistÃƒÂ³rico de LigaÃƒÂ§ÃƒÂµes - {prospect.empresa}
          </DialogTitle>
        </DialogHeader>

        {prospect.telefone && (
          <p className="text-sm text-muted-foreground">Ã°Å¸â€œÅ¾ {prospect.telefone}</p>
        )}

        <ScrollArea className="max-h-[400px]">
          {fullLogs.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Phone className="h-10 w-10 mx-auto mb-2 opacity-50" />
              <p>Nenhuma ligaÃƒÂ§ÃƒÂ£o registrada ainda.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {fullLogs.map((log) => {
                const statusInfo = statusLabels[log.status] || { label: log.status, color: "bg-gray-500" };
                
                return (
                  <div 
                    key={log.id} 
                    className="border rounded-lg p-4 space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <Badge className={statusInfo.color}>
                        {statusInfo.label}
                      </Badge>
                      <span className="text-sm text-muted-foreground">
                        {formatDateTime(log.called_at)}
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-3 text-sm">
                      {log.sdr_name && (
                        <span className="flex items-center gap-1 text-muted-foreground">
                          <User className="h-3 w-3" />
                          {log.sdr_name}
                        </span>
                      )}
                      {log.duration_seconds && (
                        <span className="flex items-center gap-1 text-muted-foreground">
                          <Clock className="h-3 w-3" />
                          {formatDuration(log.duration_seconds)}
                        </span>
                      )}
                    </div>

                    {log.outcome && (
                      <p className="text-sm font-medium">
                        {outcomeLabels[log.outcome] || log.outcome}
                      </p>
                    )}

                    {log.callback_date && (
                      <p className="text-sm text-orange-600 flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        Callback: {new Date(log.callback_date).toLocaleDateString("pt-BR", {
                          day: "2-digit",
                          month: "2-digit",
                          year: "numeric",
                          hour: "2-digit",
                          minute: "2-digit"
                        })}
                      </p>
                    )}

                    {log.notes && <NotesDisplay notes={log.notes} />}
                  </div>
                );
              })}
            </div>
          )}
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
