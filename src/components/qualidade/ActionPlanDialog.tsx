import { useState } from "react";
import { supabase } from "../../integrations/supabase/client";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "../ui/dialog";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { Textarea } from "../ui/textarea";
import { Card, CardContent } from "../ui/card";
import { Badge } from "../ui/badge";
import { toast } from "../../hooks/use-toast";
import { AlertCircle, Plus, Trash2 } from "lucide-react";

type ActionItem = {
  what: string;
  why: string;
  who: string;
  when: string;
  where: string;
  how: string;
  how_much: string;
};

const emptyAction: ActionItem = { what: "", why: "", who: "", when: "", where: "", how: "", how_much: "" };

type PendingEntry = {
  indicator_id: string;
  period_reference: string;
  actual_value: number;
  observation: string | null;
};

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  indicatorTitle: string;
  indicatorTarget: number;
  indicatorUnit: string;
  actualValue: number;
  pendingEntry: PendingEntry | null;
  indicatorId: string;
  area?: string | null;
  onSaved: () => void;
};

export function ActionPlanDialog({
  open, onOpenChange, indicatorTitle, indicatorTarget, indicatorUnit,
  actualValue, pendingEntry, indicatorId, area, onSaved,
}: Props) {
  const [observation, setObservation] = useState("");
  const [actions, setActions] = useState<ActionItem[]>([{ ...emptyAction }]);
  const [saving, setSaving] = useState(false);

  const addAction = () => setActions(prev => [...prev, { ...emptyAction }]);
  const removeAction = (i: number) => setActions(prev => prev.filter((_, idx) => idx !== i));
  const updateAction = (i: number, field: keyof ActionItem, value: string) => {
    setActions(prev => prev.map((a, idx) => idx === i ? { ...a, [field]: value } : a));
  };

  const handleSave = async () => {
    if (actions.some(a => !a.what.trim())) {
      toast({ title: "Preencha o campo 'O quÃƒÂª' de cada aÃƒÂ§ÃƒÂ£o", variant: "destructive" });
      return;
    }

    setSaving(true);
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) { setSaving(false); return; }

    const planSummary = actions.map((a, i) => `AÃƒÂ§ÃƒÂ£o ${i + 1}: ${a.what}${a.who ? ` (resp: ${a.who})` : ""}${a.when ? ` atÃƒÂ© ${a.when}` : ""}`).join("; ");
    const fullObs = `[Plano de AÃƒÂ§ÃƒÂ£o] ${observation ? observation + " | " : ""}${planSummary}`;

    // Create the pending entry with action plan in observation
    if (pendingEntry) {
      const { error: entryError } = await supabase.from("quality_entries").insert({
        ...pendingEntry,
        observation: fullObs,
        created_by: session.user.id,
      });

      if (entryError) {
        toast({ title: "Erro ao lanÃƒÂ§ar resultado", description: entryError.message, variant: "destructive" });
        setSaving(false);
        return;
      }
    }

    toast({ title: "Resultado lanÃƒÂ§ado e plano de aÃƒÂ§ÃƒÂ£o registrado com sucesso" });
    setObservation("");
    setActions([{ ...emptyAction }]);
    onOpenChange(false);
    onSaved();
    setSaving(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-amber-600 dark:text-amber-400">
            <AlertCircle className="h-5 w-5" />
            Resultado Abaixo da Meta Ã¢â‚¬â€ Plano de AÃƒÂ§ÃƒÂ£o
          </DialogTitle>
          <DialogDescription className="text-sm">
            O indicador <strong>{indicatorTitle}</strong> ficou com resultado{" "}
            <strong>{actualValue} {indicatorUnit}</strong> (meta: {indicatorTarget} {indicatorUnit}).
            O resultado estÃƒÂ¡ <strong>dentro da tolerÃƒÂ¢ncia</strong>, mas ÃƒÂ© necessÃƒÂ¡rio um plano de aÃƒÂ§ÃƒÂ£o para correÃƒÂ§ÃƒÂ£o.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5 mt-2">
          {/* ObservaÃƒÂ§ÃƒÂ£o */}
          <div>
            <Label className="text-sm font-semibold">ObservaÃƒÂ§ÃƒÂ£o</Label>
            <p className="text-xs text-muted-foreground mb-1.5">Descreva brevemente o contexto do desvio.</p>
            <Textarea
              value={observation}
              onChange={e => setObservation(e.target.value)}
              placeholder="Ex: Queda sazonal esperada, mas abaixo da meta..."
              rows={3}
              maxLength={500}
            />
          </div>

          {/* Plano de AÃƒÂ§ÃƒÂ£o 5W2H */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <div>
                <Label className="text-sm font-semibold">Plano de AÃƒÂ§ÃƒÂ£o (5W2H) *</Label>
                <p className="text-xs text-muted-foreground">Defina as aÃƒÂ§ÃƒÂµes para retornar o indicador ÃƒÂ  meta.</p>
              </div>
              <Button variant="outline" size="sm" onClick={addAction} className="h-7 text-xs">
                <Plus className="h-3 w-3 mr-1" /> AÃƒÂ§ÃƒÂ£o
              </Button>
            </div>

            {actions.map((action, i) => (
              <Card key={i} className="mb-3 border-border">
                <CardContent className="p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <Badge variant="secondary" className="text-xs">AÃƒÂ§ÃƒÂ£o {i + 1}</Badge>
                    {actions.length > 1 && (
                      <Button variant="ghost" size="sm" className="h-6 w-6 p-0" onClick={() => removeAction(i)}>
                        <Trash2 className="h-3 w-3 text-muted-foreground" />
                      </Button>
                    )}
                  </div>
                  <div>
                    <Label className="text-xs">O quÃƒÂª? (What) *</Label>
                    <Input value={action.what} onChange={e => updateAction(i, "what", e.target.value)} placeholder="Qual aÃƒÂ§ÃƒÂ£o serÃƒÂ¡ tomada?" className="h-8 text-sm" maxLength={200} />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <Label className="text-xs">Por quÃƒÂª? (Why)</Label>
                      <Input value={action.why} onChange={e => updateAction(i, "why", e.target.value)} placeholder="Motivo da aÃƒÂ§ÃƒÂ£o" className="h-8 text-sm" maxLength={200} />
                    </div>
                    <div>
                      <Label className="text-xs">Quem? (Who)</Label>
                      <Input value={action.who} onChange={e => updateAction(i, "who", e.target.value)} placeholder="ResponsÃƒÂ¡vel" className="h-8 text-sm" maxLength={100} />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <Label className="text-xs">Quando? (When)</Label>
                      <Input type="date" value={action.when} onChange={e => updateAction(i, "when", e.target.value)} className="h-8 text-sm" />
                    </div>
                    <div>
                      <Label className="text-xs">Onde? (Where)</Label>
                      <Input value={action.where} onChange={e => updateAction(i, "where", e.target.value)} placeholder="Local / setor" className="h-8 text-sm" maxLength={100} />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <Label className="text-xs">Como? (How)</Label>
                      <Input value={action.how} onChange={e => updateAction(i, "how", e.target.value)} placeholder="MÃƒÂ©todo / procedimento" className="h-8 text-sm" maxLength={200} />
                    </div>
                    <div>
                      <Label className="text-xs">Quanto custa? (How much)</Label>
                      <Input value={action.how_much} onChange={e => updateAction(i, "how_much", e.target.value)} placeholder="R$ 0,00 ou N/A" className="h-8 text-sm" maxLength={50} />
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          <Button onClick={handleSave} disabled={saving} className="w-full bg-amber-600 hover:bg-amber-700 text-white">
            {saving ? "Registrando..." : "Registrar Plano de AÃƒÂ§ÃƒÂ£o"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
