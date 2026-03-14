import { useState, useMemo } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Plus, Search, AlertTriangle, Clock, CheckCircle2, FileSearch, ChevronRight } from "lucide-react";
import { format, subDays, subMonths } from "date-fns";
import { ptBR } from "date-fns/locale";
import { toast } from "sonner";

type NCStatus = "aberta" | "em_analise" | "em_tratamento" | "encerrada";
type NCSeverity = "baixa" | "media" | "alta" | "critica";
type NCOrigin = "auditoria" | "reclamacao" | "processo" | "indicador";

interface NCAction {
  date: string;
  user: string;
  description: string;
  type: "criacao" | "status" | "comentario" | "resolucao";
}

interface NaoConformidade {
  id: string;
  title: string;
  description: string;
  detected_at: string;
  area: string;
  origin: NCOrigin;
  severity: NCSeverity;
  status: NCStatus;
  responsible: string;
  actions: NCAction[];
}

const statusConfig: Record<NCStatus, { label: string; icon: typeof Clock; className: string }> = {
  aberta: { label: "Aberta", icon: AlertTriangle, className: "border-red-300 text-red-700 bg-red-50" },
  em_analise: { label: "Em Análise", icon: FileSearch, className: "border-amber-300 text-amber-700 bg-amber-50" },
  em_tratamento: { label: "Em Tratamento", icon: Clock, className: "border-blue-300 text-blue-700 bg-blue-50" },
  encerrada: { label: "Encerrada", icon: CheckCircle2, className: "border-emerald-300 text-emerald-700 bg-emerald-50" },
};

const severityConfig: Record<NCSeverity, { label: string; color: string }> = {
  baixa: { label: "Baixa", color: "#22c55e" },
  media: { label: "Média", color: "#eab308" },
  alta: { label: "Alta", color: "#f97316" },
  critica: { label: "Crítica", color: "#ef4444" },
};

const originLabels: Record<NCOrigin, string> = {
  auditoria: "Auditoria",
  reclamacao: "Reclamação de Cliente",
  processo: "Falha de Processo",
  indicador: "Indicador fora da meta",
};

const actionTypeLabels: Record<NCAction["type"], { label: string; color: string }> = {
  criacao: { label: "Criação", color: "#6366f1" },
  status: { label: "Mudança de Status", color: "#0ea5e9" },
  comentario: { label: "Comentário", color: "#8b5cf6" },
  resolucao: { label: "Resolução", color: "#22c55e" },
};

