import { useState, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Progress } from "@/components/ui/progress";
import { Plus, Search, ChevronRight, Target, ListChecks, Calendar } from "lucide-react";
import { format, subDays, addDays, differenceInDays } from "date-fns";
import { ptBR } from "date-fns/locale";
import { toast } from "sonner";

type PlanStatus = "nao_iniciado" | "em_andamento" | "concluido" | "cancelado";

interface PlanTask {
  id: string;
  what: string;
  why: string;
  who: string;
  where: string;
  when: string;
  how: string;
  howMuch: string;
  done: boolean;
}

interface PlanoAcao {
  id: string;
  title: string;
  objective: string;
  responsible: string;
  deadline: string;
  created_at: string;
  status: PlanStatus;
  nc_id: string | null;
  nc_title: string | null;
  tasks: PlanTask[];
}

const statusConfig: Record<PlanStatus, { label: string; className: string }> = {
  nao_iniciado: { label: "Não Iniciado", className: "border-slate-300 text-slate-600 bg-slate-50" },
  em_andamento: { label: "Em Andamento", className: "border-blue-300 text-blue-700 bg-blue-50" },
  concluido: { label: "Concluído", className: "border-emerald-300 text-emerald-700 bg-emerald-50" },
  cancelado: { label: "Cancelado", className: "border-red-300 text-red-600 bg-red-50" },
};

const mockPlans: PlanoAcao[] = [
  {
    id: "pa-001", title: "Reduzir atrasos na entrega de relatórios", objective: "Garantir que 100% dos relatórios sejam entregues no prazo", responsible: "Carlos Silva", deadline: format(addDays(new Date(), 30), "yyyy-MM-dd"), created_at: format(subDays(new Date(), 5), "yyyy-MM-dd"), status: "em_andamento", nc_id: "nc-001", nc_title: "Atraso recorrente na entrega de relatórios mensais",
    tasks: [
      { id: "t1", what: "Mapear processo atual de geração de relatórios", why: "Identificar gargalos", who: "Carlos Silva", where: "Operações", when: format(addDays(new Date(), 5), "yyyy-MM-dd"), how: "Entrevistas + fluxograma", howMuch: "R$ 0", done: true },
      { id: "t2", what: "Automatizar coleta de dados dos indicadores", why: "Eliminar trabalho manual", who: "TI / Rafael Costa", where: "Sistemas", when: format(addDays(new Date(), 15), "yyyy-MM-dd"), how: "Script de integração com API", howMuch: "R$ 2.000", done: false },
      { id: "t3", what: "Treinar equipe no novo processo", why: "Garantir adoção", who: "Carlos Silva", where: "Sala de treinamento", when: format(addDays(new Date(), 25), "yyyy-MM-dd"), how: "Workshop de 2h", howMuch: "R$ 500", done: false },
    ],
  },
  {
    id: "pa-002", title: "Corrigir validação de CPF no cadastro", objective: "Zerar cadastros com CPF inválido", responsible: "Rafael Costa", deadline: format(addDays(new Date(), 10), "yyyy-MM-dd"), created_at: format(subDays(new Date(), 18), "yyyy-MM-dd"), status: "em_andamento", nc_id: "nc-003", nc_title: "Falha na validação de dados cadastrais",
    tasks: [
      { id: "t4", what: "Corrigir regex de validação de CPF", why: "Regex atual aceita formatos inválidos", who: "Rafael Costa", where: "Backend", when: format(subDays(new Date(), 10), "yyyy-MM-dd"), how: "Implementar algoritmo completo de validação", howMuch: "R$ 0", done: true },
      { id: "t5", what: "Sanitizar cadastros existentes", why: "Corrigir dados legados", who: "Banco de dados", where: "Produção", when: format(addDays(new Date(), 5), "yyyy-MM-dd"), how: "Script de limpeza SQL", howMuch: "R$ 0", done: true },
      { id: "t6", what: "Adicionar testes automatizados", why: "Prevenir regressão", who: "Rafael Costa", where: "CI/CD", when: format(addDays(new Date(), 8), "yyyy-MM-dd"), how: "Jest + 20 casos de teste", howMuch: "R$ 0", done: false },
    ],
  },
  {
    id: "pa-003", title: "Atualizar checklist de onboarding", objective: "Incluir todos os novos serviços no processo de onboarding", responsible: "Ana Oliveira", deadline: format(addDays(new Date(), 20), "yyyy-MM-dd"), created_at: format(subDays(new Date(), 10), "yyyy-MM-dd"), status: "nao_iniciado", nc_id: "nc-002", nc_title: "Procedimento de onboarding desatualizado",
    tasks: [
      { id: "t7", what: "Levantar novos serviços não cobertos", why: "Definir escopo da atualização", who: "Ana Oliveira", where: "CS", when: format(addDays(new Date(), 5), "yyyy-MM-dd"), how: "Revisão com equipe de produto", howMuch: "R$ 0", done: false },
      { id: "t8", what: "Reescrever checklist de onboarding", why: "Manter documentação completa", who: "Ana Oliveira", where: "Confluence", when: format(addDays(new Date(), 15), "yyyy-MM-dd"), how: "Documento revisado + aprovação", howMuch: "R$ 0", done: false },
    ],
  },
  {
    id: "pa-004", title: "Controle de versão de materiais de treinamento", objective: "Implementar controle formal de versões", responsible: "Marcos Lima", deadline: format(subDays(new Date(), 5), "yyyy-MM-dd"), created_at: format(subDays(new Date(), 45), "yyyy-MM-dd"), status: "concluido", nc_id: "nc-005", nc_title: "Material de treinamento sem controle de versão",
    tasks: [
      { id: "t9", what: "Configurar SharePoint com versionamento", why: "Centralizar documentos", who: "Marcos Lima", where: "TI", when: format(subDays(new Date(), 30), "yyyy-MM-dd"), how: "Configuração de biblioteca", howMuch: "R$ 0", done: true },
      { id: "t10", what: "Migrar documentos para nova estrutura", why: "Eliminar versões duplicadas", who: "RH", where: "SharePoint", when: format(subDays(new Date(), 15), "yyyy-MM-dd"), how: "Migração manual revisada", howMuch: "R$ 0", done: true },
    ],
  },
];

