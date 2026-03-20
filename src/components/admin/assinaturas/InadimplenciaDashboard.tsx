import { useState, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { toast } from 'sonner';
import { MoreHorizontal, AlertTriangle, Ban, CheckCircle2, Download } from 'lucide-react';
import { format } from 'date-fns';

interface Inadimplente {
  id: string;
  nome: string;
  tipo: 'PF' | 'PJ';
  plano: string;
  valor: number;
  diasAtraso: number;
  ultimaTentativa: string;
  status: 'Pendente' | 'Suspenso' | 'Cancelado' | 'Recuperado';
}

const computeProximaAcao = (dias: number, status: string) => {
  if (status === 'Cancelado' || status === 'Recuperado') return '—';
  if (dias <= 3) return 'Retentativa';
  if (dias <= 7) return 'Notificar';
  if (dias <= 10) return 'Alerta';
  if (dias <= 30) return 'Suspender';
  return 'Cancelar';
};

const acaoBadgeClass = (acao: string) => {
  switch (acao) {
    case 'Retentativa': return 'bg-sky-100 text-sky-700 dark:bg-sky-950 dark:text-sky-400 border-0';
    case 'Notificar': return 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-400 border-0';
    case 'Alerta': return 'bg-orange-100 text-orange-700 dark:bg-orange-950 dark:text-orange-400 border-0';
    case 'Suspender': return 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-400 border-0';
    case 'Cancelar': return 'bg-red-200 text-red-800 dark:bg-red-900 dark:text-red-300 border-0';
    default: return 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400 border-0';
  }
};

const statusBadgeClass = (s: string) => {
  switch (s) {
    case 'Pendente': return 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-400 border-0';
    case 'Suspenso': return 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-400 border-0';
    case 'Cancelado': return 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400 border-0';
    case 'Recuperado': return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400 border-0';
    default: return '';
  }
};

const mockData: Inadimplente[] = [
  { id: '1', nome: 'Marcela Ribeiro', tipo: 'PF', plano: 'Intermediário', valor: 89.90, diasAtraso: 2, ultimaTentativa: '2026-03-18', status: 'Pendente' },
  { id: '2', nome: 'Tech Solutions Ltda', tipo: 'PJ', plano: 'Premium', valor: 2490, diasAtraso: 5, ultimaTentativa: '2026-03-15', status: 'Pendente' },
  { id: '3', nome: 'Carlos Eduardo', tipo: 'PF', plano: 'Básico', valor: 49.90, diasAtraso: 8, ultimaTentativa: '2026-03-12', status: 'Pendente' },
  { id: '4', nome: 'Innova Corp ME', tipo: 'PJ', plano: 'Intermediário', valor: 1790, diasAtraso: 12, ultimaTentativa: '2026-03-08', status: 'Suspenso' },
  { id: '5', nome: 'Juliana Costa', tipo: 'PF', plano: 'Premium', valor: 149.90, diasAtraso: 3, ultimaTentativa: '2026-03-17', status: 'Pendente' },
  { id: '6', nome: 'Global Serviços SA', tipo: 'PJ', plano: 'Premium', valor: 4980, diasAtraso: 35, ultimaTentativa: '2026-02-13', status: 'Cancelado' },
  { id: '7', nome: 'Roberto Almeida', tipo: 'PF', plano: 'Básico', valor: 49.90, diasAtraso: 15, ultimaTentativa: '2026-03-05', status: 'Suspenso' },
  { id: '8', nome: 'Delta Engenharia', tipo: 'PJ', plano: 'Intermediário', valor: 1290, diasAtraso: 7, ultimaTentativa: '2026-03-13', status: 'Pendente' },
  { id: '9', nome: 'Ana Paula Santos', tipo: 'PF', plano: 'Intermediário', valor: 89.90, diasAtraso: 1, ultimaTentativa: '2026-03-19', status: 'Pendente' },
  { id: '10', nome: 'Solaris Comércio', tipo: 'PJ', plano: 'Básico', valor: 690, diasAtraso: 22, ultimaTentativa: '2026-02-26', status: 'Suspenso' },
  { id: '11', nome: 'Fernando Gomes', tipo: 'PF', plano: 'Premium', valor: 149.90, diasAtraso: 45, ultimaTentativa: '2026-02-03', status: 'Cancelado' },
  { id: '12', nome: 'Vitória Consultoria', tipo: 'PJ', plano: 'Premium', valor: 3480, diasAtraso: 0, ultimaTentativa: '2026-03-20', status: 'Recuperado' },
];

const diasRanges: Record<string, [number, number]> = {
  '1-3': [1, 3],
  '4-7': [4, 7],
  '8-10': [8, 10],
  '11-30': [11, 30],
  '30+': [31, 9999],
};

const InadimplenciaDashboard = () => {
  const [data, setData] = useState<Inadimplente[]>(mockData);
  const [search, setSearch] = useState('');
  const [filterTipo, setFilterTipo] = useState('Todos');
  const [filterSituacao, setFilterSituacao] = useState('Todos');
  const [filterDias, setFilterDias] = useState('Todos');
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const filtered = useMemo(() => {
    return data.filter(d => {
      if (search && !d.nome.toLowerCase().includes(search.toLowerCase())) return false;
      if (filterTipo !== 'Todos' && d.tipo !== filterTipo) return false;
      if (filterSituacao !== 'Todos' && d.status !== filterSituacao) return false;
      if (filterDias !== 'Todos') {
        const [min, max] = diasRanges[filterDias] || [0, 9999];
        if (d.diasAtraso < min || d.diasAtraso > max) return false;
      }
      return true;
    });
  }, [data, search, filterTipo, filterSituacao, filterDias]);

  // KPIs
  const pendentes = data.filter(d => d.status === 'Pendente');
  const suspensos = data.filter(d => d.status === 'Suspenso');
  const recuperados = data.filter(d => d.status === 'Recuperado');
  const sumVal = (arr: Inadimplente[]) => arr.reduce((s, d) => s + d.valor, 0);

  const toggleSelect = (id: string) => {
    setSelected(prev => {
      const n = new Set(prev);
      n.has(id) ? n.delete(id) : n.add(id);
      return n;
    });
  };

  const toggleAll = () => {
    if (selected.size === filtered.length) setSelected(new Set());
    else setSelected(new Set(filtered.map(d => d.id)));
  };

  const handleAction = (id: string, action: string) => {
    const item = data.find(d => d.id === id);
    if (!item) return;
    if (action === 'suspender') {
      setData(prev => prev.map(d => d.id === id ? { ...d, status: 'Suspenso' as const } : d));
      toast.success(`${item.nome} suspenso.`);
    } else if (action === 'reativar') {
      setData(prev => prev.map(d => d.id === id ? { ...d, status: 'Pendente' as const, diasAtraso: 0 } : d));
      toast.success(`${item.nome} reativado.`);
    } else if (action === 'cancelar') {
      setData(prev => prev.map(d => d.id === id ? { ...d, status: 'Cancelado' as const } : d));
      toast.success(`${item.nome} cancelado.`);
    } else {
      toast.success(`Ação "${action}" executada para ${item.nome}.`);
    }
  };

  const bulkAction = (action: string) => {
    const count = selected.size;
    if (action === 'suspender') {
      setData(prev => prev.map(d => selected.has(d.id) ? { ...d, status: 'Suspenso' as const } : d));
    }
    toast.success(`${action === 'suspender' ? 'Suspensão' : action === 'notificar' ? 'Notificação' : 'Exportação'} aplicada a ${count} registros.`);
    setSelected(new Set());
  };

  const fmtCurrency = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const fmtDate = (d: string) => { try { return format(new Date(d + 'T12:00:00'), 'dd/MM/yyyy'); } catch { return d; } };

  return (
    <div className="space-y-6">
      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="border-amber-200 dark:border-amber-800">
          <CardContent className="flex items-center gap-4 p-5">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-amber-100 dark:bg-amber-950">
              <AlertTriangle className="h-5 w-5 text-amber-600 dark:text-amber-400" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Pendentes</p>
              <p className="text-2xl font-semibold tabular-nums">{pendentes.length}</p>
              <p className="text-xs text-amber-600 dark:text-amber-400">{fmtCurrency(sumVal(pendentes))} em risco</p>
            </div>
          </CardContent>
        </Card>
        <Card className="border-red-200 dark:border-red-800">
          <CardContent className="flex items-center gap-4 p-5">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-red-100 dark:bg-red-950">
              <Ban className="h-5 w-5 text-red-600 dark:text-red-400" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Suspensos</p>
              <p className="text-2xl font-semibold tabular-nums">{suspensos.length}</p>
              <p className="text-xs text-red-600 dark:text-red-400">{fmtCurrency(sumVal(suspensos))}</p>
            </div>
          </CardContent>
        </Card>
        <Card className="border-emerald-200 dark:border-emerald-800">
          <CardContent className="flex items-center gap-4 p-5">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-950">
              <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Recuperados</p>
              <p className="text-2xl font-semibold tabular-nums">{recuperados.length}</p>
              <p className="text-xs text-emerald-600 dark:text-emerald-400">{fmtCurrency(sumVal(recuperados))}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
        <Input placeholder="Buscar por nome..." value={search} onChange={e => setSearch(e.target.value)} className="max-w-xs" />
        <Select value={filterTipo} onValueChange={setFilterTipo}>
          <SelectTrigger className="w-32"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="Todos">Tipo: Todos</SelectItem>
            <SelectItem value="PF">PF</SelectItem>
            <SelectItem value="PJ">PJ</SelectItem>
          </SelectContent>
        </Select>
        <Select value={filterSituacao} onValueChange={setFilterSituacao}>
          <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="Todos">Situação: Todas</SelectItem>
            <SelectItem value="Pendente">Pendente</SelectItem>
            <SelectItem value="Suspenso">Suspenso</SelectItem>
            <SelectItem value="Cancelado">Cancelado</SelectItem>
          </SelectContent>
        </Select>
        <Select value={filterDias} onValueChange={setFilterDias}>
          <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="Todos">Dias: Todos</SelectItem>
            <SelectItem value="1-3">1–3 dias</SelectItem>
            <SelectItem value="4-7">4–7 dias</SelectItem>
            <SelectItem value="8-10">8–10 dias</SelectItem>
            <SelectItem value="11-30">11–30 dias</SelectItem>
            <SelectItem value="30+">30+ dias</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Bulk action bar */}
      {selected.size > 0 && (
        <div className="flex items-center gap-3 rounded-lg border border-primary/20 bg-primary/5 p-3">
          <span className="text-sm font-medium">{selected.size} selecionado{selected.size > 1 ? 's' : ''}</span>
          <Button size="sm" variant="destructive" onClick={() => bulkAction('suspender')}>Suspender selecionados</Button>
          <Button size="sm" variant="outline" onClick={() => bulkAction('notificar')}>Notificar</Button>
          <Button size="sm" variant="outline" onClick={() => bulkAction('exportar')} className="gap-1.5">
            <Download className="h-3.5 w-3.5" /> Exportar
          </Button>
        </div>
      )}

      {/* Table */}
      <div className="rounded-lg border border-border/40 bg-card shadow-sm">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-10">
                <Checkbox
                  checked={filtered.length > 0 && selected.size === filtered.length}
                  onCheckedChange={toggleAll}
                />
              </TableHead>
              <TableHead>Nome</TableHead>
              <TableHead>Tipo</TableHead>
              <TableHead>Plano</TableHead>
              <TableHead>Valor</TableHead>
              <TableHead>Dias atraso</TableHead>
              <TableHead>Última tentativa</TableHead>
              <TableHead>Próxima ação</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow><TableCell colSpan={10} className="text-center text-muted-foreground py-8">Nenhum registro encontrado.</TableCell></TableRow>
            ) : filtered.map(d => {
              const proxAcao = computeProximaAcao(d.diasAtraso, d.status);
              return (
                <TableRow key={d.id} data-state={selected.has(d.id) ? 'selected' : undefined}>
                  <TableCell>
                    <Checkbox checked={selected.has(d.id)} onCheckedChange={() => toggleSelect(d.id)} />
                  </TableCell>
                  <TableCell className="font-medium">{d.nome}</TableCell>
                  <TableCell><Badge variant="outline" className="text-xs">{d.tipo}</Badge></TableCell>
                  <TableCell className="text-sm">{d.plano}</TableCell>
                  <TableCell className="tabular-nums">{fmtCurrency(d.valor)}</TableCell>
                  <TableCell>
                    <span className={`tabular-nums font-medium ${d.diasAtraso > 10 ? 'text-red-600 dark:text-red-400' : d.diasAtraso > 3 ? 'text-amber-600 dark:text-amber-400' : 'text-foreground'}`}>
                      {d.diasAtraso}
                    </span>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">{fmtDate(d.ultimaTentativa)}</TableCell>
                  <TableCell><Badge className={acaoBadgeClass(proxAcao)}>{proxAcao}</Badge></TableCell>
                  <TableCell><Badge className={statusBadgeClass(d.status)}>{d.status}</Badge></TableCell>
                  <TableCell className="text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-8 w-8"><MoreHorizontal className="h-4 w-4" /></Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => handleAction(d.id, 'cobrança')}>Tentar cobrança</DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleAction(d.id, 'suspender')}>Suspender</DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleAction(d.id, 'reativar')}>Reativar</DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleAction(d.id, 'cancelar')} className="text-destructive">Cancelar</DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleAction(d.id, 'notificação')}>Enviar notificação</DropdownMenuItem>
                        <DropdownMenuItem onClick={() => toast.info(`Detalhes de ${d.nome}`)}>Ver detalhes</DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
    </div>
  );
};

export default InadimplenciaDashboard;
