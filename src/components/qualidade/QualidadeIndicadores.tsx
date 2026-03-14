import { useState, useEffect, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "@/hooks/use-toast";
import { Plus, TrendingUp, TrendingDown, Minus, Search, Pencil } from "lucide-react";
import { qualityIndicators, getTrafficLight, getTrend, trafficLightColors, type TrafficLight, type QualityIndicatorMock } from "@/data/qualidadeMockData";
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
  formula: string | null;
};

type Profile = {
  id: string;
  email: string | null;
  name: string | null;
};

const trafficLabels: Record<TrafficLight, string> = { green: "Na meta", yellow: "Atenção", red: "Fora da meta" };

const categories = [...new Set(qualityIndicators.map(i => i.category))];
const owners = [...new Set(qualityIndicators.map(i => i.owner))];

export function QualidadeIndicadores() {
  const [dbIndicators, setDbIndicators] = useState<DbIndicator[]>([]);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [editIndicator, setEditIndicator] = useState<QualityIndicatorMock | DbIndicator | null>(null);
  const [editIsDb, setEditIsDb] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterCategory, setFilterCategory] = useState("all");
  const [filterStatus, setFilterStatus] = useState<"all" | TrafficLight>("all");
  const [form, setForm] = useState({
    title: "", description: "", unit: "%", frequency: "mensal",
    direction: "higher_is_better", target_value: "", owner_id: "",
    tolerance_lower: "", tolerance_upper: "", area: "", formula: "",
  });
  const emptyForm = {
    title: "", description: "", unit: "%", frequency: "mensal",
    direction: "higher_is_better", target_value: "", owner_id: "",
    tolerance_lower: "", tolerance_upper: "", area: "", formula: "",
  };

  const loadDbIndicators = async () => {
    setLoading(true);
    const { data } = await supabase
      .from("quality_indicators").select("*").order("created_at", { ascending: false });
    if (data) setDbIndicators(data as DbIndicator[]);
    setLoading(false);
  };

  useEffect(() => { loadDbIndicators(); }, []);

  useEffect(() => {
    supabase.from("profiles").select("id, email, name").then(({ data }) => {
      if (data) setProfiles(data as Profile[]);
    });
  }, []);

  const handleCreate = async () => {
    if (!form.title.trim()) {
      toast({ title: "Título obrigatório", variant: "destructive" });
      return;
    }
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return;

    const ownerId = form.owner_id && form.owner_id !== "__none__" ? form.owner_id : null;
    const selectedProfile = profiles.find(p => p.id === ownerId);
    const { error } = await supabase.from("quality_indicators").insert({
      title: form.title.trim(),
      description: form.description.trim() || null,
      unit: form.unit, frequency: form.frequency, direction: form.direction,
      target_value: parseFloat(form.target_value) || 0,
      owner_id: ownerId,
      owner_email: selectedProfile?.email || null,
      tolerance_lower: form.tolerance_lower ? parseFloat(form.tolerance_lower) : null,
      tolerance_upper: form.tolerance_upper ? parseFloat(form.tolerance_upper) : null,
      area: form.area.trim() || null,
      formula: form.formula.trim() || null,
      created_by: session.user.id,
    } as any);

    if (error) {
      toast({ title: "Erro ao criar indicador", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Indicador criado com sucesso" });
      setForm(emptyForm);
      setDialogOpen(false);
      loadDbIndicators();
    }
  };

  const filtered = useMemo(() => {
    return qualityIndicators.filter(ind => {
      if (searchTerm && !ind.title.toLowerCase().includes(searchTerm.toLowerCase())) return false;
      if (filterCategory !== "all" && ind.category !== filterCategory) return false;
      if (filterStatus !== "all" && getTrafficLight(ind) !== filterStatus) return false;
      return true;
    });
  }, [searchTerm, filterCategory, filterStatus]);

  const handleEditMock = (ind: QualityIndicatorMock) => {
    setEditIndicator(ind);
    setEditIsDb(false);
    setEditOpen(true);
  };

  return (
    <div className="space-y-4">
      {/* Header with filters */}
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <h2 className="text-lg font-semibold text-foreground">Indicadores Cadastrados</h2>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button size="sm"><Plus className="h-4 w-4 mr-1" /> Novo Indicador</Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
            <DialogHeader><DialogTitle>Novo Indicador</DialogTitle></DialogHeader>
            <div className="space-y-4">
              {/* Nome */}
              <div>
                <Label>Nome do Indicador *</Label>
                <Input value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} placeholder="Ex: Taxa de defeitos" maxLength={120} />
              </div>

              {/* Descrição */}
              <div>
                <Label>Descrição</Label>
                <Textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} placeholder="Descreva o objetivo e como o indicador é medido..." maxLength={500} rows={3} />
              </div>

              {/* Unidade + Meta */}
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
                  <Input type="number" step="any" value={form.target_value} onChange={e => setForm(f => ({ ...f, target_value: e.target.value }))} placeholder="0" />
                </div>
              </div>

              {/* Tolerâncias */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Limite Inferior de Tolerância</Label>
                  <Input type="number" step="any" value={form.tolerance_lower} onChange={e => setForm(f => ({ ...f, tolerance_lower: e.target.value }))} placeholder="Ex: 85" />
                  <p className="text-[10px] text-muted-foreground mt-0.5">Abaixo = zona vermelha</p>
                </div>
                <div>
                  <Label>Limite Superior de Tolerância</Label>
                  <Input type="number" step="any" value={form.tolerance_upper} onChange={e => setForm(f => ({ ...f, tolerance_upper: e.target.value }))} placeholder="Ex: 95" />
                  <p className="text-[10px] text-muted-foreground mt-0.5">Acima = zona verde</p>
                </div>
              </div>

              {/* Frequência + Direção */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Frequência de Coleta</Label>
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

              {/* Área + Responsável */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Área / Setor</Label>
                  <Input value={form.area} onChange={e => setForm(f => ({ ...f, area: e.target.value }))} placeholder="Ex: Operações, CS, RH" maxLength={60} />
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

              {/* Fórmula */}
              <div>
                <Label>Fórmula de Cálculo</Label>
                <Textarea value={form.formula} onChange={e => setForm(f => ({ ...f, formula: e.target.value }))} placeholder="Ex: (Entregas no prazo / Total de entregas) × 100" maxLength={300} rows={2} />
              </div>

              <Button onClick={handleCreate} className="w-full">Criar Indicador</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Filters row */}
      <div className="flex flex-col gap-2 md:flex-row md:items-center">
        <div className="relative flex-1 max-w-xs">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Buscar indicador..."
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            className="pl-9 h-9"
          />
        </div>
        <Select value={filterCategory} onValueChange={setFilterCategory}>
          <SelectTrigger className="w-[160px] h-9"><SelectValue placeholder="Área" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todas as áreas</SelectItem>
            {categories.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={filterStatus} onValueChange={v => setFilterStatus(v as "all" | TrafficLight)}>
          <SelectTrigger className="w-[160px] h-9"><SelectValue placeholder="Status" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos os status</SelectItem>
            <SelectItem value="green">Na meta</SelectItem>
            <SelectItem value="yellow">Atenção</SelectItem>
            <SelectItem value="red">Fora da meta</SelectItem>
          </SelectContent>
        </Select>
        {(searchTerm || filterCategory !== "all" || filterStatus !== "all") && (
          <Button variant="ghost" size="sm" className="h-9 text-xs" onClick={() => { setSearchTerm(""); setFilterCategory("all"); setFilterStatus("all"); }}>
            Limpar filtros
          </Button>
        )}
      </div>

      {/* Table */}
      <Card className="border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-8">Status</TableHead>
                <TableHead>Indicador</TableHead>
                <TableHead>Área</TableHead>
                <TableHead>Responsável</TableHead>
                <TableHead className="text-right">Meta</TableHead>
                <TableHead className="text-right">Atual</TableHead>
                <TableHead className="text-center">Tendência</TableHead>
                <TableHead>Frequência</TableHead>
                <TableHead className="w-10"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={9} className="text-center py-8 text-muted-foreground">
                    Nenhum indicador encontrado com os filtros selecionados.
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map(ind => <IndicatorRow key={ind.id} indicator={ind} onEdit={handleEditMock} />)
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Count */}
      <p className="text-xs text-muted-foreground">
        Exibindo {filtered.length} de {qualityIndicators.length} indicadores
      </p>

      <EditIndicatorDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        indicator={editIndicator}
        isDbIndicator={editIsDb}
        onSaved={loadDbIndicators}
      />
    </div>
  );
}

function IndicatorRow({ indicator, onEdit }: { indicator: QualityIndicatorMock; onEdit: (ind: QualityIndicatorMock) => void }) {
  const tl = getTrafficLight(indicator);
  const trend = getTrend(indicator);
  const current = indicator.history[indicator.history.length - 1];
  const TrendIcon = trend === "up" ? TrendingUp : trend === "down" ? TrendingDown : Minus;
  const trendIsGood = indicator.direction === "higher_is_better" ? trend === "up" : trend === "down";

  return (
    <TableRow>
      <TableCell>
        <div
          className="h-3 w-3 rounded-full mx-auto"
          style={{ backgroundColor: trafficLightColors[tl] }}
          title={trafficLabels[tl]}
        />
      </TableCell>
      <TableCell>
        <div>
          <p className="text-sm font-medium text-foreground">{indicator.title}</p>
          <p className="text-xs text-muted-foreground line-clamp-1">{indicator.description}</p>
        </div>
      </TableCell>
      <TableCell>
        <Badge variant="outline" className="text-[10px]">{indicator.category}</Badge>
      </TableCell>
      <TableCell className="text-sm text-muted-foreground">{indicator.owner}</TableCell>
      <TableCell className="text-right text-sm font-medium text-muted-foreground">
        {indicator.target} {indicator.unit}
      </TableCell>
      <TableCell className="text-right">
        <span className="text-sm font-bold" style={{ color: trafficLightColors[tl] }}>
          {current.value} {indicator.unit}
        </span>
      </TableCell>
      <TableCell className="text-center">
        <TrendIcon
          className={`h-4 w-4 mx-auto ${trendIsGood ? "text-green-600" : trend === "stable" ? "text-muted-foreground" : "text-red-500"}`}
        />
      </TableCell>
      <TableCell>
        <Badge variant="secondary" className="text-[10px]">{indicator.frequency}</Badge>
      </TableCell>
      <TableCell>
        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => onEdit(indicator)}>
          <Pencil className="h-3.5 w-3.5" />
        </Button>
      </TableCell>
    </TableRow>
  );
}
