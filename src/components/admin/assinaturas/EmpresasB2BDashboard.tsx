import { useState, useMemo } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Separator } from "@/components/ui/separator";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AjustarVidasDialog } from "@/components/empresa/AjustarVidasDialog";
import { toast } from "sonner";
import {
  Search, Download, MoreHorizontal, Eye, Ban, RotateCcw, ChevronUp, ChevronDown,
  ChevronLeft, ChevronRight, Edit, CreditCard, Clock, UserPlus, AlertTriangle,
  Building2, Users, XCircle, CheckCircle, ArrowDownRight, ArrowUpRight, Info,
} from "lucide-react";

// ── Types ──
interface Colaborador {
  id: string; nome: string; cpf: string; status: "ativo" | "inativo"; criadoEm: string;
}
interface Pagamento {
  id: string; data: string; valor: number; metodo: string; status: "pago" | "pendente" | "falhou";
}
interface TimelineEvent {
  id: string; tipo: string; texto: string; data: string; autor: string;
}
interface EmpresaB2B {
  id: string; nomeFantasia: string; razaoSocial: string; cnpj: string; endereco: string;
  responsavel: { nome: string; email: string; telefone: string };
  plano: "Básico" | "Intermediário" | "Premium"; status: "ativa" | "pendente" | "suspensa" | "cancelada";
  vidasContratadas: number; vidasAtivas: number; mrr: number; precoVida: number;
  criadoEm: string; atualizadoEm: string;
  colaboradores: Colaborador[]; pagamentos: Pagamento[]; timeline: TimelineEvent[];
}

