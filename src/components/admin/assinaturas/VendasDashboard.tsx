import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { DollarSign, Users, TrendingDown, TrendingUp, Receipt, AlertTriangle, Ban } from 'lucide-react';
import {
  LineChart, Line, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from 'recharts';

/* ── Mock data per filter ── */

interface KPIData {
  mrr: number; mrrVar: number;
  ativos: number; ativosNovos: number;
  churn: number; churnVar: number;
  arpu: number;
}

const kpiByPeriod: Record<string, KPIData> = {
  '7d':       { mrr: 48720, mrrVar: 2.1, ativos: 1423, ativosNovos: 12, churn: 1.8, churnVar: -0.3, arpu: 34.24 },
  '30d':      { mrr: 51340, mrrVar: 5.4, ativos: 1456, ativosNovos: 45, churn: 2.1, churnVar: 0.2, arpu: 35.26 },
  'this':     { mrr: 52100, mrrVar: 6.8, ativos: 1478, ativosNovos: 67, churn: 1.9, churnVar: -0.1, arpu: 35.25 },
  'last':     { mrr: 49800, mrrVar: 3.2, ativos: 1411, ativosNovos: 38, churn: 2.4, churnVar: 0.5, arpu: 35.29 },
  '3m':       { mrr: 47200, mrrVar: 8.1, ativos: 1390, ativosNovos: 112, churn: 2.2, churnVar: -0.4, arpu: 33.96 },
  'custom':   { mrr: 52100, mrrVar: 6.8, ativos: 1478, ativosNovos: 67, churn: 1.9, churnVar: -0.1, arpu: 35.25 },
};

const revenueHistory = [
  { mes: 'Abr', receita: 38200 }, { mes: 'Mai', receita: 39800 },
  { mes: 'Jun', receita: 41500 }, { mes: 'Jul', receita: 42100 },
  { mes: 'Ago', receita: 43800 }, { mes: 'Set', receita: 44200 },
  { mes: 'Out', receita: 45600 }, { mes: 'Nov', receita: 46900 },
  { mes: 'Dez', receita: 47200 }, { mes: 'Jan', receita: 48700 },
  { mes: 'Fev', receita: 49800 }, { mes: 'Mar', receita: 52100 },
];

const novosVsCancel = [
  { mes: 'Out', novos: 58, cancelamentos: 12 },
  { mes: 'Nov', novos: 64, cancelamentos: 18 },
  { mes: 'Dez', novos: 72, cancelamentos: 15 },
  { mes: 'Jan', novos: 53, cancelamentos: 22 },
  { mes: 'Fev', novos: 61, cancelamentos: 14 },
  { mes: 'Mar', novos: 67, cancelamentos: 11 },
];

const porPlano = [
  { name: 'Básico', value: 482, color: '#94A3B8' },
  { name: 'Intermediário', value: 614, color: '#3B82F6' },
  { name: 'Premium', value: 382, color: '#8B5CF6' },
];

const ultimasVendas = [
  { data: '18/03/2026', nome: 'Carolina Mendes', plano: 'Premium', tipo: 'PF', valor: 79.90, status: 'Ativo' },
  { data: '17/03/2026', nome: 'Tech Solutions Ltda', plano: 'Intermediário', tipo: 'PJ', valor: 499.00, status: 'Ativo' },
  { data: '16/03/2026', nome: 'Rafael Souza', plano: 'Básico', tipo: 'PF', valor: 29.90, status: 'Ativo' },
  { data: '15/03/2026', nome: 'Bem Estar Corp', plano: 'Premium', tipo: 'PJ', valor: 1190.00, status: 'Pendente' },
  { data: '14/03/2026', nome: 'Juliana Alves', plano: 'Intermediário', tipo: 'PF', valor: 49.90, status: 'Ativo' },
  { data: '13/03/2026', nome: 'Pedro Henrique', plano: 'Básico', tipo: 'PF', valor: 29.90, status: 'Ativo' },
  { data: '12/03/2026', nome: 'Nova Saúde ME', plano: 'Intermediário', tipo: 'PJ', valor: 349.00, status: 'Ativo' },
  { data: '11/03/2026', nome: 'Fernanda Lima', plano: 'Premium', tipo: 'PF', valor: 79.90, status: 'Suspenso' },
  { data: '10/03/2026', nome: 'Marcos Oliveira', plano: 'Básico', tipo: 'PF', valor: 29.90, status: 'Ativo' },
  { data: '09/03/2026', nome: 'Grupo Vitalidade', plano: 'Premium', tipo: 'PJ', valor: 2370.00, status: 'Ativo' },
];

/* ── Helpers ── */

const fmt = (v: number) =>
  v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

const Variation = ({ value, suffix = '%' }: { value: number; suffix?: string }) => {
  const positive = value >= 0;
  const Icon = positive ? TrendingUp : TrendingDown;
  return (
    <span className={`inline-flex items-center gap-0.5 text-xs font-medium ${positive ? 'text-emerald-600' : 'text-red-600'}`}>
      <Icon className="h-3 w-3" />
      {positive ? '+' : ''}{value}{suffix}
    </span>
  );
};

const statusColor: Record<string, string> = {
  Ativo: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400',
  Pendente: 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-400',
  Suspenso: 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-400',
};

/* ── Component ── */

const VendasDashboard = () => {
  const [period, setPeriod] = useState('this');
  const navigate = useNavigate();
  const kpi = kpiByPeriod[period] ?? kpiByPeriod['this'];

  const kpis = [
    { label: 'MRR', value: fmt(kpi.mrr), variation: kpi.mrrVar, icon: DollarSign, iconBg: 'bg-emerald-100 dark:bg-emerald-950', iconColor: 'text-emerald-600 dark:text-emerald-400' },
    { label: 'Assinantes Ativos', value: kpi.ativos.toLocaleString('pt-BR'), extra: `+${kpi.ativosNovos} este mês`, icon: Users, iconBg: 'bg-sky-100 dark:bg-sky-950', iconColor: 'text-sky-600 dark:text-sky-400' },
    { label: 'Churn Rate', value: `${kpi.churn.toFixed(1)}%`, variation: kpi.churnVar, invertColor: true, icon: TrendingDown, iconBg: 'bg-red-100 dark:bg-red-950', iconColor: 'text-red-600 dark:text-red-400' },
    { label: 'ARPU', value: fmt(kpi.arpu), icon: Receipt, iconBg: 'bg-violet-100 dark:bg-violet-950', iconColor: 'text-violet-600 dark:text-violet-400' },
  ];

  return (
    <div className="space-y-6">
      {/* Filter */}
      <div className="flex justify-end">
        <Select value={period} onValueChange={setPeriod}>
          <SelectTrigger className="w-[180px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="7d">7 dias</SelectItem>
            <SelectItem value="30d">30 dias</SelectItem>
            <SelectItem value="this">Este mês</SelectItem>
            <SelectItem value="last">Mês passado</SelectItem>
            <SelectItem value="3m">3 meses</SelectItem>
            <SelectItem value="custom">Personalizado</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((k) => {
          const Icon = k.icon;
          return (
            <Card key={k.label}>
              <CardContent className="flex items-start gap-4 p-5">
                <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${k.iconBg}`}>
                  <Icon className={`h-5 w-5 ${k.iconColor}`} />
                </div>
                <div className="min-w-0">
                  <p className="text-[13px] text-muted-foreground">{k.label}</p>
                  <p className="text-xl font-semibold tabular-nums">{k.value}</p>
                  {k.variation !== undefined && (
                    <Variation value={k.invertColor ? -k.variation : k.variation} />
                  )}
                  {k.extra && (
                    <span className="text-xs font-medium text-emerald-600">{k.extra}</span>
                  )}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Revenue line chart */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Receita Recorrente (12 meses)</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={revenueHistory}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
              <XAxis dataKey="mes" tick={{ fontSize: 12 }} className="text-muted-foreground" />
              <YAxis tickFormatter={(v: number) => `${(v / 1000).toFixed(0)}k`} tick={{ fontSize: 12 }} className="text-muted-foreground" />
              <Tooltip formatter={(v: number) => fmt(v)} />
              <Line type="monotone" dataKey="receita" stroke="#3B82F6" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* 2-col charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Novos vs Cancelamentos</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={novosVsCancel}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                <XAxis dataKey="mes" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="novos" name="Novos" fill="#3B82F6" radius={[4, 4, 0, 0]} />
                <Bar dataKey="cancelamentos" name="Cancelamentos" fill="#EF4444" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Distribuição por Plano</CardTitle>
          </CardHeader>
          <CardContent className="flex items-center justify-center">
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie data={porPlano} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={90} label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>
                  {porPlano.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Table */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Últimas Vendas</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Data</TableHead>
                <TableHead>Nome</TableHead>
                <TableHead>Plano</TableHead>
                <TableHead>Tipo</TableHead>
                <TableHead className="text-right">Valor</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {ultimasVendas.map((v, i) => (
                <TableRow key={i}>
                  <TableCell className="tabular-nums text-muted-foreground">{v.data}</TableCell>
                  <TableCell className="font-medium">{v.nome}</TableCell>
                  <TableCell>{v.plano}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className="text-xs">{v.tipo}</Badge>
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{fmt(v.valor)}</TableCell>
                  <TableCell>
                    <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${statusColor[v.status] ?? ''}`}>
                      {v.status}
                    </span>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <div className="flex justify-end px-4 py-3 border-t">
            <button
              onClick={() => navigate('/admin/assinaturas/assinantes')}
              className="text-sm font-medium text-primary hover:underline"
            >
              Ver todos →
            </button>
          </div>
        </CardContent>
      </Card>

      {/* Alerts */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <button
          onClick={() => navigate('/admin/assinaturas/inadimplencia')}
          className="flex items-center gap-3 rounded-lg border border-amber-200 bg-amber-50 p-4 text-left transition-colors hover:bg-amber-100 dark:border-amber-900 dark:bg-amber-950/40 dark:hover:bg-amber-950/60"
        >
          <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0" />
          <div>
            <p className="text-sm font-semibold text-amber-800 dark:text-amber-300">7 pagamentos pendentes</p>
            <p className="text-xs text-amber-600 dark:text-amber-400">Requerem atenção nos próximos dias</p>
          </div>
        </button>

        <button
          onClick={() => navigate('/admin/assinaturas/inadimplencia')}
          className="flex items-center gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-left transition-colors hover:bg-red-100 dark:border-red-900 dark:bg-red-950/40 dark:hover:bg-red-950/60"
        >
          <Ban className="h-5 w-5 text-red-600 shrink-0" />
          <div>
            <p className="text-sm font-semibold text-red-800 dark:text-red-300">3 assinaturas suspensas</p>
            <p className="text-xs text-red-600 dark:text-red-400">Inadimplentes há mais de 30 dias</p>
          </div>
        </button>
      </div>
    </div>
  );
};

export default VendasDashboard;