const mockNCs: NaoConformidade[] = [
  { id: "nc-001", title: "Atraso recorrente na entrega de relatórios mensais", description: "Relatórios de acompanhamento entregues com mais de 5 dias de atraso nos últimos 3 meses consecutivos.", detected_at: format(subDays(new Date(), 3), "yyyy-MM-dd"), area: "Operações", origin: "indicador", severity: "alta", status: "aberta", responsible: "Carlos Silva", actions: [
    { date: format(subDays(new Date(), 3), "yyyy-MM-dd HH:mm"), user: "Sistema", description: "NC criada automaticamente – indicador 'Entregas no Prazo' fora da tolerância.", type: "criacao" },
  ]},
  { id: "nc-002", title: "Procedimento de onboarding desatualizado", description: "O checklist de onboarding não contempla os novos serviços adicionados no último trimestre.", detected_at: format(subDays(new Date(), 12), "yyyy-MM-dd"), area: "CS", origin: "auditoria", severity: "media", status: "em_analise", responsible: "Ana Oliveira", actions: [
    { date: format(subDays(new Date(), 12), "yyyy-MM-dd 09:15"), user: "Ana Oliveira", description: "NC registrada após auditoria interna do processo de onboarding.", type: "criacao" },
    { date: format(subDays(new Date(), 10), "yyyy-MM-dd 14:30"), user: "Ana Oliveira", description: "Status alterado para Em Análise. Revisão do checklist iniciada.", type: "status" },
    { date: format(subDays(new Date(), 8), "yyyy-MM-dd 11:00"), user: "Marcos Lima", description: "Identificados 4 serviços novos sem cobertura no checklist atual.", type: "comentario" },
  ]},
  { id: "nc-003", title: "Falha na validação de dados cadastrais", description: "Identificados 15 cadastros com CPF inválido que passaram pela validação automática.", detected_at: format(subDays(new Date(), 20), "yyyy-MM-dd"), area: "TI", origin: "processo", severity: "critica", status: "em_tratamento", responsible: "Rafael Costa", actions: [
    { date: format(subDays(new Date(), 20), "yyyy-MM-dd 08:00"), user: "Rafael Costa", description: "NC registrada após detecção de cadastros com CPF inválido.", type: "criacao" },
    { date: format(subDays(new Date(), 18), "yyyy-MM-dd 10:00"), user: "Rafael Costa", description: "Análise de causa raiz concluída: regex de validação incompleta.", type: "status" },
    { date: format(subDays(new Date(), 15), "yyyy-MM-dd 16:00"), user: "Rafael Costa", description: "Correção implementada no módulo de validação. Testes em andamento.", type: "comentario" },
  ]},
  { id: "nc-004", title: "CSAT abaixo da meta por 2 meses", description: "Indicador de satisfação ficou abaixo de 90% em janeiro e fevereiro.", detected_at: format(subMonths(new Date(), 1), "yyyy-MM-dd"), area: "Atendimento", origin: "indicador", severity: "alta", status: "em_tratamento", responsible: "Juliana Santos", actions: [
    { date: format(subMonths(new Date(), 1), "yyyy-MM-dd 09:00"), user: "Sistema", description: "NC criada automaticamente – CSAT abaixo de 90% por 2 meses.", type: "criacao" },
    { date: format(subDays(new Date(), 20), "yyyy-MM-dd 14:00"), user: "Juliana Santos", description: "Plano de ação definido: treinamento da equipe e revisão de scripts.", type: "status" },
  ]},
  { id: "nc-005", title: "Material de treinamento sem controle de versão", description: "Encontrados documentos de treinamento em versões diferentes sendo distribuídos simultaneamente.", detected_at: format(subMonths(new Date(), 2), "yyyy-MM-dd"), area: "RH", origin: "auditoria", severity: "baixa", status: "encerrada", responsible: "Marcos Lima", actions: [
    { date: format(subMonths(new Date(), 2), "yyyy-MM-dd 10:00"), user: "Marcos Lima", description: "NC registrada durante auditoria de documentação.", type: "criacao" },
    { date: format(subMonths(new Date(), 1), "yyyy-MM-dd 15:00"), user: "Marcos Lima", description: "Implementado controle de versão via SharePoint. Documentos antigos arquivados.", type: "resolucao" },
  ]},
  { id: "nc-006", title: "Reclamação sobre tempo de espera no suporte", description: "Cliente reportou espera de 45 minutos para atendimento, acima do SLA de 15 minutos.", detected_at: format(subDays(new Date(), 7), "yyyy-MM-dd"), area: "Suporte", origin: "reclamacao", severity: "alta", status: "aberta", responsible: "Fernanda Rocha", actions: [
    { date: format(subDays(new Date(), 7), "yyyy-MM-dd 16:30"), user: "Fernanda Rocha", description: "NC registrada a partir de reclamação do cliente ABC Ltda.", type: "criacao" },
  ]},
  { id: "nc-007", title: "Erro no cálculo de comissões de parceiros", description: "Comissões do mês de janeiro calculadas com base percentual incorreta para 3 parceiros.", detected_at: format(subDays(new Date(), 30), "yyyy-MM-dd"), area: "Financeiro", origin: "processo", severity: "critica", status: "em_analise", responsible: "Pedro Almeida", actions: [
    { date: format(subDays(new Date(), 30), "yyyy-MM-dd 11:00"), user: "Pedro Almeida", description: "NC registrada após identificação de divergência nos valores de comissão.", type: "criacao" },
    { date: format(subDays(new Date(), 28), "yyyy-MM-dd 09:00"), user: "Pedro Almeida", description: "Causa identificada: tabela de comissões desatualizada após renegociação.", type: "comentario" },
  ]},
];

const areas = [...new Set(mockNCs.map(nc => nc.area))];