// ── Mock data ──
const mockEmpresas: EmpresaB2B[] = [
  {
    id: "1", nomeFantasia: "TechFlow Soluções", razaoSocial: "TechFlow Soluções em TI Ltda", cnpj: "12.345.678/0001-90", endereco: "Av. Paulista, 1000 - São Paulo/SP",
    responsavel: { nome: "Carlos Mendes", email: "carlos@techflow.com.br", telefone: "(11) 99876-5432" },
    plano: "Premium", status: "ativa", vidasContratadas: 20, vidasAtivas: 15, mrr: 1990, precoVida: 99.5, criadoEm: "2025-01-10", atualizadoEm: "2026-03-01",
    colaboradores: [
      { id: "c1", nome: "Ana Costa", cpf: "123.456.789-01", status: "ativo", criadoEm: "2025-01-15" },
      { id: "c2", nome: "Bruno Silva", cpf: "234.567.890-12", status: "ativo", criadoEm: "2025-01-15" },
      { id: "c3", nome: "Carla Oliveira", cpf: "345.678.901-23", status: "ativo", criadoEm: "2025-02-01" },
      { id: "c4", nome: "Diego Santos", cpf: "456.789.012-34", status: "inativo", criadoEm: "2025-02-10" },
    ],
    pagamentos: [
      { id: "p1", data: "2026-03-05", valor: 1990, metodo: "Cartão", status: "pago" },
      { id: "p2", data: "2026-02-05", valor: 1990, metodo: "Cartão", status: "pago" },
      { id: "p3", data: "2026-01-05", valor: 1592, metodo: "Boleto", status: "pago" },
    ],
    timeline: [
      { id: "t1", tipo: "pagamento_ok", texto: "Pagamento de R$ 1.990,00 confirmado", data: "2026-03-05", autor: "Sistema" },
      { id: "t2", tipo: "colaborador_add", texto: "Colaborador Diego Santos adicionado", data: "2025-02-10", autor: "Carlos Mendes" },
      { id: "t3", tipo: "plano_alterado", texto: "Plano alterado de Intermediário para Premium", data: "2025-02-01", autor: "Admin" },
      { id: "t4", tipo: "criacao", texto: "Empresa cadastrada via checkout B2B", data: "2025-01-10", autor: "Carlos Mendes" },
    ],
  },
  {
    id: "2", nomeFantasia: "Sabor & Arte", razaoSocial: "Sabor & Arte Alimentação Ltda", cnpj: "98.765.432/0001-10", endereco: "Rua das Flores, 250 - Curitiba/PR",
    responsavel: { nome: "Marina Lopes", email: "marina@saborarte.com", telefone: "(41) 98765-1234" },
    plano: "Básico", status: "ativa", vidasContratadas: 8, vidasAtivas: 6, mrr: 319.6, precoVida: 39.95, criadoEm: "2025-06-20", atualizadoEm: "2026-02-15",
    colaboradores: [
      { id: "c5", nome: "Felipe Ramos", cpf: "567.890.123-45", status: "ativo", criadoEm: "2025-06-25" },
      { id: "c6", nome: "Gabriela Nunes", cpf: "678.901.234-56", status: "ativo", criadoEm: "2025-07-01" },
    ],
    pagamentos: [
      { id: "p4", data: "2026-03-01", valor: 319.6, metodo: "Boleto", status: "pendente" },
      { id: "p5", data: "2026-02-01", valor: 319.6, metodo: "Boleto", status: "pago" },
    ],
    timeline: [
      { id: "t5", tipo: "pagamento_pendente", texto: "Pagamento de R$ 319,60 pendente", data: "2026-03-01", autor: "Sistema" },
      { id: "t6", tipo: "criacao", texto: "Empresa cadastrada via checkout B2B", data: "2025-06-20", autor: "Marina Lopes" },
    ],
  },
  {
    id: "3", nomeFantasia: "Construtora Horizonte", razaoSocial: "Horizonte Construções S.A.", cnpj: "11.222.333/0001-44", endereco: "Av. Brasil, 500 - Belo Horizonte/MG",
    responsavel: { nome: "Roberto Almeida", email: "roberto@horizonte.eng.br", telefone: "(31) 97654-3210" },
    plano: "Intermediário", status: "suspensa", vidasContratadas: 30, vidasAtivas: 28, mrr: 2097, precoVida: 69.9, criadoEm: "2024-11-05", atualizadoEm: "2026-02-20",
    colaboradores: [
      { id: "c7", nome: "Helena Martins", cpf: "789.012.345-67", status: "ativo", criadoEm: "2024-11-10" },
      { id: "c8", nome: "Igor Pereira", cpf: "890.123.456-78", status: "ativo", criadoEm: "2024-11-10" },
      { id: "c9", nome: "Julia Ferreira", cpf: "901.234.567-89", status: "inativo", criadoEm: "2025-01-05" },
    ],
    pagamentos: [
      { id: "p6", data: "2026-02-05", valor: 2097, metodo: "Cartão", status: "falhou" },
      { id: "p7", data: "2026-01-05", valor: 2097, metodo: "Cartão", status: "pago" },
    ],
    timeline: [
      { id: "t7", tipo: "suspensao", texto: "Empresa suspensa por inadimplência", data: "2026-02-20", autor: "Sistema" },
      { id: "t8", tipo: "pagamento_falha", texto: "Pagamento de R$ 2.097,00 falhou", data: "2026-02-05", autor: "Sistema" },
      { id: "t9", tipo: "criacao", texto: "Empresa cadastrada via checkout B2B", data: "2024-11-05", autor: "Roberto Almeida" },
    ],
  },
  {
    id: "4", nomeFantasia: "Clínica Viver Bem", razaoSocial: "Viver Bem Saúde Ltda", cnpj: "55.666.777/0001-88", endereco: "Rua da Saúde, 100 - Recife/PE",
    responsavel: { nome: "Dra. Patricia Lima", email: "patricia@viverbem.com", telefone: "(81) 99888-7766" },
    plano: "Premium", status: "ativa", vidasContratadas: 12, vidasAtivas: 12, mrr: 1194, precoVida: 99.5, criadoEm: "2025-03-15", atualizadoEm: "2026-03-10",
    colaboradores: [
      { id: "c10", nome: "Lucas Barbosa", cpf: "012.345.678-90", status: "ativo", criadoEm: "2025-03-20" },
    ],
    pagamentos: [
      { id: "p8", data: "2026-03-15", valor: 1194, metodo: "Cartão", status: "pago" },
    ],
    timeline: [
      { id: "t10", tipo: "pagamento_ok", texto: "Pagamento de R$ 1.194,00 confirmado", data: "2026-03-15", autor: "Sistema" },
      { id: "t11", tipo: "criacao", texto: "Empresa cadastrada via checkout B2B", data: "2025-03-15", autor: "Dra. Patricia Lima" },
    ],
  },
  {
    id: "5", nomeFantasia: "Agência Pulso", razaoSocial: "Pulso Comunicação Eireli", cnpj: "33.444.555/0001-22", endereco: "Rua Augusta, 2000 - São Paulo/SP",
    responsavel: { nome: "Thiago Reis", email: "thiago@agenciapulso.com", telefone: "(11) 91234-5678" },
    plano: "Básico", status: "cancelada", vidasContratadas: 5, vidasAtivas: 0, mrr: 0, precoVida: 39.95, criadoEm: "2025-08-01", atualizadoEm: "2026-01-15",
    colaboradores: [],
    pagamentos: [
      { id: "p9", data: "2025-12-01", valor: 199.75, metodo: "Cartão", status: "pago" },
    ],
    timeline: [
      { id: "t12", tipo: "cancelamento", texto: "Assinatura cancelada", data: "2026-01-15", autor: "Thiago Reis" },
      { id: "t13", tipo: "criacao", texto: "Empresa cadastrada via checkout B2B", data: "2025-08-01", autor: "Thiago Reis" },
    ],
  },
  {
    id: "6", nomeFantasia: "LogiTrans Express", razaoSocial: "LogiTrans Transportes Ltda", cnpj: "77.888.999/0001-55", endereco: "Rod. BR-101 km 42 - Florianópolis/SC",
    responsavel: { nome: "Fernanda Souza", email: "fernanda@logitrans.com.br", telefone: "(48) 99111-2233" },
    plano: "Intermediário", status: "pendente", vidasContratadas: 15, vidasAtivas: 0, mrr: 1048.5, precoVida: 69.9, criadoEm: "2026-03-18", atualizadoEm: "2026-03-18",
    colaboradores: [],
    pagamentos: [
      { id: "p10", data: "2026-03-18", valor: 1048.5, metodo: "Boleto", status: "pendente" },
    ],
    timeline: [
      { id: "t14", tipo: "criacao", texto: "Empresa cadastrada via checkout B2B", data: "2026-03-18", autor: "Fernanda Souza" },
    ],
  },
  {
    id: "7", nomeFantasia: "EduTech Academy", razaoSocial: "EduTech Ensino Digital S.A.", cnpj: "22.111.333/0001-77", endereco: "Rua do Conhecimento, 300 - Porto Alegre/RS",
    responsavel: { nome: "André Vieira", email: "andre@edutech.com.br", telefone: "(51) 98877-6655" },
    plano: "Premium", status: "ativa", vidasContratadas: 50, vidasAtivas: 43, mrr: 4975, precoVida: 99.5, criadoEm: "2024-09-01", atualizadoEm: "2026-03-05",
    colaboradores: [
      { id: "c11", nome: "Mariana Campos", cpf: "111.222.333-44", status: "ativo", criadoEm: "2024-09-05" },
      { id: "c12", nome: "Rafael Duarte", cpf: "222.333.444-55", status: "ativo", criadoEm: "2024-09-05" },
      { id: "c13", nome: "Vanessa Leal", cpf: "333.444.555-66", status: "inativo", criadoEm: "2025-01-10" },
    ],
    pagamentos: [
      { id: "p11", data: "2026-03-01", valor: 4975, metodo: "Cartão", status: "pago" },
      { id: "p12", data: "2026-02-01", valor: 4975, metodo: "Cartão", status: "pago" },
    ],
    timeline: [
      { id: "t15", tipo: "pagamento_ok", texto: "Pagamento de R$ 4.975,00 confirmado", data: "2026-03-01", autor: "Sistema" },
      { id: "t16", tipo: "colaborador_rem", texto: "Colaborador Vanessa Leal desativado", data: "2025-06-01", autor: "André Vieira" },
      { id: "t17", tipo: "criacao", texto: "Empresa cadastrada via checkout B2B", data: "2024-09-01", autor: "André Vieira" },
    ],
  },
];

