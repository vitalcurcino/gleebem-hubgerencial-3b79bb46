import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { AlertTriangle } from "lucide-react";

const CHURN_REASONS = [
  "Preço",
  "Insatisfação com serviço",
  "Mudança de fornecedor",
  "Empresa fechou",
  "Redução de quadro",
  "Não renovou contrato",
  "Outro",
];

interface ChurnDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  companyId: string;
  companyName: string;
  vidasAtivas: number | null;
  onSuccess: () => void;
}

export function ChurnDialog({ open, onOpenChange, companyId, companyName, vidasAtivas, onSuccess }: ChurnDialogProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [churnDate, setChurnDate] = useState(new Date().toISOString().split("T")[0]);
  const [reason, setReason] = useState("");
  const [details, setDetails] = useState("");
  const [recoveryAttempted, setRecoveryAttempted] = useState(false);
  const [recoveryNotes, setRecoveryNotes] = useState("");

  const mutation = useMutation({
    mutationFn: async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error("Não autenticado");

      const { error } = await supabase.from("company_churns").insert({
        customer_id: companyId,
        company_name: companyName,
        churn_date: churnDate,
        reason,
        details: details || null,
        vidas_at_churn: vidasAtivas,
        recovery_attempted: recoveryAttempted,
        recovery_notes: recoveryNotes || null,
        registered_by: session.user.id,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast({ title: "Churn registrado", description: `${companyName} foi marcada como churn.` });
      queryClient.invalidateQueries({ queryKey: ["cisc-companies"] });
      queryClient.invalidateQueries({ queryKey: ["company-churns"] });
      queryClient.invalidateQueries({ queryKey: ["company-churns-ids"] });
      onSuccess();
      onOpenChange(false);
      resetForm();
    },
    onError: (err: any) => {
      toast({ title: "Erro ao registrar churn", description: err.message, variant: "destructive" });
    },
  });

  const resetForm = () => {
    setChurnDate(new Date().toISOString().split("T")[0]);
    setReason("");
    setDetails("");
    setRecoveryAttempted(false);
    setRecoveryNotes("");
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-destructive" />
            Registrar Churn
          </DialogTitle>
          <DialogDescription>
            Registrar cancelamento de <span className="font-semibold">{companyName}</span>
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Data do Churn</Label>
            <Input type="date" value={churnDate} onChange={(e) => setChurnDate(e.target.value)} />
          </div>

          <div className="space-y-2">
            <Label>Motivo Principal *</Label>
            <Select value={reason} onValueChange={setReason}>
              <SelectTrigger>
                <SelectValue placeholder="Selecione o motivo" />
              </SelectTrigger>
              <SelectContent>
                {CHURN_REASONS.map((r) => (
                  <SelectItem key={r} value={r}>{r}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Detalhamento</Label>
            <Textarea
              placeholder="Descreva os detalhes do cancelamento..."
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              rows={3}
            />
          </div>

          {vidasAtivas != null && vidasAtivas > 0 && (
            <div className="rounded-md bg-muted px-3 py-2 text-sm text-muted-foreground">
              Vidas no momento: <span className="font-medium text-foreground">{vidasAtivas}</span>
            </div>
          )}

          <div className="flex items-center justify-between rounded-md border px-3 py-2">
            <Label htmlFor="recovery" className="cursor-pointer text-sm">Tentativa de recuperação?</Label>
            <Switch id="recovery" checked={recoveryAttempted} onCheckedChange={setRecoveryAttempted} />
          </div>

          {recoveryAttempted && (
            <div className="space-y-2">
              <Label>Notas da tentativa de recuperação</Label>
              <Textarea
                placeholder="O que foi feito para tentar reter o cliente?"
                value={recoveryNotes}
                onChange={(e) => setRecoveryNotes(e.target.value)}
                rows={2}
              />
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button
            variant="destructive"
            onClick={() => mutation.mutate()}
            disabled={!reason || !churnDate || mutation.isPending}
          >
            {mutation.isPending ? "Salvando..." : "Confirmar Churn"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
