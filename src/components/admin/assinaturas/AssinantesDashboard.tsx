import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import {
  Search, Download, MoreHorizontal, ArrowUpDown, ChevronLeft, ChevronRight,
  User, CreditCard, Users, Clock, Plus, Trash2, Edit, Ban, RefreshCw, ArrowRightLeft,
  CheckCircle2, XCircle, AlertTriangle, UserPlus, Receipt,
} from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Sheet, SheetContent, SheetHeader, SheetTitle,
} from '@/components/ui/sheet';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';

/* ───── types ───── */
interface Dependente {
  id: string; nome: string; cpf: string; nascimento: string; status: string;
}
interface Pagamento {
  id: string; data: string; valor: number; metodo: string; status: string;
}
interface TimelineEvt {
  id: string; tipo: string; texto: string; data: string; autor: string;
}
interface Assinante {
  id: string; nome: string; cpf: string; email: string; telefone: string;
  nascimento: string; sexo: string; plano: string; status: string;
  mrr: number; criadoEm: string; atualizadoEm: string; cupom: string | null;
  proximaCobranca: string; dependentes: Dependente[]; pagamentos: Pagamento[];
  timeline: TimelineEvt[];
}

/* ───── mock data ───── */
const MOCK: Assinante[] = [
  { id:'1', nome:'Ana Beatriz Silva', cpf:'123.456.789-00', email:'ana.silva@email.com', telefone:'(11) 98765-4321', nascimento:'1990-03-15', sexo:'F', plano:'premium', status:'ativo', mrr:79.9, criadoEm:'2024-06-10', atualizadoEm:'2025-03-01', cupom:'WELCOME10', proximaCobranca:'2026-04-10', dependentes:[{id:'d1',nome:'Carlos Silva',cpf:'987.654.321-00',nascimento:'2015-08-20',status:'ativo'},{id:'d2',nome:'Maria Silva',cpf:'654.321.987-00',nascimento:'2018-02-11',status:'ativo'}], pagamentos:[{id:'p1',data:'2026-03-10',valor:79.9,metodo:'Cartão',status:'pago'},{id:'p2',data:'2026-02-10',valor:79.9,metodo:'Cartão',status:'pago'},{id:'p3',data:'2026-01-10',valor:79.9,metodo:'Cartão',status:'pago'}], timeline:[{id:'t1',tipo:'pagamento_ok',texto:'Pagamento de R$ 79,90 confirmado',data:'2026-03-10',autor:'Sistema'},{id:'t2',tipo:'dep_adicionado',texto:'Dependente Maria Silva adicionada',data:'2025-09-15',autor:'Admin'},{id:'t3',tipo:'plano_alterado',texto:'Plano alterado de Intermediário para Premium',data:'2025-07-01',autor:'Admin'},{id:'t4',tipo:'criacao',texto:'Assinatura criada — Plano Intermediário',data:'2024-06-10',autor:'Sistema'}] },
  { id:'2', nome:'Bruno Costa Oliveira', cpf:'234.567.890-11', email:'bruno.costa@email.com', telefone:'(21) 97654-3210', nascimento:'1985-07-22', sexo:'M', plano:'intermediate', status:'ativo', mrr:49.9, criadoEm:'2024-09-05', atualizadoEm:'2025-02-20', cupom:null, proximaCobranca:'2026-04-05', dependentes:[{id:'d3',nome:'Julia Oliveira',cpf:'345.678.901-22',nascimento:'2012-11-03',status:'ativo'}], pagamentos:[{id:'p4',data:'2026-03-05',valor:49.9,metodo:'PIX',status:'pago'},{id:'p5',data:'2026-02-05',valor:49.9,metodo:'PIX',status:'pago'}], timeline:[{id:'t5',tipo:'pagamento_ok',texto:'Pagamento de R$ 49,90 confirmado',data:'2026-03-05',autor:'Sistema'},{id:'t6',tipo:'criacao',texto:'Assinatura criada — Plano Intermediário',data:'2024-09-05',autor:'Sistema'}] },
  { id:'3', nome:'Carla Mendes Rocha', cpf:'345.678.901-22', email:'carla.mendes@email.com', telefone:'(31) 96543-2109', nascimento:'1992-11-08', sexo:'F', plano:'basic', status:'pendente', mrr:29.9, criadoEm:'2025-01-15', atualizadoEm:'2025-03-10', cupom:null, proximaCobranca:'2026-04-15', dependentes:[], pagamentos:[{id:'p6',data:'2026-03-15',valor:29.9,metodo:'Boleto',status:'pendente'},{id:'p7',data:'2026-02-15',valor:29.9,metodo:'Boleto',status:'pago'}], timeline:[{id:'t7',tipo:'pagamento_falha',texto:'Pagamento de R$ 29,90 pendente',data:'2026-03-15',autor:'Sistema'},{id:'t8',tipo:'criacao',texto:'Assinatura criada — Plano Básico',data:'2025-01-15',autor:'Sistema'}] },
  { id:'4', nome:'Daniel Ferreira Lima', cpf:'456.789.012-33', email:'daniel.ferreira@email.com', telefone:'(41) 95432-1098', nascimento:'1988-04-30', sexo:'M', plano:'premium', status:'suspenso', mrr:0, criadoEm:'2024-03-20', atualizadoEm:'2025-02-28', cupom:'VIP20', proximaCobranca:'-', dependentes:[{id:'d4',nome:'Lara Lima',cpf:'567.890.123-44',nascimento:'2016-06-14',status:'suspenso'}], pagamentos:[{id:'p8',data:'2026-01-20',valor:79.9,metodo:'Cartão',status:'falha'},{id:'p9',data:'2025-12-20',valor:79.9,metodo:'Cartão',status:'falha'}], timeline:[{id:'t9',tipo:'suspenso',texto:'Assinatura suspensa por inadimplência',data:'2025-02-28',autor:'Sistema'},{id:'t10',tipo:'pagamento_falha',texto:'Pagamento falhou — cartão recusado',data:'2026-01-20',autor:'Sistema'},{id:'t11',tipo:'criacao',texto:'Assinatura criada — Plano Premium',data:'2024-03-20',autor:'Sistema'}] },
  { id:'5', nome:'Elisa Santos Almeida', cpf:'567.890.123-44', email:'elisa.santos@email.com', telefone:'(51) 94321-0987', nascimento:'1995-09-12', sexo:'F', plano:'intermediate', status:'cancelado', mrr:0, criadoEm:'2024-05-10', atualizadoEm:'2025-01-15', cupom:null, proximaCobranca:'-', dependentes:[], pagamentos:[{id:'p10',data:'2025-01-10',valor:49.9,metodo:'PIX',status:'pago'}], timeline:[{id:'t12',tipo:'cancelado',texto:'Assinatura cancelada a pedido do titular',data:'2025-01-15',autor:'Admin'},{id:'t13',tipo:'criacao',texto:'Assinatura criada — Plano Intermediário',data:'2024-05-10',autor:'Sistema'}] },
  { id:'6', nome:'Felipe Rodrigues Neto', cpf:'678.901.234-55', email:'felipe.rodrigues@email.com', telefone:'(61) 93210-9876', nascimento:'1983-12-25', sexo:'M', plano:'basic', status:'ativo', mrr:29.9, criadoEm:'2025-02-01', atualizadoEm:'2025-03-15', cupom:null, proximaCobranca:'2026-04-01', dependentes:[{id:'d5',nome:'Renata Neto',cpf:'789.012.345-66',nascimento:'1985-05-18',status:'ativo'},{id:'d6',nome:'Pedro Neto',cpf:'890.123.456-77',nascimento:'2010-09-30',status:'ativo'},{id:'d7',nome:'Lucas Neto',cpf:'901.234.567-88',nascimento:'2013-01-07',status:'ativo'}], pagamentos:[{id:'p11',data:'2026-03-01',valor:29.9,metodo:'Cartão',status:'pago'}], timeline:[{id:'t14',tipo:'dep_adicionado',texto:'Dependente Lucas Neto adicionado',data:'2025-03-15',autor:'Admin'},{id:'t15',tipo:'criacao',texto:'Assinatura criada — Plano Básico',data:'2025-02-01',autor:'Sistema'}] },
  { id:'7', nome:'Gabriela Martins Cruz', cpf:'789.012.345-66', email:'gabi.martins@email.com', telefone:'(71) 92109-8765', nascimento:'1997-06-03', sexo:'F', plano:'premium', status:'ativo', mrr:79.9, criadoEm:'2024-11-20', atualizadoEm:'2025-03-18', cupom:null, proximaCobranca:'2026-04-20', dependentes:[], pagamentos:[{id:'p12',data:'2026-03-20',valor:79.9,metodo:'PIX',status:'pago'}], timeline:[{id:'t16',tipo:'pagamento_ok',texto:'Pagamento de R$ 79,90 confirmado',data:'2026-03-20',autor:'Sistema'},{id:'t17',tipo:'criacao',texto:'Assinatura criada — Plano Premium',data:'2024-11-20',autor:'Sistema'}] },
  { id:'8', nome:'Henrique Barbosa Dias', cpf:'890.123.456-77', email:'henrique.barbosa@email.com', telefone:'(81) 91098-7654', nascimento:'1991-01-17', sexo:'M', plano:'intermediate', status:'pendente', mrr:49.9, criadoEm:'2025-03-01', atualizadoEm:'2025-03-19', cupom:'FIRST30', proximaCobranca:'2026-04-01', dependentes:[{id:'d8',nome:'Fernanda Dias',cpf:'012.345.678-99',nascimento:'1993-04-22',status:'pendente'}], pagamentos:[{id:'p13',data:'2026-03-01',valor:49.9,metodo:'Boleto',status:'pendente'}], timeline:[{id:'t18',tipo:'pagamento_falha',texto:'Pagamento pendente — aguardando boleto',data:'2026-03-01',autor:'Sistema'},{id:'t19',tipo:'criacao',texto:'Assinatura criada — Plano Intermediário',data:'2025-03-01',autor:'Sistema'}] },
  { id:'9', nome:'Isabela Pereira Gomes', cpf:'901.234.567-88', email:'isabela.pereira@email.com', telefone:'(91) 90987-6543', nascimento:'1989-08-29', sexo:'F', plano:'basic', status:'ativo', mrr:29.9, criadoEm:'2024-08-14', atualizadoEm:'2025-02-10', cupom:null, proximaCobranca:'2026-04-14', dependentes:[{id:'d9',nome:'Tiago Gomes',cpf:'123.987.654-00',nascimento:'2017-12-05',status:'ativo'}], pagamentos:[{id:'p14',data:'2026-03-14',valor:29.9,metodo:'Cartão',status:'pago'}], timeline:[{id:'t20',tipo:'pagamento_ok',texto:'Pagamento de R$ 29,90 confirmado',data:'2026-03-14',autor:'Sistema'},{id:'t21',tipo:'criacao',texto:'Assinatura criada — Plano Básico',data:'2024-08-14',autor:'Sistema'}] },
  { id:'10', nome:'João Vitor Souza', cpf:'012.345.678-99', email:'joao.souza@email.com', telefone:'(11) 99876-5432', nascimento:'1994-02-14', sexo:'M', plano:'premium', status:'ativo', mrr:79.9, criadoEm:'2024-04-01', atualizadoEm:'2025-03-05', cupom:null, proximaCobranca:'2026-04-01', dependentes:[{id:'d10',nome:'Camila Souza',cpf:'234.876.543-11',nascimento:'1996-07-09',status:'ativo'},{id:'d11',nome:'Matheus Souza',cpf:'345.765.432-22',nascimento:'2019-10-18',status:'ativo'}], pagamentos:[{id:'p15',data:'2026-03-01',valor:79.9,metodo:'Cartão',status:'pago'}], timeline:[{id:'t22',tipo:'reativado',texto:'Assinatura reativada',data:'2025-03-05',autor:'Admin'},{id:'t23',tipo:'suspenso',texto:'Assinatura suspensa — inadimplência',data:'2025-02-01',autor:'Sistema'},{id:'t24',tipo:'criacao',texto:'Assinatura criada — Plano Premium',data:'2024-04-01',autor:'Sistema'}] },
  { id:'11', nome:'Larissa Alves Monteiro', cpf:'147.258.369-01', email:'larissa.alves@email.com', telefone:'(21) 98123-4567', nascimento:'1993-05-20', sexo:'F', plano:'intermediate', status:'ativo', mrr:49.9, criadoEm:'2024-10-12', atualizadoEm:'2025-03-12', cupom:null, proximaCobranca:'2026-04-12', dependentes:[], pagamentos:[{id:'p16',data:'2026-03-12',valor:49.9,metodo:'PIX',status:'pago'}], timeline:[{id:'t25',tipo:'pagamento_ok',texto:'Pagamento de R$ 49,90 confirmado',data:'2026-03-12',autor:'Sistema'},{id:'t26',tipo:'criacao',texto:'Assinatura criada — Plano Intermediário',data:'2024-10-12',autor:'Sistema'}] },
  { id:'12', nome:'Marcos Vinicius Teixeira', cpf:'258.369.147-02', email:'marcos.teixeira@email.com', telefone:'(31) 97234-5678', nascimento:'1986-10-05', sexo:'M', plano:'basic', status:'cancelado', mrr:0, criadoEm:'2024-07-08', atualizadoEm:'2025-02-08', cupom:null, proximaCobranca:'-', dependentes:[], pagamentos:[{id:'p17',data:'2025-02-08',valor:29.9,metodo:'Cartão',status:'pago'}], timeline:[{id:'t27',tipo:'cancelado',texto:'Assinatura cancelada — solicitação do titular',data:'2025-02-08',autor:'Admin'},{id:'t28',tipo:'criacao',texto:'Assinatura criada — Plano Básico',data:'2024-07-08',autor:'Sistema'}] },
];

