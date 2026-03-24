import { useState } from "react";
import { supabase } from "../../integrations/supabase/client";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "../ui/dialog";
import { Button } from "../ui/button";
import { Label } from "../ui/label";
import { Textarea } from "../ui/textarea";
import { Input } from "../ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select";
import { RadioGroup, RadioGroupItem } from "../ui/radio-group";
import { Checkbox } from "../ui/checkbox";
import { useToast } from "../../hooks/use-toast";
import { Phone } from "lucide-react";
import { ScrollArea } from "../ui/scroll-area";

interface Prospect {
  id: string;
  empresa: string;
  telefone: string | null;
}

interface CallLogDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  prospect: Prospect;
  onSuccess: () => void;
}

const PITCH_STAGES = [
  { id: "inicio_pitch", label: "InÃƒÂ­cio do Pitch" },
  { id: "situacao", label: "SituaÃƒÂ§ÃƒÂ£o" },
  { id: "problema", label: "Problema" },
  { id: "implicacao", label: "ImplicaÃƒÂ§ÃƒÂ£o do Problema" },
  { id: "necessidade", label: "Necessidade de SoluÃƒÂ§ÃƒÂ£o" },
];

export function CallLogDialog({ open, onOpenChange, prospect, onSuccess }: CallLogDialogProps) {
  const [status, setStatus] = useState<string>("atendeu");
  const [durationMinutes, setDurationMinutes] = useState<string>("");
  const [outcome, setOutcome] = useState<string>("");
  const [callbackDate, setCallbackDate] = useState<string>("");
  const [callbackTime, setCallbackTime] = useState<string>("");
  const [notes, setNotes] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [pitchStages, setPitchStages] = useState<Record<string, boolean>>({});
  const [lostAttentionAt, setLostAttentionAt] = useState<string>("");
  const { toast } = useToast();

  const handleSubmit = async () => {
    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("UsuÃƒÂ¡rio nÃƒÂ£o autenticado");

      // Get user profile for name
      const { data: profile } = await supabase
        .from("profiles")
        .select("name, email")
        .eq("id", user.id)
        .single();

      // Parse duration to seconds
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

      // Build pitch progress data
      const pitchProgress = {
        stages: pitchStages,
        lost_attention_at: lostAttentionAt || null
      };

      // Combine notes with pitch progress
      const fullNotes = notes 
        ? `${notes}\n\n[Pitch Progress: ${JSON.stringify(pitchProgress)}]`
        : `[Pitch Progress: ${JSON.stringify(pitchProgress)}]`;

      const { error } = await supabase
        .from("outbound_call_logs")
        .insert({
          prospect_id: prospect.id,
          sdr_id: user.id,
          sdr_name: profile?.name || profile?.email || user.email,
          status,
          duration_seconds: durationSeconds,
          outcome: outcome || null,
          notes: fullNotes,
          callback_date: callbackDatetime
        });

      if (error) throw error;

      // Update prospect status if relevant
      if (status === "atendeu" || outcome === "agendou_reuniao") {
        await supabase
          .from("outbound_prospects")
          .update({ status: outcome === "agendou_reuniao" ? "reuniao_agendada" : "contatado" })
          .eq("id", prospect.id);
      }

      toast({
        title: "Sucesso!",
        description: "LigaÃƒÂ§ÃƒÂ£o registrada com sucesso."
      });

      // Reset and close
      resetForm();
      onSuccess();
    } catch (err: any) {
      console.error("Erro ao registrar ligaÃƒÂ§ÃƒÂ£o:", err);
      toast({
        title: "Erro",
        description: err.message || "NÃƒÂ£o foi possÃƒÂ­vel registrar a ligaÃƒÂ§ÃƒÂ£o.",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setStatus("atendeu");
    setDurationMinutes("");
    setOutcome("");
    setCallbackDate("");
    setCallbackTime("");
    setNotes("");
    setPitchStages({});
    setLostAttentionAt("");
  };

  const handlePitchStageChange = (stageId: string, checked: boolean) => {
    setPitchStages(prev => ({ ...prev, [stageId]: checked }));
  };

  const handleClose = () => {
    resetForm();
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-md max-h-[90vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Phone className="h-5 w-5" />
            Registrar LigaÃƒÂ§ÃƒÂ£o - {prospect.empresa}
          </DialogTitle>
        </DialogHeader>

        <ScrollArea className="max-h-[60vh] pr-4">
          <div className="space-y-4">
            {prospect.telefone && (
              <p className="text-sm text-muted-foreground">Ã°Å¸â€œÅ¾ {prospect.telefone}</p>
            )}

            <div className="space-y-2">
              <Label>Status da LigaÃƒÂ§ÃƒÂ£o</Label>
              <Select value={status} onValueChange={setStatus}>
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

            {status === "atendeu" && (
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

                {/* Pitch Progress Section */}
                <div className="space-y-3 p-3 bg-muted/50 rounded-lg border">
                  <Label className="text-sm font-semibold">Ã°Å¸â€œÅ  Progresso do Pitch (SPIN)</Label>
                  <p className="text-xs text-muted-foreground">
                    Marque as etapas que vocÃƒÂª conseguiu cobrir na ligaÃƒÂ§ÃƒÂ£o:
                  </p>
                  <div className="space-y-2">
                    {PITCH_STAGES.map((stage) => (
                      <div key={stage.id} className="flex items-center space-x-2">
                        <Checkbox
                          id={stage.id}
                          checked={pitchStages[stage.id] || false}
                          onCheckedChange={(checked) => 
                            handlePitchStageChange(stage.id, checked as boolean)
                          }
                        />
                        <Label 
                          htmlFor={stage.id} 
                          className="font-normal cursor-pointer text-sm"
                        >
                          {stage.label}
                        </Label>
                      </div>
                    ))}
                  </div>

                  <div className="pt-2 border-t">
                    <Label className="text-sm">Perdeu atenÃƒÂ§ÃƒÂ£o em qual etapa?</Label>
                    <Select value={lostAttentionAt} onValueChange={setLostAttentionAt}>
                      <SelectTrigger className="mt-1">
                        <SelectValue placeholder="Selecione (se aplicÃƒÂ¡vel)" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="nenhum">Ã¢Å“â€¦ Manteve atenÃƒÂ§ÃƒÂ£o atÃƒÂ© o fim</SelectItem>
                        {PITCH_STAGES.map((stage) => (
                          <SelectItem key={stage.id} value={stage.id}>
                            Ã¢ÂÅ’ {stage.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Resultado</Label>
                  <RadioGroup value={outcome} onValueChange={setOutcome}>
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="agendou_reuniao" id="agendou" />
                      <Label htmlFor="agendou" className="font-normal cursor-pointer">
                        Ã°Å¸â€œâ€¦ Agendou reuniÃƒÂ£o
                      </Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="enviou_material" id="material" />
                      <Label htmlFor="material" className="font-normal cursor-pointer">
                        Ã°Å¸â€œÂ± Enviou WhatsApp/Material
                      </Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="sem_interesse" id="sem_interesse" />
                      <Label htmlFor="sem_interesse" className="font-normal cursor-pointer">
                        Ã°Å¸Å¡Â« Sem interesse
                      </Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="callback" id="callback" />
                      <Label htmlFor="callback" className="font-normal cursor-pointer">
                        Ã°Å¸â€â€ž Callback (ligar novamente)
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
                        className="w-[120px]"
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
                rows={3}
              />
            </div>
          </div>
        </ScrollArea>

        <DialogFooter>
          <Button variant="outline" onClick={handleClose}>
            Cancelar
          </Button>
          <Button onClick={handleSubmit} disabled={loading}>
            {loading ? "Salvando..." : "Salvar LigaÃƒÂ§ÃƒÂ£o"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
