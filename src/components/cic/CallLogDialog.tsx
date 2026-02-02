import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { useToast } from "@/hooks/use-toast";
import { Phone } from "lucide-react";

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

export function CallLogDialog({ open, onOpenChange, prospect, onSuccess }: CallLogDialogProps) {
  const [status, setStatus] = useState<string>("atendeu");
  const [durationMinutes, setDurationMinutes] = useState<string>("");
  const [outcome, setOutcome] = useState<string>("");
  const [callbackDate, setCallbackDate] = useState<string>("");
  const [callbackTime, setCallbackTime] = useState<string>("");
  const [notes, setNotes] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const handleSubmit = async () => {
    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Usuário não autenticado");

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

      const { error } = await supabase
        .from("outbound_call_logs")
        .insert({
          prospect_id: prospect.id,
          sdr_id: user.id,
          sdr_name: profile?.name || profile?.email || user.email,
          status,
          duration_seconds: durationSeconds,
          outcome: outcome || null,
          notes: notes || null,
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
        description: "Ligação registrada com sucesso."
      });

      // Reset and close
      resetForm();
      onSuccess();
    } catch (err: any) {
      console.error("Erro ao registrar ligação:", err);
      toast({
        title: "Erro",
        description: err.message || "Não foi possível registrar a ligação.",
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
  };

  const handleClose = () => {
    resetForm();
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Phone className="h-5 w-5" />
            Registrar Ligação - {prospect.empresa}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {prospect.telefone && (
            <p className="text-sm text-muted-foreground">📞 {prospect.telefone}</p>
          )}

          <div className="space-y-2">
            <Label>Status da Ligação</Label>
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="atendeu">✅ Atendeu</SelectItem>
                <SelectItem value="nao_atendeu">❌ Não Atendeu</SelectItem>
                <SelectItem value="ocupado">🔴 Ocupado</SelectItem>
                <SelectItem value="caixa_postal">📭 Caixa Postal</SelectItem>
                <SelectItem value="numero_invalido">⚠️ Número Inválido</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {status === "atendeu" && (
            <>
              <div className="space-y-2">
                <Label>Duração (minutos)</Label>
                <Input
                  type="number"
                  placeholder="Ex: 5"
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(e.target.value)}
                  step="0.5"
                  min="0"
                />
              </div>

              <div className="space-y-2">
                <Label>Resultado</Label>
                <RadioGroup value={outcome} onValueChange={setOutcome}>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="agendou_reuniao" id="agendou" />
                    <Label htmlFor="agendou" className="font-normal cursor-pointer">
                      📅 Agendou reunião
                    </Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="enviou_material" id="material" />
                    <Label htmlFor="material" className="font-normal cursor-pointer">
                      📱 Enviou WhatsApp/Material
                    </Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="sem_interesse" id="sem_interesse" />
                    <Label htmlFor="sem_interesse" className="font-normal cursor-pointer">
                      🚫 Sem interesse
                    </Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="callback" id="callback" />
                    <Label htmlFor="callback" className="font-normal cursor-pointer">
                      🔄 Callback (ligar novamente)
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
            <Label>Observações</Label>
            <Textarea
              placeholder="Notas sobre a ligação..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={handleClose}>
            Cancelar
          </Button>
          <Button onClick={handleSubmit} disabled={loading}>
            {loading ? "Salvando..." : "Salvar Ligação"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