const PLAN_LABELS: Record<string,string> = { basic:'Básico', intermediate:'Intermediário', premium:'Premium' };
const PLAN_PRICES: Record<string,number> = { basic:29.9, intermediate:49.9, premium:79.9 };
const PLAN_MAX_DEPS: Record<string,number> = { basic:3, intermediate:5, premium:5 };

const STATUS_MAP: Record<string,{ label:string; cls:string }> = {
  ativo:     { label:'Ativo',     cls:'bg-[hsl(142_71%_45%)] text-white' },
  pendente:  { label:'Pendente',  cls:'bg-[hsl(38_92%_50%)] text-white' },
  suspenso:  { label:'Suspenso',  cls:'bg-[hsl(0_84%_60%)] text-white' },
  cancelado: { label:'Cancelado', cls:'bg-[hsl(220_9%_46%)] text-white' },
};

const PAG_STATUS: Record<string,{ label:string; cls:string }> = {
  pago:     { label:'Pago',     cls:'bg-[hsl(142_71%_45%)] text-white' },
  pendente: { label:'Pendente', cls:'bg-[hsl(38_92%_50%)] text-white' },
  falha:    { label:'Falha',    cls:'bg-[hsl(0_84%_60%)] text-white' },
};

function maskCpf(cpf: string) {
  return cpf.replace(/^(\d{3})\.(\d{3})/, '***.***');
}

