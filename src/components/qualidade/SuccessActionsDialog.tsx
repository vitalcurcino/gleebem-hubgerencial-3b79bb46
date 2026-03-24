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
import { Trophy, Plus, Trash2 } from "lucide-react";

type ActionItem = {
  what: string;
  who: string;
  impact: string;
};

const emptyAction: ActionItem = { what: "", who: "", impact: "" };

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

export function SuccessActionsDialog({
  open, onOpenChange, indicatorTitle, indicatorTarget, indicatorUnit,
  actualValue, pendingEntry, indicatorId, area, onSaved,
}: Props) {
  const [summary, setSummary] = useState("");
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

    const actionsSummary = actions.map((a, i) =>
      `AÃƒÂ§ÃƒÂ£o ${i + 1}: ${a.what}${a.who ? ` (resp: ${a.who})` : ""}${a.impact ? ` Ã¢â‚¬â€ impacto: ${a.impact}` : ""}`
    ).join("; ");
    const fullObs = `[Meta Atingida] ${summary ? summary + " | " : ""}${actionsSummary}`;

    // Create the pending entry with success actions in observation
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

    toast({ title: "Resultado lanÃƒÂ§ado e aÃƒÂ§ÃƒÂµes de sucesso registradas!" });
    setSummary("");
    setActions([{ ...emptyAction }]);
    onOpenChange(false);
    onSaved();
    setSaving(false);
  };

  const gap = actualValue - indicatorTarget;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-green-700 dark:text-green-400">
            <Trophy className="h-5 w-5" />
            Meta Atingida! Ã¢â‚¬â€ Registro de AÃƒÂ§ÃƒÂµes
          </DialogTitle>
          <DialogDescription className="text-sm">
            O indicador <strong>{indicatorTitle}</strong> atingiu{" "}
            <strong>{actualValue} {indicatorUnit}</strong> (meta: {indicatorTarget} {indicatorUnit}
            {gap !== 0 && <>, superaÃƒÂ§ÃƒÂ£o: <strong>+{Math.abs(gap).toFixed(1)}</strong></>}).
            Registre as aÃƒÂ§ÃƒÂµes que contribuÃƒÂ­ram para esse resultado.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5 mt-2">
          {/* Resumo */}
          <div>
            <Label className="text-sm font-semibold">Resumo do Resultado</Label>
            <p className="text-xs text-muted-foreground mb-1.5">Descreva brevemente o que contribuiu para atingir a meta.</p>
            <Textarea
              value={summary}
              onChange={e => setSummary(e.target.value)}
              placeholder="Ex: Campanha de engajamento interno + treinamento da equipe resultou em melhoria significativa..."
              rows={3}
              maxLength={500}
            />
          </div>

          {/* AÃƒÂ§ÃƒÂµes Realizadas */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <div>
                <Label className="text-sm font-semibold">AÃƒÂ§ÃƒÂµes Realizadas *</Label>
                <p className="text-xs text-muted-foreground">Liste as aÃƒÂ§ÃƒÂµes que contribuÃƒÂ­ram para atingir a meta.</p>
              </div>
              <Button variant="outline" size="sm" onClick={addAction} className="h-7 text-xs">
                <Plus className="h-3 w-3 mr-1" /> AÃƒÂ§ÃƒÂ£o
              </Button>
            </div>

            {actions.map((action, i) => (
              <Card key={i} className="mb-3 border-border">
                <CardContent className="p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <Badge className="text-xs bg-green-100 text-green-800 border-green-200">AÃƒÂ§ÃƒÂ£o {i + 1}</Badge>
                    {actions.length > 1 && (
                      <Button variant="ghost" size="sm" className="h-6 w-6 p-0" onClick={() => removeAction(i)}>
                        <Trash2 className="h-3 w-3 text-muted-foreground" />
                      </Button>
                    )}
                  </div>
                  <div>
                    <Label className="text-xs">O que foi feito? *</Label>
                    <Input value={action.what} onChange={e => updateAction(i, "what", e.target.value)} placeholder="Descreva a aÃƒÂ§ÃƒÂ£o realizada" className="h-8 text-sm" maxLength={200} />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <Label className="text-xs">ResponsÃƒÂ¡vel</Label>
                      <Input value={action.who} onChange={e => updateAction(i, "who", e.target.value)} placeholder="Quem executou?" className="h-8 text-sm" maxLength={100} />
                    </div>
                    <div>
                      <Label className="text-xs">Impacto percebido</Label>
                      <Input value={action.impact} onChange={e => updateAction(i, "impact", e.target.value)} placeholder="Qual foi o impacto?" className="h-8 text-sm" maxLength={200} />
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          <Button onClick={handleSave} disabled={saving} className="w-full bg-green-600 hover:bg-green-700 text-white">
            {saving ? "Registrando..." : "Registrar AÃƒÂ§ÃƒÂµes e LanÃƒÂ§ar Resultado"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
