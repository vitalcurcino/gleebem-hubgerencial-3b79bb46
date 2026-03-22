import { useEffect, useMemo, useState } from "react";
import { format } from "date-fns";
import { CalendarIcon, Minus, Pencil, Plus, Search, Trash2, TrendingDown, TrendingUp } from "lucide-react";

import { qualityIndicators, getTrafficLight, getTrend, trafficLightColors, type TrafficLight, type QualityIndicatorMock } from "@/data/qualidadeMockData";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { EditIndicatorDialog } from "./EditIndicatorDialog";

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

// generateTargetPeriods removed — monthly targets managed via MonthlyTargetsEditor

const trafficLabels: Record<TrafficLight, string> = { green: "Na meta", yellow: "Atencao", red: "Fora da meta" };
const categories = [...new Set(qualityIndicators.map((indicator) => indicator.category))];

function parseStartedAtMonth(startedAt?: string | null) {
  if (!startedAt) return "";
  return startedAt.slice(0, 7);
}

function toStartedAtDate(monthValue?: string) {
  return monthValue ? `${monthValue}-01` : null;
}

export function QualidadeIndicadores() {
  const [dbIndicators, setDbIndicators] = useState<DbIndicator[]>([]);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [areas, setAreas] = useState<QualityArea[]>([]);
  const [categoriesByArea, setCategoriesByArea] = useState<QualityCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [editIndicator, setEditIndicator] = useState<QualityIndicatorMock | DbIndicator | null>(null);
  const [editIsDb, setEditIsDb] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterCategory, setFilterCategory] = useState("all");
  const [filterStatus, setFilterStatus] = useState<"all" | TrafficLight>("all");
  const [form, setForm] = useState({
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
  const emptyForm = useMemo(() => ({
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
  }), []);

  const loadDbIndicators = async () => {
    setLoading(true);
    const { data } = await supabase.from("quality_indicators").select("*").eq("is_active", true).order("created_at", { ascending: false });
    if (data) setDbIndicators(data as unknown as DbIndicator[]);
    setLoading(false);
  };

  useEffect(() => {
    loadDbIndicators();
  }, []);

  useEffect(() => {
    supabase.from("profiles").select("id, email, name").then(({ data }) => {
      if (data) setProfiles(data as Profile[]);
    });
  }, []);

  useEffect(() => {
    supabase.from("quality_areas").select("id, name").order("name").then(({ data }) => {
      if (data) setAreas(data as unknown as QualityArea[]);
    });
    supabase.from("quality_area_categories" as any).select("id, area_id, name").order("name").then(({ data }) => {
      if (data) setCategoriesByArea(data as unknown as QualityCategory[]);
    });
  }, []);

  const selectedAreaDefinition = useMemo(() => {
    return areas.find((area) => area.name === form.area) ?? null;
  }, [areas, form.area]);

  const availableCategories = useMemo(() => {
    if (!selectedAreaDefinition) return [];
    return categoriesByArea.filter((category) => category.area_id === selectedAreaDefinition.id);
  }, [categoriesByArea, selectedAreaDefinition]);

  const handleCreate = async () => {
    if (!form.title.trim()) {
      toast({ title: "Titulo obrigatorio", variant: "destructive" });
      return;
    }

    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return;

    const ownerId = form.owner_id && form.owner_id !== "__none__" ? form.owner_id : null;
    const selectedProfile = profiles.find((profile) => profile.id === ownerId);
    const { data: createdIndicator, error } = await supabase
      .from("quality_indicators")
      .insert({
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
        created_by: session.user.id,
        started_at: toStartedAtDate(form.started_at),
      } as any)
      .select("id")
      .single();

    if (error || !createdIndicator) {
      toast({ title: "Erro ao criar indicador", description: error?.message, variant: "destructive" });
      return;
    }

    // Monthly targets managed separately via MonthlyTargetsEditor in edit dialog

    toast({ title: "Indicador criado com sucesso" });
    setForm(emptyForm);
    setDialogOpen(false);
    loadDbIndicators();
  };

  // Merge mock + db indicators into a unified list
  type UnifiedIndicator = {
    id: string;
    title: string;
    description: string | null;
    area: string | null;
    category: string | null;
    owner: string | null;
    target: number;
    unit: string;
    frequency: string;
    direction: string;
    currentValue: number | null;
    trafficLight: TrafficLight | null;
    trend: "up" | "down" | "stable" | null;
    isDb: boolean;
    raw: QualityIndicatorMock | DbIndicator;
  };

  const allIndicators = useMemo<UnifiedIndicator[]>(() => {
    const dbTitles = new Set(dbIndicators.map((d) => d.title.toLowerCase()));
    const freqLabel: Record<string, string> = { diario: "Diário", semanal: "Semanal", mensal: "Mensal", trimestral: "Trimestral", anual: "Anual" };

    const fromMock: UnifiedIndicator[] = qualityIndicators
      .filter((m) => !dbTitles.has(m.title.toLowerCase()))
      .map((m) => {
        const current = m.history[m.history.length - 1];
        return {
          id: m.id,
          title: m.title,
          description: m.description,
          area: m.category,
          category: null,
          owner: m.owner,
          target: m.target,
          unit: m.unit,
          frequency: m.frequency,
          direction: m.direction,
          currentValue: current.value,
          trafficLight: getTrafficLight(m),
          trend: getTrend(m),
          isDb: false,
          raw: m,
        };
      });

    const fromDb: UnifiedIndicator[] = dbIndicators.map((d) => {
      const ownerProfile = profiles.find((p) => p.id === d.owner_id);
      return {
        id: d.id,
        title: d.title,
        description: d.description,
        area: d.area,
        category: d.category,
        owner: ownerProfile?.name || ownerProfile?.email || null,
        target: d.target_value,
        unit: d.unit,
        frequency: freqLabel[d.frequency] || d.frequency,
        direction: d.direction,
        currentValue: null,
        trafficLight: null,
        trend: null,
        isDb: true,
        raw: d,
      };
    });

    return [...fromDb, ...fromMock];
  }, [dbIndicators, profiles]);

  const filtered = useMemo(() => {
    return allIndicators.filter((ind) => {
      if (searchTerm && !ind.title.toLowerCase().includes(searchTerm.toLowerCase())) return false;
      if (filterCategory !== "all" && ind.area !== filterCategory) return false;
      if (filterStatus !== "all") {
        if (!ind.trafficLight || ind.trafficLight !== filterStatus) return false;
      }
      return true;
    });
  }, [allIndicators, filterCategory, filterStatus, searchTerm]);

  const handleEditItem = (ind: typeof allIndicators[number]) => {
    setEditIndicator(ind.raw);
    setEditIsDb(ind.isDb);
    setEditOpen(true);
  };

  const handleDelete = async (ind: typeof allIndicators[number]) => {
    if (!ind.isDb) {
      toast({ title: "Indicadores modelo não podem ser excluídos", variant: "destructive" });
      return;
    }
    const confirmed = window.confirm(`Tem certeza que deseja excluir o indicador "${ind.title}"? Esta ação não pode ser desfeita.`);
    if (!confirmed) return;

    const { error } = await supabase.from("quality_indicators").update({ is_active: false } as any).eq("id", ind.id);
    if (error) {
      toast({ title: "Erro ao excluir", description: error.message, variant: "destructive" });
      return;
    }
    toast({ title: "Indicador excluído com sucesso" });
    loadDbIndicators();
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <h2 className="text-lg font-semibold text-foreground">Indicadores Cadastrados</h2>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button size="sm">
              <Plus className="mr-1 h-4 w-4" />
              Novo Indicador
            </Button>
          </DialogTrigger>
          <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Novo Indicador</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label>Nome do Indicador *</Label>
                <Input value={form.title} onChange={(event) => setForm((state) => ({ ...state, title: event.target.value }))} placeholder="Ex: Taxa de defeitos" maxLength={120} />
              </div>

              <div>
                <Label>Descricao</Label>
                <Textarea value={form.description} onChange={(event) => setForm((state) => ({ ...state, description: event.target.value }))} placeholder="Descreva o objetivo e como o indicador e medido..." maxLength={500} rows={3} />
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
                  <Input type="number" step="any" value={form.target_value} onChange={(event) => setForm((state) => ({ ...state, target_value: event.target.value }))} placeholder="0" />
                  <p className="mt-0.5 text-[10px] text-muted-foreground">Apos criar, defina metas mensais na edicao</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Tolerancia (%)</Label>
                  <Input type="number" step="any" value={form.tolerance} onChange={(event) => setForm((state) => ({ ...state, tolerance: event.target.value }))} placeholder="Ex: 5" />
                  <p className="mt-0.5 text-[10px] text-muted-foreground">Desvio aceitavel em relacao a meta</p>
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
                  <p className="mt-0.5 text-[10px] text-muted-foreground">Permite lancamentos retroativos</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Frequencia de Coleta</Label>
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
                    onValueChange={(value) =>
                      setForm((state) => ({
                        ...state,
                        area: value === "__none__" ? "" : value,
                        category: "",
                      }))
                    }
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
                <Textarea value={form.formula} onChange={(event) => setForm((state) => ({ ...state, formula: event.target.value }))} placeholder="Ex: (Entregas no prazo / Total de entregas) x 100" maxLength={300} rows={2} />
              </div>

              <Button onClick={handleCreate} className="w-full">Criar Indicador</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="flex flex-col gap-2 md:flex-row md:items-center">
        <div className="relative flex-1 md:max-w-xs">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Buscar indicador..." value={searchTerm} onChange={(event) => setSearchTerm(event.target.value)} className="h-9 pl-9" />
        </div>
        <div className="flex gap-2">
          <Select value={filterCategory} onValueChange={setFilterCategory}>
            <SelectTrigger className="h-9 w-[140px]"><SelectValue placeholder="Area" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas as areas</SelectItem>
              {categories.map((category) => (
                <SelectItem key={category} value={category}>{category}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={filterStatus} onValueChange={(value) => setFilterStatus(value as "all" | TrafficLight)}>
            <SelectTrigger className="h-9 w-[140px]"><SelectValue placeholder="Status" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos os status</SelectItem>
              <SelectItem value="green">Na meta</SelectItem>
              <SelectItem value="yellow">Atencao</SelectItem>
              <SelectItem value="red">Fora da meta</SelectItem>
            </SelectContent>
          </Select>
        </div>
        {(searchTerm || filterCategory !== "all" || filterStatus !== "all") && (
          <Button variant="ghost" size="sm" className="h-9 text-xs" onClick={() => { setSearchTerm(""); setFilterCategory("all"); setFilterStatus("all"); }}>
            Limpar filtros
          </Button>
        )}
      </div>

      <Card className="border-border bg-card shadow-sm">
        <CardContent className="overflow-x-auto p-0">
          <Table className="min-w-[700px]">
            <TableHeader>
              <TableRow>
                <TableHead className="w-8">Status</TableHead>
                <TableHead>Indicador</TableHead>
                <TableHead>Area</TableHead>
                <TableHead>Responsavel</TableHead>
                <TableHead className="text-right">Meta</TableHead>
                <TableHead className="text-right">Atual</TableHead>
                <TableHead className="text-center">Tendencia</TableHead>
                <TableHead>Frequencia</TableHead>
                <TableHead className="w-10"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={9} className="py-8 text-center text-muted-foreground">Carregando...</TableCell>
                </TableRow>
              ) : filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={9} className="py-8 text-center text-muted-foreground">
                    Nenhum indicador encontrado com os filtros selecionados.
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map((ind) => {
                  const TrendIcon = ind.trend === "up" ? TrendingUp : ind.trend === "down" ? TrendingDown : Minus;
                  const trendIsGood = ind.direction === "higher_is_better" ? ind.trend === "up" : ind.trend === "down";

                  return (
                    <TableRow key={ind.id}>
                      <TableCell>
                        {ind.trafficLight ? (
                          <div className="mx-auto h-3 w-3 rounded-full" style={{ backgroundColor: trafficLightColors[ind.trafficLight] }} title={trafficLabels[ind.trafficLight]} />
                        ) : (
                          <div className="mx-auto h-3 w-3 rounded-full bg-muted" title="Sem lançamento" />
                        )}
                      </TableCell>
                      <TableCell>
                        <div>
                          <p className="text-sm font-medium text-foreground">{ind.title}</p>
                          {ind.description && <p className="line-clamp-1 text-xs text-muted-foreground">{ind.description}</p>}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          {ind.area ? <Badge variant="outline" className="text-[10px]">{ind.area}</Badge> : <span className="text-xs text-muted-foreground">—</span>}
                          {ind.category ? <Badge variant="secondary" className="text-[10px]">{ind.category}</Badge> : null}
                        </div>
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">{ind.owner || "—"}</TableCell>
                      <TableCell className="text-right text-sm font-medium text-muted-foreground">{ind.target} {ind.unit}</TableCell>
                      <TableCell className="text-right">
                        {ind.currentValue != null ? (
                          <span className="text-sm font-bold" style={{ color: ind.trafficLight ? trafficLightColors[ind.trafficLight] : undefined }}>
                            {ind.currentValue} {ind.unit}
                          </span>
                        ) : (
                          <span className="text-xs text-muted-foreground">—</span>
                        )}
                      </TableCell>
                      <TableCell className="text-center">
                        {ind.trend ? (
                          <TrendIcon className={`mx-auto h-4 w-4 ${trendIsGood ? "text-green-600" : ind.trend === "stable" ? "text-muted-foreground" : "text-red-500"}`} />
                        ) : (
                          <Minus className="mx-auto h-4 w-4 text-muted-foreground" />
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary" className="text-[10px]">{ind.frequency}</Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-0.5">
                          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => handleEditItem(ind)}>
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          {ind.isDb && (
                            <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive hover:text-destructive" onClick={() => handleDelete(ind)}>
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <p className="text-xs text-muted-foreground">Exibindo {filtered.length} indicadores</p>

      <EditIndicatorDialog open={editOpen} onOpenChange={setEditOpen} indicator={editIndicator} isDbIndicator={editIsDb} onSaved={loadDbIndicators} />
    </div>
  );
}
