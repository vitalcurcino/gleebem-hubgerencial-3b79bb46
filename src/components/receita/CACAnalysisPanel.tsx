import { useEffect, useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { Calculator, TrendingUp, Users, Wallet } from "lucide-react";

type CacStatus = "otimo" | "bom" | "atencao" | "critico";

type Breakdown = {
  ads: number;
  tools: number;
  agency: number;
  commissions: number;
  team: number;
  crm: number;
};

type CacRow = {
  month: string;
  newClients: number;
  breakdown: Breakdown;
};

const rowSeeds: Omit<CacRow, "month">[] = [
  { newClients: 52, breakdown: { ads: 8500, tools: 2000, agency: 2000, commissions: 4200, team: 3500, crm: 500 } },
  { newClients: 48, breakdown: { ads: 9600, tools: 2100, agency: 2500, commissions: 3900, team: 3600, crm: 500 } },
  { newClients: 41, breakdown: { ads: 7000, tools: 1500, agency: 1500, commissions: 3400, team: 3600, crm: 500 } },
  { newClients: 45, breakdown: { ads: 13000, tools: 2500, agency: 3000, commissions: 4300, team: 3700, crm: 500 } },
  { newClients: 50, breakdown: { ads: 8200, tools: 1700, agency: 2100, commissions: 3900, team: 3400, crm: 500 } },
];

const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

const statusMap: Record<CacStatus, { label: string; className: string }> = {
  otimo: { label: "Otimo", className: "bg-primary/10 text-primary border-primary/30" },
  bom: { label: "Bom", className: "bg-blue-100 text-blue-700 border-blue-300 dark:bg-blue-900/30 dark:text-blue-300" },
  atencao: { label: "Atencao", className: "bg-yellow-100 text-yellow-700 border-yellow-300 dark:bg-yellow-900/30 dark:text-yellow-300" },
  critico: { label: "Critico", className: "bg-destructive/10 text-destructive border-destructive/30" },
};

const monthLabel = (monthDate: Date) => {
  const monthNames = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
  return `${monthNames[monthDate.getMonth()]}/${monthDate.getFullYear()}`;
};

const getMarketing = (row: CacRow) => row.breakdown.ads + row.breakdown.tools + row.breakdown.agency;
const getSales = (row: CacRow) => row.breakdown.commissions + row.breakdown.team + row.breakdown.crm;
const getCac = (row: CacRow) => (getMarketing(row) + getSales(row)) / Math.max(1, row.newClients);

const getStatus = (cac: number): CacStatus => {
  if (cac <= 420) return "otimo";
  if (cac <= 500) return "bom";
  if (cac <= 580) return "atencao";
  return "critico";
};

export function CACAnalysisPanel() {
  const initialRows = useMemo<CacRow[]>(() => {
    const now = new Date();
    return rowSeeds.map((seed, index) => {
      const d = new Date(now.getFullYear(), now.getMonth() - index, 1);
      return { month: monthLabel(d), ...seed };
    });
  }, []);

  const [rows, setRows] = useState<CacRow[]>(initialRows);
  const [selectedMonth, setSelectedMonth] = useState<string>("");

  useEffect(() => {
    if (!selectedMonth && rows.length > 0) {
      setSelectedMonth(rows[0].month);
    }
  }, [rows, selectedMonth]);

  const selectedIndex = rows.findIndex((r) => r.month === selectedMonth);
  const safeSelectedIndex = selectedIndex >= 0 ? selectedIndex : 0;
  const selected = rows[safeSelectedIndex] ?? rows[0];

  const chartData = useMemo(
    () => [...rows].reverse().map((r) => ({ month: r.month, cac: getCac(r) })),
    [rows]
  );

  const selectedCac = getCac(selected);
  const selectedMarketing = getMarketing(selected);
  const selectedSales = getSales(selected);
  const selectedStatus = getStatus(selectedCac);
  const avgCac = rows.reduce((acc, r) => acc + getCac(r), 0) / rows.length;
  const ltvCac = 4.2;

  const toNumber = (value: string) => {
    const parsed = Number(value);
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
  };

  const updateBreakdownField = (field: keyof Breakdown, value: string) => {
    const next = toNumber(value);
    setRows((prev) =>
      prev.map((row, index) =>
        index === safeSelectedIndex
          ? { ...row, breakdown: { ...row.breakdown, [field]: next } }
          : row
      )
    );
  };

  const updateNewClients = (value: string) => {
    const next = Math.max(1, Math.floor(toNumber(value)));
    setRows((prev) => prev.map((row, index) => (index === safeSelectedIndex ? { ...row, newClients: next } : row)));
  };

  return (
    <section className="grid gap-4 lg:grid-cols-[1.7fr_1fr]">
      <div className="space-y-4">
        <Card>
          <CardHeader className="pb-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <CardTitle className="text-base md:text-lg">Analise de CAC</CardTitle>
              <div className="flex items-center gap-2">
                <Badge className="bg-primary/10 text-primary border-primary/20">CAC medio: {brl.format(avgCac)}</Badge>
                <Badge className="bg-blue-100 text-blue-700 border-blue-300 dark:bg-blue-900/30 dark:text-blue-300">LTV/CAC: {ltvCac.toFixed(1)}x</Badge>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                  <YAxis tickFormatter={(v) => `R$ ${Number(v).toFixed(0)}`} tick={{ fontSize: 12 }} />
                  <Tooltip formatter={(value: number) => brl.format(value)} />
                  <Line dataKey="cac" type="monotone" stroke="hsl(var(--primary))" strokeWidth={3} dot={{ r: 4 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base md:text-lg">Historico mensal</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {rows.map((row) => {
              const cac = getCac(row);
              const active = row.month === selectedMonth;
              const status = getStatus(cac);
              return (
                <button
                  key={row.month}
                  onClick={() => setSelectedMonth(row.month)}
                  className={`w-full rounded-lg border p-3 text-left transition ${active ? "border-primary bg-primary/5" : "border-border hover:bg-muted/50"}`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold">{row.month}</p>
                      <p className="text-xs text-muted-foreground">Novos clientes: {row.newClients}</p>
                    </div>
                    <Badge className={statusMap[status].className}>{statusMap[status].label}</Badge>
                  </div>
                  <div className="mt-2 grid grid-cols-3 gap-2 text-xs text-muted-foreground">
                    <span>MKT: {brl.format(getMarketing(row))}</span>
                    <span>Vendas: {brl.format(getSales(row))}</span>
                    <span className="font-semibold text-foreground">CAC: {brl.format(cac)}</span>
                  </div>
                </button>
              );
            })}
          </CardContent>
        </Card>
      </div>

      <Card className="h-fit">
        <CardHeader>
          <CardTitle className="text-base md:text-lg">Detalhes {selected.month}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="rounded-xl bg-gradient-to-br from-primary to-primary/80 p-4 text-primary-foreground">
            <p className="text-xs uppercase tracking-wide opacity-90">CAC do mes</p>
            <p className="text-2xl font-bold">{brl.format(selectedCac)}</p>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="rounded-md border p-2"><p className="text-muted-foreground">Marketing</p><p className="font-semibold">{brl.format(selectedMarketing)}</p></div>
            <div className="rounded-md border p-2"><p className="text-muted-foreground">Vendas</p><p className="font-semibold">{brl.format(selectedSales)}</p></div>
            <div className="rounded-md border p-2"><p className="text-muted-foreground">Novos clientes</p><p className="font-semibold">{selected.newClients}</p></div>
            <div className="rounded-md border p-2"><p className="text-muted-foreground">LTV/CAC</p><p className="font-semibold">{ltvCac.toFixed(1)}x</p></div>
          </div>

          <Badge className={statusMap[selectedStatus].className}>{statusMap[selectedStatus].label}</Badge>

          <div className="space-y-3 text-sm">
            <p className="font-semibold">Composicao editavel</p>

            <div className="grid grid-cols-[1fr_auto] items-center gap-2">
              <span className="inline-flex items-center gap-1"><TrendingUp className="h-3.5 w-3.5" /> Ads</span>
              <Input type="number" value={selected.breakdown.ads} onChange={(e) => updateBreakdownField("ads", e.target.value)} className="h-8 w-32 text-right" />
            </div>

            <div className="grid grid-cols-[1fr_auto] items-center gap-2">
              <span className="inline-flex items-center gap-1"><Calculator className="h-3.5 w-3.5" /> Ferramentas</span>
              <Input type="number" value={selected.breakdown.tools} onChange={(e) => updateBreakdownField("tools", e.target.value)} className="h-8 w-32 text-right" />
            </div>

            <div className="grid grid-cols-[1fr_auto] items-center gap-2">
              <span className="inline-flex items-center gap-1"><Calculator className="h-3.5 w-3.5" /> Agencias</span>
              <Input type="number" value={selected.breakdown.agency} onChange={(e) => updateBreakdownField("agency", e.target.value)} className="h-8 w-32 text-right" />
            </div>

            <div className="grid grid-cols-[1fr_auto] items-center gap-2">
              <span className="inline-flex items-center gap-1"><Wallet className="h-3.5 w-3.5" /> Comissoes</span>
              <Input type="number" value={selected.breakdown.commissions} onChange={(e) => updateBreakdownField("commissions", e.target.value)} className="h-8 w-32 text-right" />
            </div>

            <div className="grid grid-cols-[1fr_auto] items-center gap-2">
              <span className="inline-flex items-center gap-1"><Users className="h-3.5 w-3.5" /> Equipe</span>
              <Input type="number" value={selected.breakdown.team} onChange={(e) => updateBreakdownField("team", e.target.value)} className="h-8 w-32 text-right" />
            </div>

            <div className="grid grid-cols-[1fr_auto] items-center gap-2">
              <span className="inline-flex items-center gap-1"><Wallet className="h-3.5 w-3.5" /> CRM</span>
              <Input type="number" value={selected.breakdown.crm} onChange={(e) => updateBreakdownField("crm", e.target.value)} className="h-8 w-32 text-right" />
            </div>

            <div className="grid grid-cols-[1fr_auto] items-center gap-2">
              <span className="inline-flex items-center gap-1"><Users className="h-3.5 w-3.5" /> Novos clientes</span>
              <Input type="number" min={1} value={selected.newClients} onChange={(e) => updateNewClients(e.target.value)} className="h-8 w-32 text-right" />
            </div>
          </div>

          <Button className="w-full">Exportar detalhes</Button>
        </CardContent>
      </Card>
    </section>
  );
}
