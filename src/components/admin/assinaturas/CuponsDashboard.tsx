import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Checkbox } from '@/components/ui/checkbox';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { toast } from 'sonner';
import { Plus, MoreHorizontal, Pencil, ToggleLeft, Trash2 } from 'lucide-react';
import { format } from 'date-fns';

interface Cupom {
  id: string;
  codigo: string;
  tipo: '%' | 'R$';
  valor: number;
  planos: string[];
  duracao: 'primeiro_mes' | 'recorrente' | 'permanente';
  duracaoMeses: number;
  limiteUsos: number;
  usosAtuais: number;
  validadeInicio: string;
  validadeFim: string;
  ativo: boolean;
}

const planosOptions = ['Básico', 'Intermediário', 'Premium'];

const initialCupons: Cupom[] = [
  { id: '1', codigo: 'WELCOME20', tipo: '%', valor: 20, planos: ['Básico', 'Intermediário', 'Premium'], duracao: 'primeiro_mes', duracaoMeses: 0, limiteUsos: 0, usosAtuais: 47, validadeInicio: '2025-01-01', validadeFim: '2025-12-31', ativo: true },
  { id: '2', codigo: 'EMPRESA50', tipo: 'R$', valor: 50, planos: ['Premium'], duracao: 'recorrente', duracaoMeses: 3, limiteUsos: 100, usosAtuais: 23, validadeInicio: '2025-03-01', validadeFim: '2025-06-30', ativo: true },
  { id: '3', codigo: 'SAUDE10', tipo: '%', valor: 10, planos: ['Básico', 'Intermediário'], duracao: 'permanente', duracaoMeses: 0, limiteUsos: 500, usosAtuais: 312, validadeInicio: '2025-01-15', validadeFim: '2025-07-15', ativo: true },
  { id: '4', codigo: 'BLACK30', tipo: '%', valor: 30, planos: ['Básico', 'Intermediário', 'Premium'], duracao: 'primeiro_mes', duracaoMeses: 0, limiteUsos: 200, usosAtuais: 200, validadeInicio: '2024-11-20', validadeFim: '2024-11-30', ativo: false },
  { id: '5', codigo: 'PARCEIRO15', tipo: '%', valor: 15, planos: ['Intermediário', 'Premium'], duracao: 'recorrente', duracaoMeses: 6, limiteUsos: 50, usosAtuais: 8, validadeInicio: '2025-02-01', validadeFim: '2025-08-01', ativo: true },
  { id: '6', codigo: 'FIXO25', tipo: 'R$', valor: 25, planos: ['Básico'], duracao: 'primeiro_mes', duracaoMeses: 0, limiteUsos: 0, usosAtuais: 134, validadeInicio: '2025-01-01', validadeFim: '2026-01-01', ativo: true },
  { id: '7', codigo: 'VERÃO40', tipo: '%', valor: 40, planos: ['Premium'], duracao: 'primeiro_mes', duracaoMeses: 0, limiteUsos: 30, usosAtuais: 30, validadeInicio: '2024-12-01', validadeFim: '2025-02-28', ativo: false },
  { id: '8', codigo: 'TRIAL100', tipo: '%', valor: 100, planos: ['Básico'], duracao: 'primeiro_mes', duracaoMeses: 0, limiteUsos: 10, usosAtuais: 3, validadeInicio: '2025-03-01', validadeFim: '2025-04-01', ativo: true },
];

const emptyForm = (): Omit<Cupom, 'id' | 'usosAtuais'> => ({
  codigo: '',
  tipo: '%',
  valor: 0,
  planos: [],
  duracao: 'primeiro_mes',
  duracaoMeses: 1,
  limiteUsos: 0,
  validadeInicio: '',
  validadeFim: '',
  ativo: true,
});

