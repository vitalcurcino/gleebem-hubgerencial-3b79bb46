import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/hooks/use-toast";
import type { QualityIndicatorMock } from "@/data/qualidadeMockData";

type IndicatorFormData = {
  title: string;
  description: string;
  unit: string;
  frequency: string;
  direction: string;
  target_value: string;
  owner_id: string;
  tolerance: string;
  area: string;
  formula: string;
};

type DbIndicator = {
  id: string;
  title: string;
  description: string | null;
  unit: string;
  frequency: string;
  direction: string;
  target_value: number;
  owner_email: string | null;
  owner_id: string | null;
  is_active: boolean;
  tolerance_lower: number | null;
  tolerance_upper: number | null;
  area: string | null;
  formula: string | null;
};

type Profile = {
  id: string;
  email: string | null;
  name: string | null;
};

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  indicator: QualityIndicatorMock | DbIndicator | null;
  isDbIndicator: boolean;
  onSaved: () => void;
};

function isDbInd(ind: QualityIndicatorMock | DbIndicator, isDb: boolean): ind is DbIndicator {
  return isDb;
}

export function EditIndicatorDialog({ open, onOpenChange, indicator, isDbIndicator, onSaved }: Props) {
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [form, setForm] = useState<IndicatorFormData>({
    title: "", description: "", unit: "%", frequency: "mensal",
    direction: "higher_is_better", target_value: "", owner_id: "",
    tolerance: "", area: "", formula: "",
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    supabase.from("profiles").select("id, email, name").then(({ data }) => {
      if (data) setProfiles(data as Profile[]);
    });
  }, []);

  useEffect(() => {
    if (!indicator) return;
    if (isDbIndicator && isDbInd(indicator, isDbIndicator)) {
      setForm({
        title: indicator.title,
        description: indicator.description || "",
        unit: indicator.unit,
        frequency: indicator.frequency,
        direction: indicator.direction,
        target_value: String(indicator.target_value),
        owner_id: indicator.owner_id || "",
        tolerance: indicator.tolerance_lower != null ? String(indicator.tolerance_lower) : "",
        area: indicator.area || "",
        formula: indicator.formula || "",
      });
    } else {
      const mock = indicator as QualityIndicatorMock;
      const freqMap: Record<string, string> = { "Mensal": "mensal", "Semanal": "semanal", "Diário": "diario", "Trimestral": "trimestral" };
      setForm({
        title: mock.title,
        description: mock.description,
        unit: mock.unit,
        frequency: freqMap[mock.frequency] || "mensal",
        direction: mock.direction,
        target_value: String(mock.target),
        owner_id: "",
        tolerance: "",
        area: mock.category,
        formula: "",
      });
    }
  }, [indicator, isDbIndicator]);

  const handleSave = async () => {
    if (!form.title.trim()) {
      toast({ title: "Título obrigatório", variant: "destructive" });
      return;
    }
    setSaving(true);

    const ownerId = form.owner_id && form.owner_id !== "__none__" ? form.owner_id : null;
    const selectedProfile = profiles.find(p => p.id === ownerId);
    const payload = {
      title: form.title.trim(),
      description: form.description.trim() || null,
      unit: form.unit,
      frequency: form.frequency,
      direction: form.direction,
      target_value: parseFloat(form.target_value) || 0,
      owner_id: ownerId,
      owner_email: selectedProfile?.email || null,
      tolerance_lower: form.tolerance ? parseFloat(form.tolerance) : null,
      tolerance_upper: null,
      area: form.area.trim() || null,
      formula: form.formula.trim() || null,
    };

    if (isDbIndicator && indicator) {
      const { error } = await supabase
        .from("quality_indicators")
        .update(payload as any)
        .eq("id", indicator.id);

      if (error) {
        toast({ title: "Erro ao atualizar", description: error.message, variant: "destructive" });
      } else {
        toast({ title: "Indicador atualizado com sucesso" });
        onOpenChange(false);
        onSaved();
      }
    } else {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) { setSaving(false); return; }

      // Check if a DB record with same title already exists to avoid duplicates
      const { data: existing } = await supabase
        .from("quality_indicators")
        .select("id")
        .eq("title", payload.title)
        .eq("is_active", true)
        .limit(1);

      if (existing && existing.length > 0) {
        const { error } = await supabase
          .from("quality_indicators")
          .update(payload as any)
          .eq("id", existing[0].id);

        if (error) {
          toast({ title: "Erro ao atualizar", description: error.message, variant: "destructive" });
        } else {
          toast({ title: "Indicador atualizado com sucesso" });
          onOpenChange(false);
          onSaved();
        }
        setSaving(false);
        return;
      }

      const { error } = await supabase.from("quality_indicators").insert({
        ...payload,
        created_by: session.user.id,
      } as any);

      if (error) {
        toast({ title: "Erro ao salvar", description: error.message, variant: "destructive" });
      } else {
        toast({ title: "Indicador salvo no banco de dados" });
        onOpenChange(false);
        onSaved();
      }
    }
    setSaving(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isDbIndicator ? "Editar Indicador" : "Editar Indicador (criará cópia no banco)"}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <Label>Nome do Indicador *</Label>
            <Input value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} maxLength={120} />
          </div>
          <div>
            <Label>Descrição</Label>
            <Textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} maxLength={500} rows={3} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Unidade de Medida</Label>
              <Select value={form.unit} onValueChange={v => setForm(f => ({ ...f, unit: v }))}>
                <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="%">% (Percentual)</SelectItem>
                  <SelectItem value="un">un (Unidades)</SelectItem>
                  <SelectItem value="R$">R$ (Reais)</SelectItem>
                  <SelectItem value="min">min (Minutos)</SelectItem>
                  <SelectItem value="h">h (Horas)</SelectItem>
                  <SelectItem value="dias">dias</SelectItem>
                  <SelectItem value="pts">pts (Pontos)</SelectItem>
                  <SelectItem value="nota">nota (0-10)</SelectItem>
                  <SelectItem value="NPS">NPS (-100 a 100)</SelectItem>
                  <SelectItem value="CSAT">CSAT</SelectItem>
                  <SelectItem value="kg">kg (Quilogramas)</SelectItem>
                  <SelectItem value="L">L (Litros)</SelectItem>
                  <SelectItem value="ppm">ppm (Partes por milhão)</SelectItem>
                  <SelectItem value="un/h">un/h (Unidades/hora)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Meta *</Label>
              <Input type="number" step="any" value={form.target_value} onChange={e => setForm(f => ({ ...f, target_value: e.target.value }))} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Tolerância (%)</Label>
              <Input type="number" step="any" value={form.tolerance} onChange={e => setForm(f => ({ ...f, tolerance: e.target.value }))} placeholder="Ex: 5" />
              <p className="text-[10px] text-muted-foreground mt-0.5">Desvio aceitável em relação à meta</p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Frequência</Label>
              <Select value={form.frequency} onValueChange={v => setForm(f => ({ ...f, frequency: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="diario">Diário</SelectItem>
                  <SelectItem value="semanal">Semanal</SelectItem>
                  <SelectItem value="mensal">Mensal</SelectItem>
                  <SelectItem value="trimestral">Trimestral</SelectItem>
                  <SelectItem value="anual">Anual</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Direção</Label>
              <Select value={form.direction} onValueChange={v => setForm(f => ({ ...f, direction: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="higher_is_better">Maior é melhor</SelectItem>
                  <SelectItem value="lower_is_better">Menor é melhor</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Área / Setor</Label>
              <Input value={form.area} onChange={e => setForm(f => ({ ...f, area: e.target.value }))} maxLength={60} />
            </div>
            <div>
              <Label>Responsável</Label>
              <Select value={form.owner_id} onValueChange={v => setForm(f => ({ ...f, owner_id: v }))}>
                <SelectTrigger><SelectValue placeholder="Selecione um colaborador" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">Nenhum</SelectItem>
                  {profiles.map(p => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.name || p.email || "Sem nome"}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div>
            <Label>Fórmula de Cálculo</Label>
            <Textarea value={form.formula} onChange={e => setForm(f => ({ ...f, formula: e.target.value }))} maxLength={300} rows={2} />
          </div>
          <Button onClick={handleSave} disabled={saving} className="w-full">
            {saving ? "Salvando..." : "Salvar Alterações"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
