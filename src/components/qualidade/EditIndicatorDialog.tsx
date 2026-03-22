import { useEffect, useState } from "react";
import { format } from "date-fns";
import { CalendarIcon } from "lucide-react";

import type { QualityIndicatorMock } from "@/data/qualidadeMockData";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { MonthlyTargetsEditor } from "./MonthlyTargetsEditor";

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
  category: string;
  formula: string;
  started_at: string;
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
  category: string | null;
  formula: string | null;
  started_at: string | null;
  created_at?: string | null;
};

type Profile = {
  id: string;
  email: string | null;
  name: string | null;
};

type QualityArea = {
  id: string;
  name: string;
};

type QualityCategory = {
  id: string;
  area_id: string;
  name: string;
};

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  indicator: QualityIndicatorMock | DbIndicator | null;
  isDbIndicator: boolean;
  onSaved: () => void;
};

// generateTargetPeriods removed — replaced by MonthlyTargetsEditor

function isDbInd(indicator: QualityIndicatorMock | DbIndicator, isDb: boolean): indicator is DbIndicator {
  return isDb;
}

function parseStartedAtMonth(startedAt?: string | null) {
  if (!startedAt) return "";
  return startedAt.slice(0, 7);
}

function toStartedAtDate(monthValue?: string) {
  return monthValue ? `${monthValue}-01` : null;
}