export function QualidadePlanosAcao() {
  const [plans] = useState(mockPlans);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<PlanoAcao | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState<"all" | PlanStatus>("all");

  const filtered = useMemo(() => {
    return plans.filter(p => {
      if (searchTerm && !p.title.toLowerCase().includes(searchTerm.toLowerCase())) return false;
      if (filterStatus !== "all" && p.status !== filterStatus) return false;
      return true;
    });
  }, [plans, searchTerm, filterStatus]);

  const getProgress = (p: PlanoAcao) => {
    if (p.tasks.length === 0) return 0;
    return Math.round((p.tasks.filter(t => t.done).length / p.tasks.length) * 100);
  };

  return (
    <div className="space-y-5">
      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {(Object.entries(statusConfig) as [PlanStatus, typeof statusConfig.nao_iniciado][]).map(([key, cfg]) => (
          <Card key={key} className="border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900 cursor-pointer hover:shadow-md transition-shadow" onClick={() => setFilterStatus(filterStatus === key ? "all" : key)}>
            <CardContent className="p-4 flex items-center gap-3">
              <div className={`h-9 w-9 rounded-lg flex items-center justify-center ${cfg.className}`}>
                <Target className="h-4 w-4" />
              </div>
              <div>
                <p className="text-xl font-bold text-foreground">{plans.filter(p => p.status === key).length}</p>
                <p className="text-[11px] text-muted-foreground">{cfg.label}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
        <div className="flex gap-2 items-center">
          <div className="relative max-w-xs">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Buscar plano..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} className="pl-9 h-9" />
          </div>
          {(searchTerm || filterStatus !== "all") && (
            <Button variant="ghost" size="sm" className="h-9 text-xs" onClick={() => { setSearchTerm(""); setFilterStatus("all"); }}>Limpar</Button>
          )}
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button size="sm"><Plus className="h-4 w-4 mr-1" /> Novo Plano</Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg">
            <DialogHeader><DialogTitle>Criar Plano de Ação</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <div><Label>Título *</Label><Input placeholder="Ex: Melhorar CSAT do suporte" /></div>
              <div><Label>Objetivo</Label><Textarea placeholder="O que se espera alcançar..." rows={2} /></div>
              <div className="grid grid-cols-2 gap-3">
                <div><Label>Responsável</Label><Input placeholder="Nome" /></div>
                <div><Label>Prazo</Label><Input type="date" defaultValue={format(addDays(new Date(), 30), "yyyy-MM-dd")} /></div>
              </div>
              <div><Label>NC Vinculada (opcional)</Label><Input placeholder="Ex: nc-001" /></div>
              <Button className="w-full" onClick={() => { setDialogOpen(false); toast.success("Plano criado!"); }}>Criar Plano</Button>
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
                <TableHead>Responsável</TableHead>
                <TableHead>Prazo</TableHead>
                <TableHead>Progresso</TableHead>
                <TableHead>NC</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-8"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 ? (
                <TableRow><TableCell colSpan={8} className="text-center py-8 text-muted-foreground">Nenhum plano encontrado.</TableCell></TableRow>
              ) : (
                filtered.map(p => {
                  const progress = getProgress(p);
                  const st = statusConfig[p.status];
                  const overdue = new Date(p.deadline) < new Date() && p.status !== "concluido" && p.status !== "cancelado";
                  return (
                    <TableRow key={p.id} className="cursor-pointer hover:bg-muted/50" onClick={() => setSelectedPlan(p)}>
                      <TableCell className="text-xs font-mono text-muted-foreground">{p.id.replace("pa-", "#")}</TableCell>
                      <TableCell>
                        <p className="text-sm font-medium text-foreground">{p.title}</p>
                        <p className="text-[11px] text-muted-foreground line-clamp-1">{p.objective}</p>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">{p.responsible}</TableCell>
                      <TableCell className={`text-xs ${overdue ? "text-red-600 font-medium" : "text-muted-foreground"}`}>
                        {format(new Date(p.deadline), "dd/MM/yy", { locale: ptBR })}
                        {overdue && <span className="block text-[10px]">Atrasado</span>}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Progress value={progress} className="h-2 w-16" />
                          <span className="text-xs text-muted-foreground">{progress}%</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        {p.nc_id ? <Badge variant="outline" className="text-[10px]">{p.nc_id.replace("nc-", "#")}</Badge> : <span className="text-xs text-muted-foreground">—</span>}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className={`text-[10px] ${st.className}`}>{st.label}</Badge>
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

      {/* Gantt-like visualization */}
      <Card className="border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2"><Calendar className="h-4 w-4" /> Visão Temporal</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {plans.filter(p => p.status !== "cancelado").map(p => {
              const start = new Date(p.created_at);
              const end = new Date(p.deadline);
              const today = new Date();
              const totalDays = Math.max(differenceInDays(end, start), 1);
              const elapsed = Math.max(0, Math.min(differenceInDays(today, start), totalDays));
              const pct = Math.round((elapsed / totalDays) * 100);
              const st = statusConfig[p.status];
              return (
                <div key={p.id} className="flex items-center gap-3">
                  <p className="text-xs w-40 truncate text-muted-foreground">{p.title}</p>
                  <div className="flex-1 h-6 rounded-md bg-muted relative overflow-hidden">
                    <div className="absolute inset-y-0 left-0 rounded-md transition-all" style={{ width: `${Math.min(pct, 100)}%`, backgroundColor: p.status === "concluido" ? "#22c55e" : p.status === "em_andamento" ? "#3b82f6" : "#94a3b8", opacity: 0.7 }} />
                    <div className="absolute inset-0 flex items-center justify-center">
                      <span className="text-[10px] font-medium text-foreground">{getProgress(p)}% feito · {format(start, "dd/MM")} → {format(end, "dd/MM")}</span>
                    </div>
                  </div>
                  <Badge variant="outline" className={`text-[9px] shrink-0 ${st.className}`}>{st.label}</Badge>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Detail Sheet with 5W2H */}
      <Sheet open={!!selectedPlan} onOpenChange={open => { if (!open) setSelectedPlan(null); }}>
        <SheetContent className="w-full sm:max-w-2xl overflow-y-auto">
          {selectedPlan && (
            <>
              <SheetHeader>
                <SheetTitle className="text-left text-base">{selectedPlan.id.replace("pa-", "PA #")} – {selectedPlan.title}</SheetTitle>
              </SheetHeader>
              <div className="mt-4 space-y-5">
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div><p className="text-muted-foreground text-xs">Objetivo</p><p className="font-medium">{selectedPlan.objective}</p></div>
                  <div><p className="text-muted-foreground text-xs">Responsável</p><p className="font-medium">{selectedPlan.responsible}</p></div>
                  <div><p className="text-muted-foreground text-xs">Prazo</p><p className="font-medium">{format(new Date(selectedPlan.deadline), "dd/MM/yyyy")}</p></div>
                  <div><p className="text-muted-foreground text-xs">Status</p><Badge variant="outline" className={`text-[10px] mt-1 ${statusConfig[selectedPlan.status].className}`}>{statusConfig[selectedPlan.status].label}</Badge></div>
                  {selectedPlan.nc_title && <div className="col-span-2"><p className="text-muted-foreground text-xs">NC Vinculada</p><p className="font-medium">{selectedPlan.nc_id?.replace("nc-", "#")} – {selectedPlan.nc_title}</p></div>}
                </div>

                <div>
                  <p className="text-sm font-semibold mb-3 flex items-center gap-2"><ListChecks className="h-4 w-4" /> Ações (5W2H)</p>
                  <div className="space-y-3">
                    {selectedPlan.tasks.map((t, i) => (
                      <Card key={t.id} className={`border ${t.done ? "border-emerald-200 bg-emerald-50/50 dark:bg-emerald-500/5" : "border-slate-200 dark:border-slate-700"}`}>
                        <CardContent className="p-3 space-y-2">
                          <div className="flex items-center justify-between">
                            <p className="text-sm font-medium flex items-center gap-2">
                              {t.done && <span className="text-emerald-600">✓</span>}
                              {i + 1}. {t.what}
                            </p>
                            <Badge variant="outline" className={`text-[9px] ${t.done ? "border-emerald-300 text-emerald-600" : "border-slate-300"}`}>{t.done ? "Concluída" : "Pendente"}</Badge>
                          </div>
                          <div className="grid grid-cols-3 gap-2 text-xs text-muted-foreground">
                            <div><span className="font-medium text-foreground">Por quê:</span> {t.why}</div>
                            <div><span className="font-medium text-foreground">Quem:</span> {t.who}</div>
                            <div><span className="font-medium text-foreground">Onde:</span> {t.where}</div>
                            <div><span className="font-medium text-foreground">Quando:</span> {format(new Date(t.when), "dd/MM/yy")}</div>
                            <div><span className="font-medium text-foreground">Como:</span> {t.how}</div>
                            <div><span className="font-medium text-foreground">Quanto:</span> {t.howMuch}</div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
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