function formatDate(d: string) {
  if (!d || d === '-') return '-';
  try { return format(new Date(d), 'dd/MM/yyyy', { locale: ptBR }); } catch { return d; }
}

const TIMELINE_ICONS: Record<string, typeof CheckCircle2> = {
  criacao: UserPlus, dep_adicionado: Users, plano_alterado: ArrowRightLeft,
  pagamento_ok: CheckCircle2, pagamento_falha: XCircle, suspenso: Ban,
  reativado: RefreshCw, cancelado: AlertTriangle,
};

/* ───── component ───── */
const AssinantesDashboard = () => {
  const navigate = useNavigate();
  const [data, setData] = useState<Assinante[]>(MOCK);

  /* filters */
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('todos');
  const [planoFilter, setPlanoFilter] = useState('todos');

  /* sort */
  const [sortKey, setSortKey] = useState<'nome'|'mrr'|'criadoEm'>('criadoEm');
  const [sortDir, setSortDir] = useState<'asc'|'desc'>('desc');

  /* pagination */
  const [page, setPage] = useState(1);
  const perPage = 10;

  /* drawer */
  const [selected, setSelected] = useState<Assinante|null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  /* deactivate dialog */
  const [deactivateTarget, setDeactivateTarget] = useState<Assinante|null>(null);
  const [deactivateReason, setDeactivateReason] = useState('inadimplencia');

  /* change plan dialog */
  const [changePlanTarget, setChangePlanTarget] = useState<Assinante|null>(null);
  const [newPlan, setNewPlan] = useState('basic');
  const [changePlanWhen, setChangePlanWhen] = useState('imediato');

  /* ─ derived ─ */
  const filtered = useMemo(() => {
    let list = [...data];
    if (search) {
      const q = search.toLowerCase();
      list = list.filter(a =>
        a.nome.toLowerCase().includes(q) ||
        a.cpf.includes(q) ||
        a.email.toLowerCase().includes(q)
      );
    }
    if (statusFilter !== 'todos') list = list.filter(a => a.status === statusFilter);
    if (planoFilter !== 'todos') list = list.filter(a => a.plano === planoFilter);
    return list;
  }, [data, search, statusFilter, planoFilter]);

  const sorted = useMemo(() => {
    const list = [...filtered];
    list.sort((a, b) => {
      let v = 0;
      if (sortKey === 'nome') v = a.nome.localeCompare(b.nome);
      else if (sortKey === 'mrr') v = a.mrr - b.mrr;
      else v = new Date(a.criadoEm).getTime() - new Date(b.criadoEm).getTime();
      return sortDir === 'asc' ? v : -v;
    });
    return list;
  }, [filtered, sortKey, sortDir]);

  const totalPages = Math.max(1, Math.ceil(sorted.length / perPage));
  const paginated = sorted.slice((page - 1) * perPage, page * perPage);

  const toggleSort = (key: 'nome'|'mrr'|'criadoEm') => {
    if (sortKey === key) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortKey(key); setSortDir('asc'); }
    setPage(1);
  };

  /* ─ actions ─ */
  const openDrawer = (a: Assinante) => { setSelected(a); setDrawerOpen(true); };

  const exportCSV = () => {
    const headers = ['Nome','CPF','Email','Plano','Vidas','Status','MRR','Criado em'];
    const rows = filtered.map(a => [
      a.nome, a.cpf, a.email, PLAN_LABELS[a.plano] || a.plano,
      String(1 + a.dependentes.length), a.status, `R$ ${a.mrr.toFixed(2).replace('.',',')}`,
      formatDate(a.criadoEm),
    ]);
    const csv = [headers, ...rows].map(r => r.map(c => `"${c}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url; link.download = 'assinantes.csv'; link.click();
    URL.revokeObjectURL(url);
    toast.success('CSV exportado com sucesso');
  };

  const confirmDeactivate = () => {
    if (!deactivateTarget) return;
    setData(prev => prev.map(a => a.id === deactivateTarget.id ? { ...a, status: 'suspenso', mrr: 0 } : a));
    toast.success(`${deactivateTarget.nome} foi desativado.`);
    setDeactivateTarget(null);
    setDrawerOpen(false);
  };

  const confirmChangePlan = () => {
    if (!changePlanTarget) return;
    setData(prev => prev.map(a => a.id === changePlanTarget.id ? { ...a, plano: newPlan, mrr: PLAN_PRICES[newPlan] } : a));
    toast.success(`Plano alterado para ${PLAN_LABELS[newPlan]}${changePlanWhen === 'proximo_ciclo' ? ' (próximo ciclo)' : ''}.`);
    setChangePlanTarget(null);
  };

  const reactivate = (a: Assinante) => {
    setData(prev => prev.map(x => x.id === a.id ? { ...x, status: 'ativo', mrr: PLAN_PRICES[x.plano] } : x));
    toast.success(`${a.nome} foi reativado.`);
  };

  /* downgrade warning */
  const downgradeWarning = changePlanTarget
    ? changePlanTarget.dependentes.length > PLAN_MAX_DEPS[newPlan]
    : false;

  /* ───── render ───── */
  return (
    <div className="space-y-6">
      {/* ── top bar ── */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-3">
          <div className="relative w-full max-w-xs">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Buscar por nome, CPF ou email"
              value={search}
              onChange={e => { setSearch(e.target.value); setPage(1); }}
              className="h-9 pl-9"
            />
          </div>
          <Select value={statusFilter} onValueChange={v => { setStatusFilter(v); setPage(1); }}>
            <SelectTrigger className="h-9 w-[140px]"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="todos">Todos Status</SelectItem>
              <SelectItem value="ativo">Ativos</SelectItem>
              <SelectItem value="pendente">Pendentes</SelectItem>
              <SelectItem value="suspenso">Suspensos</SelectItem>
              <SelectItem value="cancelado">Cancelados</SelectItem>
            </SelectContent>
          </Select>
          <Select value={planoFilter} onValueChange={v => { setPlanoFilter(v); setPage(1); }}>
            <SelectTrigger className="h-9 w-[150px]"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="todos">Todos Planos</SelectItem>
              <SelectItem value="basic">Básico</SelectItem>
              <SelectItem value="intermediate">Intermediário</SelectItem>
              <SelectItem value="premium">Premium</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="flex items-center gap-3">
          <Badge variant="secondary" className="text-[13px]">{filtered.length} assinantes</Badge>
          <Button variant="outline" size="sm" onClick={exportCSV} className="gap-1.5">
            <Download className="h-3.5 w-3.5" /> Exportar CSV
          </Button>
        </div>
      </div>

      {/* ── table ── */}
      <Card className="overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="cursor-pointer select-none" onClick={() => toggleSort('nome')}>
                <span className="inline-flex items-center gap-1">Nome <ArrowUpDown className="h-3 w-3" /></span>
              </TableHead>
              <TableHead>CPF</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Plano</TableHead>
              <TableHead>Vidas</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="cursor-pointer select-none" onClick={() => toggleSort('mrr')}>
                <span className="inline-flex items-center gap-1">MRR <ArrowUpDown className="h-3 w-3" /></span>
              </TableHead>
              <TableHead className="cursor-pointer select-none" onClick={() => toggleSort('criadoEm')}>
                <span className="inline-flex items-center gap-1">Criado em <ArrowUpDown className="h-3 w-3" /></span>
              </TableHead>
              <TableHead className="text-right">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {paginated.length === 0 ? (
              <TableRow><TableCell colSpan={9} className="text-center py-12 text-muted-foreground">Nenhum assinante encontrado.</TableCell></TableRow>
            ) : paginated.map(a => {
              const st = STATUS_MAP[a.status] || STATUS_MAP.ativo;
              return (
                <TableRow key={a.id}>
                  <TableCell className="font-medium">{a.nome}</TableCell>
                  <TableCell className="tabular-nums text-muted-foreground">{maskCpf(a.cpf)}</TableCell>
                  <TableCell className="text-muted-foreground">{a.email}</TableCell>
                  <TableCell>{PLAN_LABELS[a.plano] || a.plano}</TableCell>
                  <TableCell>{1 + a.dependentes.length} vidas</TableCell>
                  <TableCell><Badge className={st.cls}>{st.label}</Badge></TableCell>
                  <TableCell className="tabular-nums">R$&nbsp;{a.mrr.toFixed(2).replace('.',',')}</TableCell>
                  <TableCell className="text-muted-foreground">{formatDate(a.criadoEm)}</TableCell>
                  <TableCell className="text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-8 w-8"><MoreHorizontal className="h-4 w-4" /></Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => openDrawer(a)}>Ver detalhes</DropdownMenuItem>
                        <DropdownMenuItem onClick={() => setDeactivateTarget(a)}>Desativar</DropdownMenuItem>
                        <DropdownMenuItem onClick={() => reactivate(a)}>Reativar</DropdownMenuItem>
                        <DropdownMenuItem onClick={() => { setChangePlanTarget(a); setNewPlan(a.plano); }}>Trocar plano</DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>

        {/* pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between border-t px-4 py-3">
            <span className="text-sm text-muted-foreground">Página {page} de {totalPages}</span>
            <div className="flex gap-1">
              <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}
      </Card>

      {/* ───── DRAWER ───── */}
      <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
        <SheetContent className="w-full sm:max-w-lg overflow-y-auto">
          {selected && (
            <>
              <SheetHeader>
                <SheetTitle className="text-lg">{selected.nome}</SheetTitle>
              </SheetHeader>

              <div className="mt-6 space-y-8">
                {/* Dados Pessoais */}
                <section>
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-sm font-semibold text-foreground flex items-center gap-2"><User className="h-4 w-4" /> Dados Pessoais</h3>
                    <Button variant="outline" size="sm" className="gap-1" onClick={() => toast.info('Edição em desenvolvimento')}>
                      <Edit className="h-3.5 w-3.5" /> Editar
                    </Button>
                  </div>
                  <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
                    <div><span className="text-muted-foreground">Nome</span><p className="font-medium">{selected.nome}</p></div>
                    <div><span className="text-muted-foreground">CPF</span><p className="font-medium tabular-nums">{selected.cpf}</p></div>
                    <div><span className="text-muted-foreground">Email</span><p className="font-medium">{selected.email}</p></div>
                    <div><span className="text-muted-foreground">Telefone</span><p className="font-medium">{selected.telefone}</p></div>
                    <div><span className="text-muted-foreground">Nascimento</span><p className="font-medium">{formatDate(selected.nascimento)}</p></div>
                    <div><span className="text-muted-foreground">Sexo</span><p className="font-medium">{selected.sexo === 'M' ? 'Masculino' : 'Feminino'}</p></div>
                    <div><span className="text-muted-foreground">Cadastro</span><p className="font-medium">{formatDate(selected.criadoEm)}</p></div>
                    <div><span className="text-muted-foreground">Atualizado</span><p className="font-medium">{formatDate(selected.atualizadoEm)}</p></div>
                  </div>
                </section>

                <Separator />

                {/* Assinatura */}
                <section>
                  <h3 className="text-sm font-semibold text-foreground flex items-center gap-2 mb-3"><CreditCard className="h-4 w-4" /> Assinatura</h3>
                  <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm mb-4">
                    <div><span className="text-muted-foreground">Plano</span><p className="font-medium">{PLAN_LABELS[selected.plano]} — R$&nbsp;{PLAN_PRICES[selected.plano].toFixed(2).replace('.',',')}/mês</p></div>
                    <div><span className="text-muted-foreground">Status</span><p><Badge className={STATUS_MAP[selected.status]?.cls}>{STATUS_MAP[selected.status]?.label}</Badge></p></div>
                    <div><span className="text-muted-foreground">Próxima cobrança</span><p className="font-medium">{formatDate(selected.proximaCobranca)}</p></div>
                    <div><span className="text-muted-foreground">Membro desde</span><p className="font-medium">{formatDate(selected.criadoEm)}</p></div>
                    {selected.cupom && <div><span className="text-muted-foreground">Cupom</span><p className="font-medium">{selected.cupom}</p></div>}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button size="sm" variant="outline" onClick={() => { setChangePlanTarget(selected); setNewPlan(selected.plano); }}>Trocar plano</Button>
                    {selected.status !== 'cancelado' && selected.status !== 'suspenso' && (
                      <Button size="sm" variant="destructive" onClick={() => setDeactivateTarget(selected)}>Cancelar</Button>
                    )}
                    {(selected.status === 'suspenso' || selected.status === 'cancelado') && (
                      <Button size="sm" variant="outline" onClick={() => { reactivate(selected); setDrawerOpen(false); }}>Reativar</Button>
                    )}
                  </div>
                </section>

                <Separator />

                {/* Dependentes */}
                <section>
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-sm font-semibold text-foreground flex items-center gap-2"><Users className="h-4 w-4" /> Dependentes ({selected.dependentes.length})</h3>
                    <Button size="sm" variant="outline" className="gap-1" onClick={() => toast.info('Adicionar dependente em desenvolvimento')}>
                      <Plus className="h-3.5 w-3.5" /> Adicionar
                    </Button>
                  </div>
                  {selected.dependentes.length === 0 ? (
                    <p className="text-sm text-muted-foreground">Nenhum dependente cadastrado.</p>
                  ) : (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="text-xs">Nome</TableHead>
                          <TableHead className="text-xs">CPF</TableHead>
                          <TableHead className="text-xs">Nasc.</TableHead>
                          <TableHead className="text-xs">Status</TableHead>
                          <TableHead className="text-xs text-right" />
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {selected.dependentes.map(dep => (
                          <TableRow key={dep.id}>
                            <TableCell className="text-sm py-2">{dep.nome}</TableCell>
                            <TableCell className="text-sm tabular-nums py-2">{dep.cpf}</TableCell>
                            <TableCell className="text-sm py-2">{formatDate(dep.nascimento)}</TableCell>
                            <TableCell className="py-2"><Badge className={STATUS_MAP[dep.status]?.cls || ''} >{STATUS_MAP[dep.status]?.label || dep.status}</Badge></TableCell>
                            <TableCell className="py-2 text-right">
                              <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => toast.info('Remoção em desenvolvimento')}>
                                <Trash2 className="h-3.5 w-3.5 text-destructive" />
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  )}
                </section>

                <Separator />

                {/* Pagamentos */}
                <section>
                  <h3 className="text-sm font-semibold text-foreground flex items-center gap-2 mb-3"><Receipt className="h-4 w-4" /> Pagamentos</h3>
                  {selected.pagamentos.length === 0 ? (
                    <p className="text-sm text-muted-foreground">Nenhum pagamento registrado.</p>
                  ) : (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="text-xs">Data</TableHead>
                          <TableHead className="text-xs">Valor</TableHead>
                          <TableHead className="text-xs">Método</TableHead>
                          <TableHead className="text-xs">Status</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {selected.pagamentos.slice(0,10).map(p => (
                          <TableRow key={p.id}>
                            <TableCell className="text-sm py-2">{formatDate(p.data)}</TableCell>
                            <TableCell className="text-sm tabular-nums py-2">R$&nbsp;{p.valor.toFixed(2).replace('.',',')}</TableCell>
                            <TableCell className="text-sm py-2">{p.metodo}</TableCell>
                            <TableCell className="py-2"><Badge className={PAG_STATUS[p.status]?.cls || ''}>{PAG_STATUS[p.status]?.label || p.status}</Badge></TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  )}
                </section>

                <Separator />

                {/* Timeline */}
                <section>
                  <h3 className="text-sm font-semibold text-foreground flex items-center gap-2 mb-4"><Clock className="h-4 w-4" /> Timeline</h3>
                  <ol className="relative border-l border-border ml-3 space-y-4">
                    {selected.timeline.map(evt => {
                      const Icon = TIMELINE_ICONS[evt.tipo] || Clock;
                      return (
                        <li key={evt.id} className="ml-6">
                          <span className="absolute -left-3 flex h-6 w-6 items-center justify-center rounded-full bg-muted ring-4 ring-background">
                            <Icon className="h-3 w-3 text-muted-foreground" />
                          </span>
                          <p className="text-sm font-medium">{evt.texto}</p>
                          <p className="text-xs text-muted-foreground">{formatDate(evt.data)} · {evt.autor}</p>
                        </li>
                      );
                    })}
                  </ol>
                </section>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>

      {/* ───── DEACTIVATE DIALOG ───── */}
      <AlertDialog open={!!deactivateTarget} onOpenChange={open => { if (!open) setDeactivateTarget(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Desativar assinante</AlertDialogTitle>
            <AlertDialogDescription>
              <strong>{deactivateTarget?.nome}</strong> e {deactivateTarget?.dependentes.length || 0} dependente(s) perdem acesso imediatamente.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="space-y-2">
            <Label className="text-sm">Motivo</Label>
            <Select value={deactivateReason} onValueChange={setDeactivateReason}>
              <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="inadimplencia">Inadimplência</SelectItem>
                <SelectItem value="solicitacao">Solicitação do titular</SelectItem>
                <SelectItem value="fraude">Fraude</SelectItem>
                <SelectItem value="outro">Outro</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDeactivate} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Desativar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* ───── CHANGE PLAN DIALOG ───── */}
      <Dialog open={!!changePlanTarget} onOpenChange={open => { if (!open) setChangePlanTarget(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Trocar plano — {changePlanTarget?.nome}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label className="text-sm">Novo plano</Label>
              <Select value={newPlan} onValueChange={setNewPlan}>
                <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="basic">Básico — R$ 29,90</SelectItem>
                  <SelectItem value="intermediate">Intermediário — R$ 49,90</SelectItem>
                  <SelectItem value="premium">Premium — R$ 79,90</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label className="text-sm">Quando aplicar</Label>
              <RadioGroup value={changePlanWhen} onValueChange={setChangePlanWhen}>
                <div className="flex items-center gap-2">
                  <RadioGroupItem value="imediato" id="imediato" />
                  <Label htmlFor="imediato" className="text-sm font-normal">Imediatamente</Label>
                </div>
                <div className="flex items-center gap-2">
                  <RadioGroupItem value="proximo_ciclo" id="proximo_ciclo" />
                  <Label htmlFor="proximo_ciclo" className="text-sm font-normal">Próximo ciclo de cobrança</Label>
                </div>
              </RadioGroup>
            </div>
            {downgradeWarning && (
              <div className="rounded-md border border-destructive/50 bg-destructive/10 p-3 text-sm text-destructive">
                <AlertTriangle className="inline h-4 w-4 mr-1 -mt-0.5" />
                Downgrade: o titular possui {changePlanTarget?.dependentes.length} dependentes, mas o plano {PLAN_LABELS[newPlan]} permite no máximo {PLAN_MAX_DEPS[newPlan]}.
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setChangePlanTarget(null)}>Cancelar</Button>
            <Button onClick={confirmChangePlan}>Confirmar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AssinantesDashboard;