export function QualidadeNaoConformidades() {
  const [ncs, setNcs] = useState<NaoConformidade[]>(mockNCs);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState<"all" | NCStatus>("all");
  const [filterSeverity, setFilterSeverity] = useState<"all" | NCSeverity>("all");
  const [filterArea, setFilterArea] = useState("all");
  const [selectedNC, setSelectedNC] = useState<NaoConformidade | null>(null);

  // Form state
  const [form, setForm] = useState({
    title: "", description: "", detected_at: format(new Date(), "yyyy-MM-dd"),
    area: "", origin: "processo" as NCOrigin, severity: "media" as NCSeverity, responsible: "",
  });

  const filtered = useMemo(() => {
    return ncs.filter(nc => {
      if (searchTerm && !nc.title.toLowerCase().includes(searchTerm.toLowerCase())) return false;
      if (filterStatus !== "all" && nc.status !== filterStatus) return false;
      if (filterSeverity !== "all" && nc.severity !== filterSeverity) return false;
      if (filterArea !== "all" && nc.area !== filterArea) return false;
      return true;
    });
  }, [ncs, searchTerm, filterStatus, filterSeverity, filterArea]);

  const statusCounts = useMemo(() => {
    const counts = { aberta: 0, em_analise: 0, em_tratamento: 0, encerrada: 0 };
    ncs.forEach(nc => { counts[nc.status]++; });
    return counts;
  }, [ncs]);

  const handleCreate = () => {
    if (!form.title.trim()) { toast.error("Título é obrigatório"); return; }
    const newNC: NaoConformidade = {
      id: `nc-${String(ncs.length + 1).padStart(3, "0")}`,
      ...form,
      status: "aberta",
      actions: [{ date: format(new Date(), "yyyy-MM-dd HH:mm"), user: form.responsible || "Usuário", description: `NC registrada manualmente.`, type: "criacao" }],
    };
    setNcs(prev => [newNC, ...prev]);
    setDialogOpen(false);
    setForm({ title: "", description: "", detected_at: format(new Date(), "yyyy-MM-dd"), area: "", origin: "processo", severity: "media", responsible: "" });
    toast.success("NC registrada com sucesso!");
  };

  return (
    <div className="space-y-5">
      {/* Status summary cards */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {(Object.entries(statusConfig) as [NCStatus, typeof statusConfig.aberta][]).map(([key, cfg]) => {
          const Icon = cfg.icon;
          return (
            <Card key={key} className="border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900 cursor-pointer hover:shadow-md transition-shadow" onClick={() => setFilterStatus(filterStatus === key ? "all" : key)}>
              <CardContent className="p-4 flex items-center gap-3">
                <div className={`h-9 w-9 rounded-lg flex items-center justify-center ${cfg.className}`}>
                  <Icon className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-xl font-bold text-foreground">{statusCounts[key]}</p>
                  <p className="text-[11px] text-muted-foreground">{cfg.label}</p>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Filters + New NC button */}
      <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-col gap-2 md:flex-row md:items-center">
          <div className="relative max-w-xs">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Buscar NC..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} className="pl-9 h-9" />
          </div>
          <Select value={filterSeverity} onValueChange={v => setFilterSeverity(v as "all" | NCSeverity)}>
            <SelectTrigger className="w-[140px] h-9"><SelectValue placeholder="Severidade" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas</SelectItem>
              <SelectItem value="baixa">Baixa</SelectItem>
              <SelectItem value="media">Média</SelectItem>
              <SelectItem value="alta">Alta</SelectItem>
              <SelectItem value="critica">Crítica</SelectItem>
            </SelectContent>
          </Select>
          <Select value={filterArea} onValueChange={setFilterArea}>
            <SelectTrigger className="w-[140px] h-9"><SelectValue placeholder="Área" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas</SelectItem>
              {areas.map(a => <SelectItem key={a} value={a}>{a}</SelectItem>)}
            </SelectContent>
          </Select>
          {(searchTerm || filterStatus !== "all" || filterSeverity !== "all" || filterArea !== "all") && (
            <Button variant="ghost" size="sm" className="h-9 text-xs" onClick={() => { setSearchTerm(""); setFilterStatus("all"); setFilterSeverity("all"); setFilterArea("all"); }}>Limpar</Button>
          )}
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button size="sm"><Plus className="h-4 w-4 mr-1" /> Nova NC</Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg">
            <DialogHeader><DialogTitle>Registrar Não Conformidade</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <div><Label>Título *</Label><Input placeholder="Descreva brevemente a NC" maxLength={120} value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} /></div>
              <div><Label>Descrição</Label><Textarea placeholder="Detalhes da não conformidade..." maxLength={500} rows={3} value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} /></div>
              <div className="grid grid-cols-2 gap-3">
                <div><Label>Data de Detecção</Label><Input type="date" value={form.detected_at} onChange={e => setForm(f => ({ ...f, detected_at: e.target.value }))} /></div>
                <div><Label>Área Responsável</Label><Input placeholder="Ex: Operações, CS" maxLength={60} value={form.area} onChange={e => setForm(f => ({ ...f, area: e.target.value }))} /></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Origem</Label>
                  <Select value={form.origin} onValueChange={v => setForm(f => ({ ...f, origin: v as NCOrigin }))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="auditoria">Auditoria</SelectItem>
                      <SelectItem value="reclamacao">Reclamação de Cliente</SelectItem>
                      <SelectItem value="processo">Falha de Processo</SelectItem>
                      <SelectItem value="indicador">Indicador fora da meta</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Severidade</Label>
                  <Select value={form.severity} onValueChange={v => setForm(f => ({ ...f, severity: v as NCSeverity }))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="baixa">Baixa</SelectItem>
                      <SelectItem value="media">Média</SelectItem>
                      <SelectItem value="alta">Alta</SelectItem>
                      <SelectItem value="critica">Crítica</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div><Label>Responsável</Label><Input placeholder="Nome do responsável" maxLength={80} value={form.responsible} onChange={e => setForm(f => ({ ...f, responsible: e.target.value }))} /></div>
              <Button className="w-full" onClick={handleCreate}>Registrar NC</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Table */}
      <Card className="border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[60px]">ID</TableHead>
                <TableHead>Título</TableHead>
                <TableHead>Área</TableHead>
                <TableHead>Origem</TableHead>
                <TableHead>Severidade</TableHead>
                <TableHead>Data</TableHead>
                <TableHead>Responsável</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-8"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 ? (
                <TableRow><TableCell colSpan={9} className="text-center py-8 text-muted-foreground">Nenhuma NC encontrada.</TableCell></TableRow>
              ) : (
                filtered.map(nc => {
                  const sev = severityConfig[nc.severity];
                  const st = statusConfig[nc.status];
                  const StIcon = st.icon;
                  return (
                    <TableRow key={nc.id} className="cursor-pointer hover:bg-muted/50" onClick={() => setSelectedNC(nc)}>
                      <TableCell className="text-xs font-mono text-muted-foreground">{nc.id.replace("nc-", "#")}</TableCell>
                      <TableCell>
                        <p className="text-sm font-medium text-foreground">{nc.title}</p>
                        <p className="text-[11px] text-muted-foreground line-clamp-1">{nc.description}</p>
                      </TableCell>
                      <TableCell><Badge variant="outline" className="text-[10px]">{nc.area}</Badge></TableCell>
                      <TableCell className="text-xs text-muted-foreground">{originLabels[nc.origin]}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className="text-[10px] border" style={{ color: sev.color, borderColor: sev.color }}>{sev.label}</Badge>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">{format(new Date(nc.detected_at), "dd/MM/yy", { locale: ptBR })}</TableCell>
                      <TableCell className="text-xs text-muted-foreground">{nc.responsible}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className={`text-[10px] ${st.className}`}><StIcon className="h-3 w-3 mr-1" />{st.label}</Badge>
                      </TableCell>
                      <TableCell><ChevronRight className="h-4 w-4 text-muted-foreground" /></TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <p className="text-xs text-muted-foreground">Exibindo {filtered.length} de {ncs.length} não conformidades</p>

      {/* Detail Sheet */}
      <Sheet open={!!selectedNC} onOpenChange={open => { if (!open) setSelectedNC(null); }}>
        <SheetContent className="w-full sm:max-w-lg overflow-y-auto">
          {selectedNC && (
            <>
              <SheetHeader>
                <SheetTitle className="text-left text-base">{selectedNC.id.replace("nc-", "NC #")} – {selectedNC.title}</SheetTitle>
              </SheetHeader>
              <div className="mt-4 space-y-5">
                {/* Info grid */}
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div><p className="text-muted-foreground text-xs">Status</p><Badge variant="outline" className={`text-[10px] mt-1 ${statusConfig[selectedNC.status].className}`}>{statusConfig[selectedNC.status].label}</Badge></div>
                  <div><p className="text-muted-foreground text-xs">Severidade</p><Badge variant="outline" className="text-[10px] mt-1 border" style={{ color: severityConfig[selectedNC.severity].color, borderColor: severityConfig[selectedNC.severity].color }}>{severityConfig[selectedNC.severity].label}</Badge></div>
                  <div><p className="text-muted-foreground text-xs">Área</p><p className="font-medium">{selectedNC.area}</p></div>
                  <div><p className="text-muted-foreground text-xs">Responsável</p><p className="font-medium">{selectedNC.responsible}</p></div>
                  <div><p className="text-muted-foreground text-xs">Origem</p><p className="font-medium">{originLabels[selectedNC.origin]}</p></div>
                  <div><p className="text-muted-foreground text-xs">Detecção</p><p className="font-medium">{format(new Date(selectedNC.detected_at), "dd/MM/yyyy", { locale: ptBR })}</p></div>
                </div>
                <div>
                  <p className="text-muted-foreground text-xs mb-1">Descrição</p>
                  <p className="text-sm">{selectedNC.description}</p>
                </div>

                {/* Action Timeline */}
                <div>
                  <p className="text-sm font-semibold mb-3">Timeline de Ações</p>
                  <div className="relative border-l-2 border-slate-200 dark:border-slate-700 ml-3 space-y-4">
                    {selectedNC.actions.map((action, i) => {
                      const atc = actionTypeLabels[action.type];
                      return (
                        <div key={i} className="relative pl-6">
                          <div className="absolute -left-[9px] top-1 h-4 w-4 rounded-full border-2 border-white dark:border-slate-900" style={{ backgroundColor: atc.color }} />
                          <div>
                            <div className="flex items-center gap-2 mb-0.5">
                              <Badge variant="outline" className="text-[9px] px-1.5 py-0" style={{ color: atc.color, borderColor: atc.color }}>{atc.label}</Badge>
                              <span className="text-[10px] text-muted-foreground">{action.date}</span>
                            </div>
                            <p className="text-sm">{action.description}</p>
                            <p className="text-[11px] text-muted-foreground">por {action.user}</p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