const CuponsDashboard = () => {
  const [cupons, setCupons] = useState<Cupom[]>(initialCupons);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm());
  const [search, setSearch] = useState('');

  const filtered = cupons.filter(c =>
    c.codigo.toLowerCase().includes(search.toLowerCase())
  );

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyForm());
    setDialogOpen(true);
  };

  const openEdit = (c: Cupom) => {
    setEditingId(c.id);
    setForm({
      codigo: c.codigo,
      tipo: c.tipo,
      valor: c.valor,
      planos: c.planos,
      duracao: c.duracao,
      duracaoMeses: c.duracaoMeses,
      limiteUsos: c.limiteUsos,
      validadeInicio: c.validadeInicio,
      validadeFim: c.validadeFim,
      ativo: c.ativo,
    });
    setDialogOpen(true);
  };

  const handleSave = () => {
    if (!form.codigo.trim()) { toast.error('Código é obrigatório.'); return; }
    if (form.valor <= 0) { toast.error('Valor deve ser maior que 0.'); return; }
    if (form.tipo === '%' && form.valor > 100) { toast.error('Desconto percentual não pode exceder 100%.'); return; }
    if (form.planos.length === 0) { toast.error('Selecione ao menos um plano.'); return; }

    const isDuplicate = cupons.some(c => c.codigo === form.codigo && c.id !== editingId);
    if (isDuplicate) { toast.error('Código já existe.'); return; }

    if (editingId) {
      setCupons(prev => prev.map(c => c.id === editingId ? { ...c, ...form } : c));
      toast.success('Cupom atualizado.');
    } else {
      const newCupom: Cupom = { ...form, id: crypto.randomUUID(), usosAtuais: 0 };
      setCupons(prev => [...prev, newCupom]);
      toast.success('Cupom criado.');
    }
    setDialogOpen(false);
  };

  const toggleAtivo = (id: string) => {
    setCupons(prev => prev.map(c => {
      if (c.id !== id) return c;
      const next = !c.ativo;
      toast.success(next ? 'Cupom ativado.' : 'Cupom desativado.');
      return { ...c, ativo: next };
    }));
  };

  const handleDelete = () => {
    if (!deleteId) return;
    setCupons(prev => prev.filter(c => c.id !== deleteId));
    toast.success('Cupom excluído.');
    setDeleteId(null);
  };

  const togglePlano = (plano: string) => {
    setForm(prev => ({
      ...prev,
      planos: prev.planos.includes(plano)
        ? prev.planos.filter(p => p !== plano)
        : [...prev.planos, plano],
    }));
  };

  const toggleTodos = () => {
    setForm(prev => ({
      ...prev,
      planos: prev.planos.length === planosOptions.length ? [] : [...planosOptions],
    }));
  };

  const formatDate = (d: string) => {
    try { return format(new Date(d + 'T12:00:00'), 'dd/MM/yyyy'); } catch { return d; }
  };

  const duracaoLabel = (c: Cupom) => {
    if (c.duracao === 'primeiro_mes') return 'Primeiro mês';
    if (c.duracao === 'recorrente') return `${c.duracaoMeses} meses`;
    return 'Permanente';
  };

  return (
    <div className="space-y-6">
      {/* Top bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <Input
          placeholder="Buscar por código..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="max-w-xs"
        />
        <div className="flex items-center gap-3">
          <Badge variant="secondary">{filtered.length} cupons</Badge>
          <Button onClick={openCreate} className="gap-1.5 bg-[hsl(217,91%,60%)] hover:bg-[hsl(217,91%,50%)] text-white">
            <Plus className="h-4 w-4" /> Criar cupom
          </Button>
        </div>
      </div>

      {/* Table */}
      <div className="rounded-lg border border-border/40 bg-card shadow-sm">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Código</TableHead>
              <TableHead>Desconto</TableHead>
              <TableHead>Planos</TableHead>
              <TableHead>Duração</TableHead>
              <TableHead>Validade</TableHead>
              <TableHead>Usos</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow><TableCell colSpan={8} className="text-center text-muted-foreground py-8">Nenhum cupom encontrado.</TableCell></TableRow>
            ) : filtered.map(c => (
              <TableRow key={c.id}>
                <TableCell className="font-mono font-semibold">{c.codigo}</TableCell>
                <TableCell>{c.tipo === '%' ? `${c.valor}%` : `R$ ${c.valor.toFixed(2)}`}</TableCell>
                <TableCell>
                  <div className="flex flex-wrap gap-1">
                    {c.planos.length === planosOptions.length
                      ? <Badge variant="outline" className="text-xs">Todos</Badge>
                      : c.planos.map(p => <Badge key={p} variant="outline" className="text-xs">{p}</Badge>)}
                  </div>
                </TableCell>
                <TableCell className="text-sm text-muted-foreground">{duracaoLabel(c)}</TableCell>
                <TableCell className="text-sm text-muted-foreground">{formatDate(c.validadeInicio)} — {formatDate(c.validadeFim)}</TableCell>
                <TableCell>
                  <span className="tabular-nums">{c.usosAtuais}/{c.limiteUsos === 0 ? '∞' : c.limiteUsos}</span>
                </TableCell>
                <TableCell>
                  <Badge className={c.ativo
                    ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400 border-0'
                    : 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400 border-0'
                  }>
                    {c.ativo ? 'Ativo' : 'Inativo'}
                  </Badge>
                </TableCell>
                <TableCell className="text-right">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-8 w-8"><MoreHorizontal className="h-4 w-4" /></Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => openEdit(c)}>
                        <Pencil className="h-4 w-4 mr-2" /> Editar
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => toggleAtivo(c.id)}>
                        <ToggleLeft className="h-4 w-4 mr-2" /> {c.ativo ? 'Desativar' : 'Ativar'}
                      </DropdownMenuItem>
                      <DropdownMenuItem className="text-destructive" onClick={() => setDeleteId(c.id)}>
                        <Trash2 className="h-4 w-4 mr-2" /> Excluir
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* Delete confirm */}
      <AlertDialog open={!!deleteId} onOpenChange={open => !open && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir cupom?</AlertDialogTitle>
            <AlertDialogDescription>Esta ação não pode ser desfeita. O cupom será removido permanentemente.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Excluir</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Create/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingId ? 'Editar Cupom' : 'Criar Cupom'}</DialogTitle>
            <DialogDescription>Preencha os dados do cupom de desconto.</DialogDescription>
          </DialogHeader>

          <div className="space-y-5 py-2">
            {/* Código */}
            <div className="space-y-1.5">
              <Label>Código</Label>
              <Input
                placeholder="Ex: WELCOME20"
                value={form.codigo}
                onChange={e => setForm(prev => ({ ...prev, codigo: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '') }))}
                maxLength={20}
                className="font-mono"
              />
            </div>

            {/* Tipo */}
            <div className="space-y-1.5">
              <Label>Tipo de desconto</Label>
              <RadioGroup value={form.tipo} onValueChange={v => setForm(prev => ({ ...prev, tipo: v as '%' | 'R$' }))}>
                <div className="flex gap-4">
                  <div className="flex items-center gap-2"><RadioGroupItem value="%" id="tipo-pct" /><Label htmlFor="tipo-pct">Percentual (%)</Label></div>
                  <div className="flex items-center gap-2"><RadioGroupItem value="R$" id="tipo-brl" /><Label htmlFor="tipo-brl">Valor fixo (R$)</Label></div>
                </div>
              </RadioGroup>
            </div>

            {/* Valor */}
            <div className="space-y-1.5">
              <Label>Valor {form.tipo === '%' ? '(máx 100)' : '(R$)'}</Label>
              <Input
                type="number"
                min={1}
                max={form.tipo === '%' ? 100 : undefined}
                value={form.valor || ''}
                onChange={e => setForm(prev => ({ ...prev, valor: Number(e.target.value) }))}
              />
            </div>

            {/* Planos */}
            <div className="space-y-2">
              <Label>Planos aplicáveis</Label>
              <div className="flex flex-wrap gap-3">
                <div className="flex items-center gap-2">
                  <Checkbox
                    id="plano-todos"
                    checked={form.planos.length === planosOptions.length}
                    onCheckedChange={toggleTodos}
                  />
                  <Label htmlFor="plano-todos" className="font-medium">Todos</Label>
                </div>
                {planosOptions.map(p => (
                  <div key={p} className="flex items-center gap-2">
                    <Checkbox
                      id={`plano-${p}`}
                      checked={form.planos.includes(p)}
                      onCheckedChange={() => togglePlano(p)}
                    />
                    <Label htmlFor={`plano-${p}`}>{p}</Label>
                  </div>
                ))}
              </div>
            </div>

            {/* Duração */}
            <div className="space-y-2">
              <Label>Duração do desconto</Label>
              <RadioGroup value={form.duracao} onValueChange={v => setForm(prev => ({ ...prev, duracao: v as any }))}>
                <div className="space-y-2">
                  <div className="flex items-center gap-2"><RadioGroupItem value="primeiro_mes" id="dur-1" /><Label htmlFor="dur-1">Primeiro mês apenas</Label></div>
                  <div className="flex items-center gap-2">
                    <RadioGroupItem value="recorrente" id="dur-rec" />
                    <Label htmlFor="dur-rec">Recorrente por</Label>
                    <Input
                      type="number"
                      min={1}
                      max={36}
                      value={form.duracaoMeses || ''}
                      onChange={e => setForm(prev => ({ ...prev, duracaoMeses: Number(e.target.value) }))}
                      className="w-16 h-8"
                      disabled={form.duracao !== 'recorrente'}
                    />
                    <span className="text-sm text-muted-foreground">meses</span>
                  </div>
                  <div className="flex items-center gap-2"><RadioGroupItem value="permanente" id="dur-perm" /><Label htmlFor="dur-perm">Permanente</Label></div>
                </div>
              </RadioGroup>
            </div>

            {/* Limite de usos */}
            <div className="space-y-1.5">
              <Label>Limite de usos (0 = ilimitado)</Label>
              <Input
                type="number"
                min={0}
                value={form.limiteUsos}
                onChange={e => setForm(prev => ({ ...prev, limiteUsos: Number(e.target.value) }))}
              />
            </div>

            {/* Validade */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Início</Label>
                <Input type="date" value={form.validadeInicio} onChange={e => setForm(prev => ({ ...prev, validadeInicio: e.target.value }))} />
              </div>
              <div className="space-y-1.5">
                <Label>Fim</Label>
                <Input type="date" value={form.validadeFim} onChange={e => setForm(prev => ({ ...prev, validadeFim: e.target.value }))} />
              </div>
            </div>

            {/* Status */}
            <div className="flex items-center gap-3">
              <Switch checked={form.ativo} onCheckedChange={v => setForm(prev => ({ ...prev, ativo: v }))} id="cupom-ativo" />
              <Label htmlFor="cupom-ativo">{form.ativo ? 'Ativo' : 'Inativo'}</Label>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancelar</Button>
            <Button onClick={handleSave}>Salvar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default CuponsDashboard;
