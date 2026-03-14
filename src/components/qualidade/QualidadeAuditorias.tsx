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
import { Plus, Search, ChevronRight, ClipboardCheck, CheckCircle2, XCircle, AlertTriangle } from "lucide-react";
import { format, subDays, addDays } from "date-fns";
import { ptBR } from "date-fns/locale";
import { toast } from "sonner";

type AuditStatus = "planejada" | "em_andamento" | "concluida";
type AuditType = "interna" | "externa";
type FindingType = "conformidade" | "nao_conformidade" | "observacao";

interface AuditFinding {
  id: string;
  item: string;
  type: FindingType;
  description: string;
  nc_generated: boolean;
}

interface Auditoria {
  id: string;
  title: string;
  type: AuditType;
  auditor: string;
  area: string;
  scheduled_date: string;
  status: AuditStatus;
  scope: string;
  findings: AuditFinding[];
}

const statusConfig: Record<AuditStatus, { label: string; className: string }> = {
  planejada: { label: "Planejada", className: "border-slate-300 text-slate-600 bg-slate-50" },
  em_andamento: { label: "Em Andamento", className: "border-blue-300 text-blue-700 bg-blue-50" },
  concluida: { label: "Concluída", className: "border-emerald-300 text-emerald-700 bg-emerald-50" },
};

const findingConfig: Record<FindingType, { label: string; icon: typeof CheckCircle2; color: string }> = {
  conformidade: { label: "Conforme", icon: CheckCircle2, color: "#22c55e" },
  nao_conformidade: { label: "Não Conforme", icon: XCircle, color: "#ef4444" },
  observacao: { label: "Observação", icon: AlertTriangle, color: "#eab308" },
};

const mockAudits: Auditoria[] = [
  {
    id: "aud-001", title: "Auditoria de Processos de Onboarding", type: "interna", auditor: "Marcos Lima", area: "CS", scheduled_date: format(subDays(new Date(), 15), "yyyy-MM-dd"), status: "concluida", scope: "Verificar conformidade do processo de onboarding com o checklist vigente.",
    findings: [
      { id: "f1", item: "1.1 Checklist de documentos", type: "conformidade", description: "Todos os documentos exigidos estão sendo coletados.", nc_generated: false },
      { id: "f2", item: "1.2 Serviços novos no checklist", type: "nao_conformidade", description: "4 serviços adicionados no último trimestre não constam no checklist.", nc_generated: true },
      { id: "f3", item: "1.3 Prazo de conclusão", type: "observacao", description: "Prazo médio de onboarding está em 5 dias, meta é 3 dias.", nc_generated: false },
      { id: "f4", item: "1.4 Treinamento inicial", type: "conformidade", description: "Treinamento sendo realizado conforme procedimento.", nc_generated: false },
    ],
  },
  {
    id: "aud-002", title: "Auditoria de Segurança de Dados", type: "externa", auditor: "Consultoria InfoSec", area: "TI", scheduled_date: format(subDays(new Date(), 5), "yyyy-MM-dd"), status: "em_andamento", scope: "Avaliar conformidade com LGPD e políticas de segurança da informação.",
    findings: [
      { id: "f5", item: "2.1 Política de senhas", type: "conformidade", description: "Política de senhas forte implementada.", nc_generated: false },
      { id: "f6", item: "2.2 Validação de dados pessoais", type: "nao_conformidade", description: "Cadastros com CPF inválido detectados no sistema.", nc_generated: true },
      { id: "f7", item: "2.3 Backup de dados", type: "conformidade", description: "Backups diários configurados e testados.", nc_generated: false },
    ],
  },
  {
    id: "aud-003", title: "Auditoria de Atendimento ao Cliente", type: "interna", auditor: "Juliana Santos", area: "Suporte", scheduled_date: format(addDays(new Date(), 10), "yyyy-MM-dd"), status: "planejada", scope: "Avaliar aderência ao SLA de atendimento e qualidade dos scripts.",
    findings: [],
  },
  {
    id: "aud-004", title: "Auditoria de Documentação de RH", type: "interna", auditor: "Marcos Lima", area: "RH", scheduled_date: format(subDays(new Date(), 45), "yyyy-MM-dd"), status: "concluida", scope: "Verificar controle de versão dos materiais de treinamento.",
    findings: [
      { id: "f8", item: "3.1 Controle de versão", type: "nao_conformidade", description: "Documentos em versões diferentes sendo distribuídos.", nc_generated: true },
      { id: "f9", item: "3.2 Acesso a documentos", type: "conformidade", description: "Permissões de acesso adequadas.", nc_generated: false },
      { id: "f10", item: "3.3 Atualização periódica", type: "observacao", description: "Revisão semestral recomendada, atual é anual.", nc_generated: false },
    ],
  },
];

