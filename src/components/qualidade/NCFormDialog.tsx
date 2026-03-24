import { useState, useRef } from "react";
import { supabase } from "../../integrations/supabase/client";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "../ui/dialog";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { Textarea } from "../ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select";
import { Card, CardContent } from "../ui/card";
import { Badge } from "../ui/badge";
import { toast } from "../../hooks/use-toast";
import { AlertTriangle, Upload, X, Plus, Trash2 } from "lucide-react";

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

export function NCFormDialog({
  open, onOpenChange, indicatorTitle, indicatorTarget, indicatorUnit,
  actualValue, pendingEntry, indicatorId, area, onSaved,
}: Props) {
  const [rootCause, setRootCause] = useState("");
  const [actions, setActions] = useState<ActionItem[]>([{ ...emptyAction }]);
  const [files, setFiles] = useState<File[]>([]);
  const [saving, setSaving] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const addAction = () => setActions(prev => [...prev, { ...emptyAction }]);
  const removeAction = (i: number) => setActions(prev => prev.filter((_, idx) => idx !== i));
  const updateAction = (i: number, field: keyof ActionItem, value: string) => {
    setActions(prev => prev.map((a, idx) => idx === i ? { ...a, [field]: value } : a));
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setFiles(prev => [...prev, ...Array.from(e.target.files!)]);
    }
  };

  const removeFile = (i: number) => setFiles(prev => prev.filter((_, idx) => idx !== i));

  const handleSave = async () => {
    if (!rootCause.trim()) {
      toast({ title: "Preencha a causa raiz", variant: "destructive" });
      return;
    }
    if (actions.some(a => !a.what.trim())) {
      toast({ title: "Preencha o campo 'O quÃƒÂª' de cada aÃƒÂ§ÃƒÂ£o", variant: "destructive" });
      return;
    }

    setSaving(true);
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) { setSaving(false); return; }

    // Upload evidence files
    const evidencePaths: string[] = [];
    for (const file of files) {
      const path = `${session.user.id}/${Date.now()}-${file.name}`;
      const { error } = await supabase.storage.from("nc-evidence").upload(path, file);
      if (!error) evidencePaths.push(path);
    }

    // First, create the pending entry
    let entryId: string | null = null;
    if (pendingEntry) {
      const { data: insertedEntry, error: entryError } = await supabase.from("quality_entries").insert({
        ...pendingEntry,
        created_by: session.user.id,
      }).select("id").single();

      if (entryError) {
        toast({ title: "Erro ao lanÃƒÂ§ar resultado", description: entryError.message, variant: "destructive" });
        setSaving(false);
        return;
      }
      entryId = insertedEntry?.id || null;
    }

    const gap = indicatorTarget - actualValue;
    const title = `${indicatorTitle} Ã¢â‚¬â€œ resultado ${actualValue}${indicatorUnit} (meta: ${indicatorTarget}${indicatorUnit}, desvio: ${gap > 0 ? "-" : "+"}${Math.abs(gap).toFixed(1)})`;

    const { error } = await supabase.from("quality_nonconformities" as any).insert({
      entry_id: entryId,
      indicator_id: indicatorId,
      title,
      description: `Resultado abaixo da meta no indicador "${indicatorTitle}".`,
      area: area || null,
      severity: "media",
      status: "aberta",
      root_cause: rootCause.trim(),
      action_plan: actions,
      evidence_paths: evidencePaths,
      detected_at: new Date().toISOString().split("T")[0],
      created_by: session.user.id,
    } as any);

    if (error) {
      toast({ title: "Erro ao registrar NC", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Resultado lanÃƒÂ§ado e NC registrada com sucesso" });
      setRootCause("");
      setActions([{ ...emptyAction }]);
      setFiles([]);
      onOpenChange(false);
      onSaved();
    }
    setSaving(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-destructive">
            <AlertTriangle className="h-5 w-5" />
            Resultado Abaixo da Meta Ã¢â‚¬â€ Registro de NC
          </DialogTitle>
          <DialogDescription className="text-sm">
            O indicador <strong>{indicatorTitle}</strong> ficou com resultado{" "}
            <strong>{actualValue} {indicatorUnit}</strong> (meta: {indicatorTarget} {indicatorUnit}).
            Preencha a anÃƒÂ¡lise abaixo para registro da NÃƒÂ£o Conformidade.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5 mt-2">
          {/* Causa Raiz */}
          <div>
            <Label className="text-sm font-semibold">1. AnÃƒÂ¡lise de Causa Raiz *</Label>
            <p className="text-xs text-muted-foreground mb-1.5">Descreva a causa principal que levou ao desvio do indicador.</p>
            <Textarea
              value={rootCause}
              onChange={e => setRootCause(e.target.value)}
              placeholder="Ex: Atraso na entrega dos insumos pelo fornecedor, causando parada na produÃƒÂ§ÃƒÂ£o por 3 dias..."
              rows={4}
              maxLength={1000}
            />
          </div>

          {/* Plano de AÃƒÂ§ÃƒÂ£o 5W2H */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <div>
                <Label className="text-sm font-semibold">2. Plano de AÃƒÂ§ÃƒÂ£o (5W2H) *</Label>
                <p className="text-xs text-muted-foreground">Defina as aÃƒÂ§ÃƒÂµes corretivas para resolver a nÃƒÂ£o conformidade.</p>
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

          {/* EvidÃƒÂªncias */}
          <div>
            <Label className="text-sm font-semibold">3. EvidÃƒÂªncias / Anexos</Label>
            <p className="text-xs text-muted-foreground mb-1.5">Anexe documentos, fotos ou relatÃƒÂ³rios que comprovem a situaÃƒÂ§ÃƒÂ£o.</p>
            <input ref={fileRef} type="file" multiple className="hidden" onChange={handleFileChange} accept=".pdf,.jpg,.jpeg,.png,.xlsx,.docx,.csv" />
            <Button variant="outline" size="sm" className="h-8 text-xs mb-2" onClick={() => fileRef.current?.click()}>
              <Upload className="h-3.5 w-3.5 mr-1" /> Selecionar Arquivos
            </Button>
            {files.length > 0 && (
              <div className="space-y-1">
                {files.map((f, i) => (
                  <div key={i} className="flex items-center gap-2 text-xs bg-muted/50 rounded px-2 py-1">
                    <span className="truncate flex-1">{f.name}</span>
                    <span className="text-muted-foreground shrink-0">{(f.size / 1024).toFixed(0)} KB</span>
                    <button onClick={() => removeFile(i)} className="text-muted-foreground hover:text-destructive">
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <Button onClick={handleSave} disabled={saving} className="w-full" variant="destructive">
            {saving ? "Registrando..." : "Registrar NÃƒÂ£o Conformidade"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}