const statusColors: Record<string, string> = {
  ativa: "bg-[#22C55E]/15 text-[#16A34A] border-[#22C55E]/30",
  pendente: "bg-[#F59E0B]/15 text-[#D97706] border-[#F59E0B]/30",
  suspensa: "bg-[#EF4444]/15 text-[#DC2626] border-[#EF4444]/30",
  cancelada: "bg-[#6B7280]/15 text-[#4B5563] border-[#6B7280]/30",
};

const pagStatusColors: Record<string, string> = {
  pago: "bg-[#22C55E]/15 text-[#16A34A] border-[#22C55E]/30",
  pendente: "bg-[#F59E0B]/15 text-[#D97706] border-[#F59E0B]/30",
  falhou: "bg-[#EF4444]/15 text-[#DC2626] border-[#EF4444]/30",
};

const statusLabel: Record<string, string> = { ativa: "Ativa", pendente: "Pendente", suspensa: "Suspensa", cancelada: "Cancelada" };
const pagStatusLabel: Record<string, string> = { pago: "Pago", pendente: "Pendente", falhou: "Falhou" };

function maskCnpj(c: string) { return c.replace(/^(\d{2})\.\d{3}\.\d{3}/, "$1.***.***"); }
function maskCpf(c: string) { return c.replace(/^(\d{3})\.\d{3}/, "$1.***"); }
function fmtCurrency(v: number) { return `R$ ${v.toFixed(2).replace(".", ",").replace(/\B(?=(\d{3})+(?!\d))/g, ".")}`; }
function fmtDate(d: string) { return new Date(d + "T12:00:00").toLocaleDateString("pt-BR"); }

