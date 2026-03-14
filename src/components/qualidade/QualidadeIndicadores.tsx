import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/hooks/use-toast";
import { Plus, TrendingUp, TrendingDown, Target } from "lucide-react";

type Indicator = {
  id: string;
  title: string;
  description: string | null;
  unit: string;
  frequency: string;
  direction: string;
  target_value: number;
  owner_email: string | null;
  is_active: boolean;
};

export function QualidadeIndicadores() {
  const [indicators, setIndicators] = useState<Indicator[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState({
    title: "",
    description: "",
    unit: "%",
    frequency: "mensal",
    direction: "higher_is_better",
    target_value: "",
    owner_email: "",
  });

  const loadIndicators = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("quality_indicators")
      .select("*")
      .order("created_at", { ascending: false });

    if (!error && data) setIndicators(data as Indicator[]);
    setLoading(false);
  };

  useEffect(() => { loadIndicators(); }, []);

  const handleCreate = async () => {
    if (!form.title.trim()) {
      toast({ title: "Título obrigatório", variant: "destructive" });
      return;
    }

    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return;

    const { error } = await supabase.from("quality_indicators").insert({
      title: form.title.trim(),
      description: form.description.trim() || null,
      unit: form.unit,
      frequency: form.frequency,
      direction: form.direction,
      target_value: parseFloat(form.target_value) || 0,
      owner_email: form.owner_email.trim() || null,
      created_by: session.user.id,
    });

    if (error) {
      toast({ title: "Erro ao criar indicador", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Indicador criado com sucesso" });
      setForm({ title: "", description: "", unit: "%", frequency: "mensal", direction: "higher_is_better", target_value: "", owner_email: "" });
      setDialogOpen(false);
      loadIndicators();
    }
  };

  const directionLabel = (d: string) => d === "higher_is_better" ? "Maior é melhor" : "Menor é melhor";
  const freqLabel = (f: string) => ({ mensal: "Mensal", semanal: "Semanal", trimestral: "Trimestral", anual: "Anual" }[f] || f);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-foreground">Indicadores Cadastrados</h2>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button size="sm"><Plus className="h-4 w-4 mr-1" /> Novo Indicador</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Novo Indicador</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <div><Label>Título *</Label><Input value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} placeholder="Ex: Taxa de defeitos" /></div>
              <div><Label>Descrição</Label><Textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} placeholder="Descreva o indicador..." /></div>
              <div className="grid grid-cols-2 gap-3">
                <div><Label>Unidade</Label><Input value={form.unit} onChange={e => setForm(f => ({ ...f, unit: e.target.value }))} placeholder="%, un, R$" /></div>
                <div><Label>Meta</Label><Input type="number" value={form.target_value} onChange={e => setForm(f => ({ ...f, target_value: e.target.value }))} placeholder="0" /></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Frequência</Label>
                  <Select value={form.frequency} onValueChange={v => setForm(f => ({ ...f, frequency: v }))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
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
              <div><Label>E-mail responsável</Label><Input type="email" value={form.owner_email} onChange={e => setForm(f => ({ ...f, owner_email: e.target.value }))} placeholder="responsavel@empresa.com" /></div>
              <Button onClick={handleCreate} className="w-full">Criar Indicador</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {loading ? (
        <p className="text-muted-foreground text-sm">Carregando...</p>
      ) : indicators.length === 0 ? (
        <Card><CardContent className="py-8 text-center text-muted-foreground">Nenhum indicador cadastrado ainda.</CardContent></Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {indicators.map(ind => (
            <Card key={ind.id}>
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between">
                  <CardTitle className="text-sm font-medium">{ind.title}</CardTitle>
                  <Badge variant={ind.is_active ? "default" : "secondary"} className="text-[10px]">
                    {ind.is_active ? "Ativo" : "Inativo"}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-2">
                {ind.description && <p className="text-xs text-muted-foreground">{ind.description}</p>}
                <div className="flex items-center gap-3 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <Target className="h-3 w-3" /> Meta: {ind.target_value} {ind.unit}
                  </span>
                  <span className="flex items-center gap-1">
                    {ind.direction === "higher_is_better" ? <TrendingUp className="h-3 w-3 text-green-600" /> : <TrendingDown className="h-3 w-3 text-blue-600" />}
                    {directionLabel(ind.direction)}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Badge variant="outline" className="text-[10px]">{freqLabel(ind.frequency)}</Badge>
                  {ind.owner_email && <span className="truncate">{ind.owner_email}</span>}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