export function EditIndicatorDialog({ open, onOpenChange, indicator, isDbIndicator, onSaved }: Props) {
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [areas, setAreas] = useState<QualityArea[]>([]);
  const [categoriesByArea, setCategoriesByArea] = useState<QualityCategory[]>([]);
  const [form, setForm] = useState<IndicatorFormData>({
    title: "",
    description: "",
    unit: "%",
    frequency: "mensal",
    direction: "higher_is_better",
    target_value: "",
    owner_id: "",
    tolerance: "",
    area: "",
    category: "",
    formula: "",
    started_at: "",
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    supabase.from("profiles").select("id, email, name").then(({ data }) => {
      if (data) setProfiles(data as Profile[]);
    });
    supabase.from("quality_areas").select("id, name").order("name").then(({ data }) => {
      if (data) setAreas(data as unknown as QualityArea[]);
    });
    supabase.from("quality_area_categories" as any).select("id, area_id, name").order("name").then(({ data }) => {
      if (data) setCategoriesByArea(data as unknown as QualityCategory[]);
    });
  }, []);

  const selectedAreaDefinition = areas.find((area) => area.name === form.area) ?? null;
  const availableCategories = selectedAreaDefinition
    ? categoriesByArea.filter((category) => category.area_id === selectedAreaDefinition.id)
    : [];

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
        category: indicator.category || "",
        formula: indicator.formula || "",
        started_at: parseStartedAtMonth(indicator.started_at),
      });
      return;
    }

    const mock = indicator as QualityIndicatorMock;
    const freqMap: Record<string, string> = { Mensal: "mensal", Semanal: "semanal", Diario: "diario", Trimestral: "trimestral" };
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
      category: "",
      formula: "",
      started_at: "",
    });
  }, [indicator, isDbIndicator]);

  const handleSave = async () => {
    if (!form.title.trim()) {
      toast({ title: "Titulo obrigatorio", variant: "destructive" });
      return;
    }

    setSaving(true);
    const ownerId = form.owner_id && form.owner_id !== "__none__" ? form.owner_id : null;
    const selectedProfile = profiles.find((profile) => profile.id === ownerId);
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
      category: form.category.trim() || null,
      formula: form.formula.trim() || null,
      started_at: toStartedAtDate(form.started_at),
    };

    let targetIndicatorId: string | null = null;

    if (isDbIndicator && indicator) {
      targetIndicatorId = indicator.id;
      const { error } = await supabase.from("quality_indicators").update(payload as any).eq("id", indicator.id);
      if (error) {
        toast({ title: "Erro ao atualizar", description: error.message, variant: "destructive" });
        setSaving(false);
        return;
      }
    } else {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        setSaving(false);
        return;
      }

      const { data: existing } = await supabase.from("quality_indicators").select("id").eq("title", payload.title).eq("is_active", true).limit(1);

      if (existing && existing.length > 0) {
        targetIndicatorId = existing[0].id;
        const { error } = await supabase.from("quality_indicators").update(payload as any).eq("id", existing[0].id);
        if (error) {
          toast({ title: "Erro ao atualizar", description: error.message, variant: "destructive" });
          setSaving(false);
          return;
        }
      } else {
        const { data: createdIndicator, error } = await supabase
          .from("quality_indicators")
          .insert({
            ...payload,
            created_by: session.user.id,
          } as any)
          .select("id")
          .single();

        if (error || !createdIndicator) {
          toast({ title: "Erro ao salvar", description: error?.message, variant: "destructive" });
          setSaving(false);
          return;
        }

        targetIndicatorId = createdIndicator.id;
      }
    }

    // Monthly targets are now managed via MonthlyTargetsEditor

    toast({ title: "Indicador atualizado com sucesso" });
    onOpenChange(false);
    onSaved();
    setSaving(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isDbIndicator ? "Editar Indicador" : "Editar Indicador (criara copia no banco)"}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <Label>Nome do Indicador *</Label>
            <Input value={form.title} onChange={(event) => setForm((state) => ({ ...state, title: event.target.value }))} maxLength={120} />
          </div>
          <div>
            <Label>Descricao</Label>
            <Textarea value={form.description} onChange={(event) => setForm((state) => ({ ...state, description: event.target.value }))} maxLength={500} rows={3} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Unidade de Medida</Label>
              <Select value={form.unit} onValueChange={(value) => setForm((state) => ({ ...state, unit: value }))}>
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
                  <SelectItem value="ppm">ppm (Partes por milhao)</SelectItem>
                  <SelectItem value="un/h">un/h (Unidades/hora)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Meta Padrao *</Label>
              <Input type="number" step="any" value={form.target_value} onChange={(event) => setForm((state) => ({ ...state, target_value: event.target.value }))} />
              <p className="mt-0.5 text-[10px] text-muted-foreground">Usada quando nao houver meta mensal</p>
            </div>
          </div>

          {isDbIndicator && indicator && (
            <MonthlyTargetsEditor
              indicatorId={indicator.id}
              indicatorTitle={form.title}
              defaultTarget={parseFloat(form.target_value) || 0}
              unit={form.unit}
              startedAt={"started_at" in indicator ? (indicator as DbIndicator).started_at : null}
              createdAt={"created_at" in indicator ? indicator.created_at ?? null : null}
            />
          )}

          <div>
            <Label>Tolerancia (%)</Label>
            <Input type="number" step="any" value={form.tolerance} onChange={(event) => setForm((state) => ({ ...state, tolerance: event.target.value }))} placeholder="Ex: 5" />
            <p className="mt-0.5 text-[10px] text-muted-foreground">Desvio aceitavel em relacao a meta</p>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Frequencia</Label>
              <Select value={form.frequency} onValueChange={(value) => setForm((state) => ({ ...state, frequency: value }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="diario">Diario</SelectItem>
                  <SelectItem value="semanal">Semanal</SelectItem>
                  <SelectItem value="mensal">Mensal</SelectItem>
                  <SelectItem value="trimestral">Trimestral</SelectItem>
                  <SelectItem value="anual">Anual</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Direcao</Label>
              <Select value={form.direction} onValueChange={(value) => setForm((state) => ({ ...state, direction: value }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="higher_is_better">Maior e melhor</SelectItem>
                  <SelectItem value="lower_is_better">Menor e melhor</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <div>
              <Label>Area / Setor</Label>
              <Select
                value={form.area || "__none__"}
                onValueChange={(value) => setForm((state) => ({ ...state, area: value === "__none__" ? "" : value, category: "" }))}
              >
                <SelectTrigger><SelectValue placeholder="Selecione a area" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">Nenhuma</SelectItem>
                  {areas.map((area) => (
                    <SelectItem key={area.id} value={area.name}>
                      {area.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Categoria</Label>
              <Select
                value={form.category || "__none__"}
                onValueChange={(value) => setForm((state) => ({ ...state, category: value === "__none__" ? "" : value }))}
                disabled={!selectedAreaDefinition}
              >
                <SelectTrigger><SelectValue placeholder={selectedAreaDefinition ? "Selecione a categoria" : "Selecione a area antes"} /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">Nenhuma</SelectItem>
                  {availableCategories.map((category) => (
                    <SelectItem key={category.id} value={category.name}>
                      {category.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Responsavel</Label>
              <Select value={form.owner_id} onValueChange={(value) => setForm((state) => ({ ...state, owner_id: value }))}>
                <SelectTrigger><SelectValue placeholder="Selecione um colaborador" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">Nenhum</SelectItem>
                  {profiles.map((profile) => (
                    <SelectItem key={profile.id} value={profile.id}>
                      {profile.name || profile.email || "Sem nome"}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div>
            <Label>Formula de Calculo</Label>
            <Textarea value={form.formula} onChange={(event) => setForm((state) => ({ ...state, formula: event.target.value }))} maxLength={300} rows={2} />
          </div>

          <div>
            <Label>Inicio do Indicador</Label>
            <div className="relative">
              <CalendarIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="month"
                value={form.started_at}
                max={format(new Date(), "yyyy-MM")}
                className="h-11 rounded-xl border-border/70 bg-muted/30 pl-10 text-sm shadow-sm transition-colors focus-visible:bg-background"
                onChange={(event) => setForm((state) => ({ ...state, started_at: event.target.value }))}
              />
            </div>
            <p className="mt-0.5 text-[10px] text-muted-foreground">Permite lancamentos retroativos a partir desta data</p>
          </div>
          <Button onClick={handleSave} disabled={saving} className="w-full">
            {saving ? "Salvando..." : "Salvar Alteracoes"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