export function QualidadeAuditorias() {
  const [audits] = useState(mockAudits);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedAudit, setSelectedAudit] = useState<Auditoria | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState<"all" | AuditStatus>("all");

  const filtered = useMemo(() => {
    return audits.filter(a => {
      if (searchTerm && !a.title.toLowerCase().includes(searchTerm.toLowerCase())) return false;
      if (filterStatus !== "all" && a.status !== filterStatus) return false;
      return true;
    });
  }, [audits, searchTerm, filterStatus]);

  const totalFindings = audits.reduce((acc, a) => acc + a.findings.length, 0);
  const ncFindings = audits.reduce((acc, a) => acc + a.findings.filter(f => f.type === "nao_conformidade").length, 0);

  return (
    <div className="space-y-5">
      {/* KPIs */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Card className="border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="h-9 w-9 rounded-lg bg-blue-50 flex items-center justify-center"><ClipboardCheck className="h-4 w-4 text-blue-600" /></div>
            <div><p className="text-xl font-bold text-foreground">{audits.length}</p><p className="text-[11px] text-muted-foreground">Total Auditorias</p></div>
          </CardContent>
        </Card>
        {(Object.entries(statusConfig) as [AuditStatus, typeof statusConfig.planejada][]).map(([key, cfg]) => (
          <Card key={key} className="border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900 cursor-pointer hover:shadow-md transition-shadow" onClick={() => setFilterStatus(filterStatus === key ? "all" : key)}>
            <CardContent className="p-4 flex items-center gap-3">
              <div className={`h-9 w-9 rounded-lg flex items-center justify-center ${cfg.className}`}><ClipboardCheck className="h-4 w-4" /></div>
              <div><p className="text-xl font-bold text-foreground">{audits.filter(a => a.status === key).length}</p><p className="text-[11px] text-muted-foreground">{cfg.label}</p></div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
        <div className="flex gap-2 items-center">
          <div className="relative max-w-xs">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Buscar auditoria..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} className="pl-9 h-9" />
          </div>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild><Button size="sm"><Plus className="h-4 w-4 mr-1" /> Nova Auditoria</Button></DialogTrigger>
          <DialogContent className="max-w-lg">
            <DialogHeader><DialogTitle>Registrar Auditoria</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <div><Label>Título *</Label><Input placeholder="Ex: Auditoria de processos Q1" /></div>
              <div className="grid grid-cols-2 gap-3">
                <div><Label>Tipo</Label>
                  <Select defaultValue="interna"><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="interna">Interna</SelectItem><SelectItem value="externa">Externa</SelectItem></SelectContent></Select>
                </div>
                <div><Label>Área</Label><Input placeholder="Ex: CS, TI" /></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><Label>Auditor</Label><Input placeholder="Nome" /></div>
                <div><Label>Data Prevista</Label><Input type="date" /></div>
              </div>
              <div><Label>Escopo</Label><Textarea placeholder="Itens a serem auditados..." rows={2} /></div>
              <Button className="w-full" onClick={() => { setDialogOpen(false); toast.success("Auditoria registrada!"); }}>Registrar</Button>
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
                <TableHead>Tipo</TableHead>
                <TableHead>Auditor</TableHead>
                <TableHead>Área</TableHead>
                <TableHead>Data</TableHead>
                <TableHead>Achados</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-8"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map(a => {
                const st = statusConfig[a.status];
                const ncs = a.findings.filter(f => f.type === "nao_conformidade").length;
                return (
                  <TableRow key={a.id} className="cursor-pointer hover:bg-muted/50" onClick={() => setSelectedAudit(a)}>
                    <TableCell className="text-xs font-mono text-muted-foreground">{a.id.replace("aud-", "#")}</TableCell>
                    <TableCell>
                      <p className="text-sm font-medium text-foreground">{a.title}</p>
                      <p className="text-[11px] text-muted-foreground line-clamp-1">{a.scope}</p>
                    </TableCell>
                    <TableCell><Badge variant="outline" className="text-[10px]">{a.type === "interna" ? "Interna" : "Externa"}</Badge></TableCell>
                    <TableCell className="text-xs text-muted-foreground">{a.auditor}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">{a.area}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">{format(new Date(a.scheduled_date), "dd/MM/yy", { locale: ptBR })}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1">
                        <span className="text-xs">{a.findings.length}</span>
                        {ncs > 0 && <Badge variant="outline" className="text-[9px] border-red-300 text-red-600">{ncs} NC</Badge>}
                      </div>
                    </TableCell>
                    <TableCell><Badge variant="outline" className={`text-[10px] ${st.className}`}>{st.label}</Badge></TableCell>
                    <TableCell><ChevronRight className="h-4 w-4 text-muted-foreground" /></TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Detail Sheet */}
      <Sheet open={!!selectedAudit} onOpenChange={open => { if (!open) setSelectedAudit(null); }}>
        <SheetContent className="w-full sm:max-w-2xl overflow-y-auto">
          {selectedAudit && (
            <>
              <SheetHeader><SheetTitle className="text-left text-base">{selectedAudit.id.replace("aud-", "AUD #")} – {selectedAudit.title}</SheetTitle></SheetHeader>
              <div className="mt-4 space-y-5">
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div><p className="text-muted-foreground text-xs">Tipo</p><p className="font-medium">{selectedAudit.type === "interna" ? "Interna" : "Externa"}</p></div>
                  <div><p className="text-muted-foreground text-xs">Auditor</p><p className="font-medium">{selectedAudit.auditor}</p></div>
                  <div><p className="text-muted-foreground text-xs">Área</p><p className="font-medium">{selectedAudit.area}</p></div>
                  <div><p className="text-muted-foreground text-xs">Data</p><p className="font-medium">{format(new Date(selectedAudit.scheduled_date), "dd/MM/yyyy")}</p></div>
                  <div><p className="text-muted-foreground text-xs">Status</p><Badge variant="outline" className={`text-[10px] mt-1 ${statusConfig[selectedAudit.status].className}`}>{statusConfig[selectedAudit.status].label}</Badge></div>
                </div>
                <div><p className="text-muted-foreground text-xs mb-1">Escopo</p><p className="text-sm">{selectedAudit.scope}</p></div>

                {selectedAudit.findings.length > 0 && (
                  <div>
                    <p className="text-sm font-semibold mb-3">Achados</p>
                    <div className="space-y-2">
                      {selectedAudit.findings.map(f => {
                        const fc = findingConfig[f.type];
                        const FIcon = fc.icon;
                        return (
                          <Card key={f.id} className="border-slate-200 dark:border-slate-700">
                            <CardContent className="p-3">
                              <div className="flex items-start gap-2">
                                <FIcon className="h-4 w-4 mt-0.5 shrink-0" style={{ color: fc.color }} />
                                <div className="flex-1">
                                  <div className="flex items-center gap-2">
                                    <p className="text-sm font-medium">{f.item}</p>
                                    <Badge variant="outline" className="text-[9px]" style={{ color: fc.color, borderColor: fc.color }}>{fc.label}</Badge>
                                    {f.nc_generated && <Badge variant="outline" className="text-[9px] border-red-300 text-red-600">NC Gerada</Badge>}
                                  </div>
                                  <p className="text-xs text-muted-foreground mt-1">{f.description}</p>
                                </div>
                              </div>
                            </CardContent>
                          </Card>
                        );
                      })}
                    </div>
                  </div>
                )}
                {selectedAudit.findings.length === 0 && (
                  <p className="text-sm text-muted-foreground text-center py-4">Auditoria ainda não possui achados registrados.</p>
                )}
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