const timelineIcons: Record<string, React.ReactNode> = {
  criacao: <Building2 className="h-3.5 w-3.5 text-sky-500" />,
  colaborador_add: <UserPlus className="h-3.5 w-3.5 text-emerald-500" />,
  colaborador_rem: <XCircle className="h-3.5 w-3.5 text-red-500" />,
  plano_alterado: <ArrowUpRight className="h-3.5 w-3.5 text-violet-500" />,
  pagamento_ok: <CheckCircle className="h-3.5 w-3.5 text-emerald-500" />,
  pagamento_falha: <AlertTriangle className="h-3.5 w-3.5 text-red-500" />,
  pagamento_pendente: <Clock className="h-3.5 w-3.5 text-amber-500" />,
  suspensao: <Ban className="h-3.5 w-3.5 text-red-500" />,
  reativacao: <RotateCcw className="h-3.5 w-3.5 text-emerald-500" />,
  cancelamento: <XCircle className="h-3.5 w-3.5 text-muted-foreground" />,
};

type SortKey = "nomeFantasia" | "mrr" | "criadoEm";
type SortDir = "asc" | "desc";

export default function EmpresasB2BDashboard() {
  const [empresas, setEmpresas] = useState<EmpresaB2B[]>(mockEmpresas);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("todos");
  const [sortKey, setSortKey] = useState<SortKey>("nomeFantasia");
  const [sortDir, setSortDir] = useState<SortDir>("asc");
  const [page, setPage] = useState(1);
  const perPage = 10;

  // Drawer
  const [selected, setSelected] = useState<EmpresaB2B | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [colabSearch, setColabSearch] = useState("");
  const [colabStatusFilter, setColabStatusFilter] = useState("todos");

  // Modals
  const [desativarOpen, setDesativarOpen] = useState(false);
  const [desativarTarget, setDesativarTarget] = useState<EmpresaB2B | null>(null);
  const [desativarMotivo, setDesativarMotivo] = useState("");

  const [trocarPlanoOpen, setTrocarPlanoOpen] = useState(false);
  const [trocarPlanoTarget, setTrocarPlanoTarget] = useState<EmpresaB2B | null>(null);
  const [novoPlano, setNovoPlano] = useState("");
  const [planoTiming, setPlanoTiming] = useState("imediato");

  const [ajustarVidasOpen, setAjustarVidasOpen] = useState(false);
  const [ajustarVidasTarget, setAjustarVidasTarget] = useState<EmpresaB2B | null>(null);

  // ── Filtering + sorting ──
  const filtered = useMemo(() => {
    let list = [...empresas];
    if (search) {
      const q = search.toLowerCase();
      list = list.filter(e =>
        e.nomeFantasia.toLowerCase().includes(q) ||
        e.cnpj.includes(q) ||
        e.responsavel.nome.toLowerCase().includes(q)
      );
    }
    if (statusFilter !== "todos") list = list.filter(e => e.status === statusFilter);
    list.sort((a, b) => {
      let cmp = 0;
      if (sortKey === "nomeFantasia") cmp = a.nomeFantasia.localeCompare(b.nomeFantasia);
      else if (sortKey === "mrr") cmp = a.mrr - b.mrr;
      else cmp = a.criadoEm.localeCompare(b.criadoEm);
      return sortDir === "asc" ? cmp : -cmp;
    });
    return list;
  }, [empresas, search, statusFilter, sortKey, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / perPage));
  const paginated = filtered.slice((page - 1) * perPage, page * perPage);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setSortDir(d => d === "asc" ? "desc" : "asc");
    else { setSortKey(key); setSortDir("asc"); }
  };
  const SortIcon = ({ k }: { k: SortKey }) =>
    sortKey === k ? (sortDir === "asc" ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />) : <ChevronDown className="h-3.5 w-3.5 opacity-30" />;

  // ── Actions ──
  const openDrawer = (e: EmpresaB2B) => { setSelected(e); setDrawerOpen(true); setColabSearch(""); setColabStatusFilter("todos"); };

  const handleDesativar = (e: EmpresaB2B) => { setDesativarTarget(e); setDesativarMotivo(""); setDesativarOpen(true); };
  const confirmDesativar = () => {
    if (!desativarTarget || !desativarMotivo) { toast.error("Selecione um motivo."); return; }
    setEmpresas(prev => prev.map(e => e.id === desativarTarget.id ? { ...e, status: "suspensa" as const } : e));
    if (selected?.id === desativarTarget.id) setSelected(prev => prev ? { ...prev, status: "suspensa" as const } : null);
    toast.success(`${desativarTarget.nomeFantasia} desativada.`);
    setDesativarOpen(false);
  };

  const handleReativar = (e: EmpresaB2B) => {
    setEmpresas(prev => prev.map(x => x.id === e.id ? { ...x, status: "ativa" as const } : x));
    if (selected?.id === e.id) setSelected(prev => prev ? { ...prev, status: "ativa" as const } : null);
    toast.success(`${e.nomeFantasia} reativada.`);
  };

  const openTrocarPlano = (e: EmpresaB2B) => { setTrocarPlanoTarget(e); setNovoPlano(e.plano); setPlanoTiming("imediato"); setTrocarPlanoOpen(true); };
  const confirmTrocarPlano = () => {
    if (!trocarPlanoTarget || novoPlano === trocarPlanoTarget.plano) return;
    toast.success(planoTiming === "imediato" ? "Plano alterado imediatamente." : "Alteração agendada para o próximo ciclo.");
    setTrocarPlanoOpen(false);
  };

  const openAjustarVidas = (e: EmpresaB2B) => { setAjustarVidasTarget(e); setAjustarVidasOpen(true); };

  // ── CSV ──
  const exportCSV = () => {
    const header = "Nome Fantasia;CNPJ;Plano;Vidas Ativas;Vidas Contratadas;MRR;Status;Responsável;Email;Criado em\n";
    const rows = filtered.map(e =>
      `${e.nomeFantasia};${e.cnpj};${e.plano};${e.vidasAtivas};${e.vidasContratadas};${e.mrr};${statusLabel[e.status]};${e.responsavel.nome};${e.responsavel.email};${fmtDate(e.criadoEm)}`
    ).join("\n");
    const blob = new Blob(["\uFEFF" + header + rows], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = "empresas-b2b.csv"; a.click();
    URL.revokeObjectURL(url);
    toast.success("CSV exportado.");
  };

  // ── Drawer helpers ──
  const filteredColabs = useMemo(() => {
    if (!selected) return [];
    let list = [...selected.colaboradores];
    if (colabSearch) { const q = colabSearch.toLowerCase(); list = list.filter(c => c.nome.toLowerCase().includes(q) || c.cpf.includes(colabSearch)); }
    if (colabStatusFilter !== "todos") list = list.filter(c => c.status === colabStatusFilter);
    return list;
  }, [selected, colabSearch, colabStatusFilter]);

  const planoOrder = { "Básico": 0, "Intermediário": 1, "Premium": 2 };
  const isDowngrade = trocarPlanoTarget ? (planoOrder[novoPlano as keyof typeof planoOrder] ?? 0) < (planoOrder[trocarPlanoTarget.plano] ?? 0) : false;

  return (
    <div className="space-y-6">
      {/* ── Top bar ── */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Buscar por nome, CNPJ ou responsável" value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} className="pl-9" />
          </div>
          <Select value={statusFilter} onValueChange={v => { setStatusFilter(v); setPage(1); }}>
            <SelectTrigger className="w-[160px]"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="todos">Todas</SelectItem>
              <SelectItem value="ativa">Ativas</SelectItem>
              <SelectItem value="pendente">Pendentes</SelectItem>
              <SelectItem value="suspensa">Suspensas</SelectItem>
              <SelectItem value="cancelada">Canceladas</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="outline" size="sm" onClick={exportCSV} className="gap-1.5"><Download className="h-4 w-4" /> Exportar CSV</Button>
          <Badge variant="secondary" className="text-xs whitespace-nowrap">{filtered.length} empresa{filtered.length !== 1 ? "s" : ""}</Badge>
        </div>
      </div>

      {/* ── Table ── */}
      <div className="rounded-lg border border-border/40 bg-card shadow-sm">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="cursor-pointer select-none" onClick={() => toggleSort("nomeFantasia")}>
                <span className="inline-flex items-center gap-1">Nome Fantasia <SortIcon k="nomeFantasia" /></span>
              </TableHead>
              <TableHead>CNPJ</TableHead>
              <TableHead>Plano</TableHead>
              <TableHead>Vidas</TableHead>
              <TableHead className="cursor-pointer select-none" onClick={() => toggleSort("mrr")}>
                <span className="inline-flex items-center gap-1">MRR <SortIcon k="mrr" /></span>
              </TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Responsável</TableHead>
              <TableHead className="cursor-pointer select-none" onClick={() => toggleSort("criadoEm")}>
                <span className="inline-flex items-center gap-1">Criado em <SortIcon k="criadoEm" /></span>
              </TableHead>
              <TableHead className="w-[60px]" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {paginated.length === 0 ? (
              <TableRow><TableCell colSpan={9} className="text-center py-12 text-muted-foreground">Nenhuma empresa encontrada.</TableCell></TableRow>
            ) : paginated.map(e => (
              <TableRow key={e.id}>
                <TableCell className="font-medium">{e.nomeFantasia}</TableCell>
                <TableCell className="font-mono text-xs text-muted-foreground">{maskCnpj(e.cnpj)}</TableCell>
                <TableCell>{e.plano}</TableCell>
                <TableCell className="tabular-nums">{e.vidasAtivas}/{e.vidasContratadas}</TableCell>
                <TableCell className="tabular-nums">{fmtCurrency(e.mrr)}</TableCell>
                <TableCell><Badge variant="outline" className={statusColors[e.status]}>{statusLabel[e.status]}</Badge></TableCell>
                <TableCell className="text-sm">{e.responsavel.nome}</TableCell>
                <TableCell className="text-sm text-muted-foreground">{fmtDate(e.criadoEm)}</TableCell>
                <TableCell>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" className="h-8 w-8"><MoreHorizontal className="h-4 w-4" /></Button></DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => openDrawer(e)}><Eye className="h-4 w-4 mr-2" /> Ver detalhes</DropdownMenuItem>
                      {e.status !== "suspensa" && e.status !== "cancelada" && (
                        <DropdownMenuItem onClick={() => handleDesativar(e)} className="text-destructive"><Ban className="h-4 w-4 mr-2" /> Desativar</DropdownMenuItem>
                      )}
                      {(e.status === "suspensa" || e.status === "cancelada") && (
                        <DropdownMenuItem onClick={() => handleReativar(e)}><RotateCcw className="h-4 w-4 mr-2" /> Reativar</DropdownMenuItem>
                      )}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        {totalPages > 1 && (
          <div className="flex items-center justify-between border-t px-4 py-3">
            <span className="text-sm text-muted-foreground">Página {page} de {totalPages}</span>
            <div className="flex gap-1.5">
              <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}><ChevronLeft className="h-4 w-4" /></Button>
              <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}><ChevronRight className="h-4 w-4" /></Button>
            </div>
          </div>
        )}
      </div>

      {/* ── Drawer ── */}
      <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
        <SheetContent className="w-full sm:max-w-lg overflow-y-auto">
          {selected && (
            <>
              <SheetHeader className="pb-4">
                <SheetTitle>{selected.nomeFantasia}</SheetTitle>
                <SheetDescription>Self-service B2B · CNPJ {selected.cnpj}</SheetDescription>
              </SheetHeader>

              {/* Dados */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-foreground">Dados da Empresa</h3>
                  <Button variant="ghost" size="sm" onClick={() => toast.info("Edição em breve.")} className="gap-1 h-7 text-xs"><Edit className="h-3 w-3" /> Editar</Button>
                </div>
                <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
                  <div><span className="text-muted-foreground">Razão Social</span><p className="font-medium">{selected.razaoSocial}</p></div>
                  <div><span className="text-muted-foreground">CNPJ</span><p className="font-medium font-mono">{selected.cnpj}</p></div>
                  <div className="col-span-2"><span className="text-muted-foreground">Endereço</span><p className="font-medium">{selected.endereco}</p></div>
                  <div><span className="text-muted-foreground">Responsável</span><p className="font-medium">{selected.responsavel.nome}</p></div>
                  <div><span className="text-muted-foreground">Email</span><p className="font-medium">{selected.responsavel.email}</p></div>
                  <div><span className="text-muted-foreground">Telefone</span><p className="font-medium">{selected.responsavel.telefone}</p></div>
                </div>
              </div>

              <Separator className="my-5" />

              {/* Assinatura */}
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-foreground">Assinatura</h3>
                <div className="grid grid-cols-3 gap-3">
                  <div className="rounded-lg border p-3 text-center"><p className="text-xs text-muted-foreground">Contratadas</p><p className="text-lg font-bold">{selected.vidasContratadas}</p></div>
                  <div className="rounded-lg border p-3 text-center"><p className="text-xs text-muted-foreground">Ativas</p><p className="text-lg font-bold">{selected.vidasAtivas}</p></div>
                  <div className="rounded-lg border p-3 text-center"><p className="text-xs text-muted-foreground">Disponíveis</p><p className="text-lg font-bold">{selected.vidasContratadas - selected.vidasAtivas}</p></div>
                </div>
                <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
                  <div><span className="text-muted-foreground">Plano</span><p className="font-medium">{selected.plano}</p></div>
                  <div><span className="text-muted-foreground">MRR</span><p className="font-medium">{fmtCurrency(selected.mrr)}/mês</p></div>
                  <div><span className="text-muted-foreground">Status</span><p><Badge variant="outline" className={statusColors[selected.status]}>{statusLabel[selected.status]}</Badge></p></div>
                </div>
                <div className="flex flex-wrap gap-2 pt-1">
                  <Button size="sm" variant="outline" onClick={() => openAjustarVidas(selected)} className="gap-1"><Users className="h-3.5 w-3.5" /> Ajustar vidas</Button>
                  <Button size="sm" variant="outline" onClick={() => openTrocarPlano(selected)} className="gap-1"><ArrowUpRight className="h-3.5 w-3.5" /> Trocar plano</Button>
                  {selected.status !== "suspensa" && selected.status !== "cancelada" && (
                    <Button size="sm" variant="outline" onClick={() => handleDesativar(selected)} className="gap-1 text-destructive border-destructive/30 hover:bg-destructive/10"><Ban className="h-3.5 w-3.5" /> Desativar</Button>
                  )}
                  {(selected.status === "suspensa" || selected.status === "cancelada") && (
                    <Button size="sm" variant="outline" onClick={() => handleReativar(selected)} className="gap-1"><RotateCcw className="h-3.5 w-3.5" /> Reativar</Button>
                  )}
                </div>
              </div>

              <Separator className="my-5" />

              {/* Colaboradores */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-foreground">Colaboradores</h3>
                  <Badge variant="secondary" className="text-xs">{filteredColabs.length} de {selected.colaboradores.length}</Badge>
                </div>
                {selected.colaboradores.length > 0 && (
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                      <Input placeholder="Buscar colaborador..." value={colabSearch} onChange={e => setColabSearch(e.target.value)} className="pl-8 h-8 text-xs" />
                    </div>
                    <Select value={colabStatusFilter} onValueChange={setColabStatusFilter}>
                      <SelectTrigger className="w-[110px] h-8 text-xs"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="todos">Todos</SelectItem>
                        <SelectItem value="ativo">Ativos</SelectItem>
                        <SelectItem value="inativo">Inativos</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                )}
                {filteredColabs.length > 0 ? (
                  <div className="rounded-md border">
                    <Table>
                      <TableHeader><TableRow>
                        <TableHead className="text-xs h-8">Nome</TableHead>
                        <TableHead className="text-xs h-8">CPF</TableHead>
                        <TableHead className="text-xs h-8">Status</TableHead>
                        <TableHead className="text-xs h-8">Data</TableHead>
                        <TableHead className="text-xs h-8 w-[60px]" />
                      </TableRow></TableHeader>
                      <TableBody>
                        {filteredColabs.map(c => (
                          <TableRow key={c.id}>
                            <TableCell className="py-2 text-xs">{c.nome}</TableCell>
                            <TableCell className="py-2 text-xs font-mono text-muted-foreground">{maskCpf(c.cpf)}</TableCell>
                            <TableCell className="py-2"><Badge variant="outline" className={`text-[10px] ${c.status === "ativo" ? statusColors.ativa : statusColors.cancelada}`}>{c.status === "ativo" ? "Ativo" : "Inativo"}</Badge></TableCell>
                            <TableCell className="py-2 text-xs text-muted-foreground">{fmtDate(c.criadoEm)}</TableCell>
                            <TableCell className="py-2">
                              {c.status === "ativo" && <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => toast.success(`${c.nome} desativado.`)}><Ban className="h-3 w-3 text-muted-foreground" /></Button>}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground py-4 text-center">Nenhum colaborador cadastrado.</p>
                )}
              </div>

              <Separator className="my-5" />

              {/* Pagamentos */}
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-foreground">Pagamentos</h3>
                {selected.pagamentos.length > 0 ? (
                  <div className="rounded-md border">
                    <Table>
                      <TableHeader><TableRow>
                        <TableHead className="text-xs h-8">Data</TableHead>
                        <TableHead className="text-xs h-8">Valor</TableHead>
                        <TableHead className="text-xs h-8">Método</TableHead>
                        <TableHead className="text-xs h-8">Status</TableHead>
                      </TableRow></TableHeader>
                      <TableBody>
                        {selected.pagamentos.slice(0, 10).map(p => (
                          <TableRow key={p.id}>
                            <TableCell className="py-2 text-xs">{fmtDate(p.data)}</TableCell>
                            <TableCell className="py-2 text-xs tabular-nums">{fmtCurrency(p.valor)}</TableCell>
                            <TableCell className="py-2 text-xs">{p.metodo}</TableCell>
                            <TableCell className="py-2"><Badge variant="outline" className={`text-[10px] ${pagStatusColors[p.status]}`}>{pagStatusLabel[p.status]}</Badge></TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground py-4 text-center">Nenhum pagamento registrado.</p>
                )}
              </div>

              <Separator className="my-5" />

              {/* Timeline */}
              <div className="space-y-3 pb-6">
                <h3 className="text-sm font-semibold text-foreground">Timeline</h3>
                <div className="relative pl-5 space-y-4">
                  <div className="absolute left-[7px] top-1 bottom-1 w-px bg-border" />
                  {selected.timeline.map(ev => (
                    <div key={ev.id} className="relative flex items-start gap-3">
                      <div className="absolute -left-5 top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-background border border-border">
                        {timelineIcons[ev.tipo] || <Info className="h-3 w-3 text-muted-foreground" />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs leading-relaxed">{ev.texto}</p>
                        <p className="text-[10px] text-muted-foreground">{fmtDate(ev.data)} · {ev.autor}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>

      {/* ── AlertDialog Desativar ── */}
      <AlertDialog open={desativarOpen} onOpenChange={setDesativarOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Desativar {desativarTarget?.nomeFantasia}?</AlertDialogTitle>
            <AlertDialogDescription>
              {desativarTarget?.nomeFantasia} e {desativarTarget?.vidasAtivas} colaborador(es) perdem acesso imediatamente.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="py-2">
            <Label className="text-sm">Motivo</Label>
            <Select value={desativarMotivo} onValueChange={setDesativarMotivo}>
              <SelectTrigger className="mt-1.5"><SelectValue placeholder="Selecione o motivo" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="inadimplencia">Inadimplência</SelectItem>
                <SelectItem value="solicitacao">Solicitação</SelectItem>
                <SelectItem value="fraude">Fraude</SelectItem>
                <SelectItem value="outro">Outro</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDesativar} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Desativar</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* ── Dialog Trocar Plano ── */}
      <Dialog open={trocarPlanoOpen} onOpenChange={setTrocarPlanoOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Trocar Plano</DialogTitle>
            <DialogDescription>Plano atual: {trocarPlanoTarget?.plano}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div>
              <Label>Novo plano</Label>
              <Select value={novoPlano} onValueChange={setNovoPlano}>
                <SelectTrigger className="mt-1.5"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="Básico">Básico</SelectItem>
                  <SelectItem value="Intermediário">Intermediário</SelectItem>
                  <SelectItem value="Premium">Premium</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <RadioGroup value={planoTiming} onValueChange={setPlanoTiming} className="gap-3">
              <div className="flex items-center gap-2"><RadioGroupItem value="imediato" id="tp-imediato" /><Label htmlFor="tp-imediato">Imediatamente</Label></div>
              <div className="flex items-center gap-2"><RadioGroupItem value="proximo" id="tp-proximo" /><Label htmlFor="tp-proximo">Próximo ciclo</Label></div>
            </RadioGroup>
            {isDowngrade && (
              <Alert className="border-amber-200 bg-amber-50 text-amber-900">
                <AlertTriangle className="h-4 w-4 text-amber-600" />
                <AlertDescription>Downgrade detectado. Verifique se o número de colaboradores ativos é compatível com o novo plano.</AlertDescription>
              </Alert>
            )}
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setTrocarPlanoOpen(false)}>Cancelar</Button>
            <Button onClick={confirmTrocarPlano} disabled={novoPlano === trocarPlanoTarget?.plano}>Confirmar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── AjustarVidasDialog (reuse) ── */}
      {ajustarVidasTarget && (
        <AjustarVidasDialog
          open={ajustarVidasOpen}
          onOpenChange={setAjustarVidasOpen}
          contratadas={ajustarVidasTarget.vidasContratadas}
          ativas={ajustarVidasTarget.vidasAtivas}
          precoVida={ajustarVidasTarget.precoVida}
        />
      )}
    </div>
  );
}
