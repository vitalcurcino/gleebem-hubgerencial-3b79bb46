import { useMemo, useState } from "react";
import { Button } from "../../components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../../components/ui/select";
import { crmDeals } from "../../data/crmMockData";

const currency = (value: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 }).format(value);

export default function ReportsPage() {
  const [period, setPeriod] = useState("mes");
  const [owner, setOwner] = useState("all");

  const rows = useMemo(() => {
    const owners = Array.from(new Set(crmDeals.map((deal) => deal.owner)));
    return owners.map((name) => {
      const deals = crmDeals.filter((deal) => deal.owner === name);
      return {
        owner: name,
        deals: deals.length,
        volume: deals.reduce((sum, deal) => sum + deal.value, 0),
        conversionRate: name === "Alex Silva" ? 41 : name === "Barbara Costa" ? 28 : 24,
        won: name === "Alex Silva" ? 4 : 2,
        lost: name === "Alex Silva" ? 1 : 2,
      };
    });
  }, []);

  const visibleRows = owner === "all" ? rows : rows.filter((row) => row.owner === owner);

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-950">Relatórios</h1>
          <p className="mt-1 text-sm text-slate-500">Conversão, performance e receita da operação comercial.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Select value={period} onValueChange={setPeriod}>
            <SelectTrigger className="w-[180px] border-slate-200 text-slate-900"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="mes">Este mês</SelectItem>
              <SelectItem value="trimestre">Trimestre</SelectItem>
              <SelectItem value="custom">Personalizado</SelectItem>
            </SelectContent>
          </Select>
          <Select value={owner} onValueChange={setOwner}>
            <SelectTrigger className="w-[220px] border-slate-200 text-slate-900"><SelectValue placeholder="Responsável" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos os responsáveis</SelectItem>
              {rows.map((row) => <SelectItem key={row.owner} value={row.owner}>{row.owner}</SelectItem>)}
            </SelectContent>
          </Select>
          <Button variant="outline" className="border-slate-200 text-slate-700">Exportar CSV</Button>
          <Button className="bg-[#1E6DEB] text-white hover:bg-[#185cc8]">Exportar PDF</Button>
        </div>
      </header>

      <div className="grid gap-4 xl:grid-cols-2">
        <section className="rounded-3xl border border-slate-200 bg-white p-5">
          <p className="text-lg font-semibold text-slate-900">Funil de conversão</p>
          <div className="mt-4 space-y-3">
            {[
              ["Leads", 100],
              ["Qualificados", 78],
              ["Demo", 46],
              ["Proposta", 26],
              ["Fechados", 12],
            ].map(([label, percent]) => (
              <div key={label}>
                <div className="mb-1 flex items-center justify-between text-sm">
                  <span className="text-slate-700">{label}</span>
                  <span className="text-slate-500">{percent}%</span>
                </div>
                <div className="h-2 rounded-full bg-slate-100">
                  <div className="h-2 rounded-full bg-[#1E6DEB]" style={{ width: `${percent}%` }} />
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-3xl border border-slate-200 bg-white p-5">
          <p className="text-lg font-semibold text-slate-900">Performance por vendedor</p>
          <div className="mt-4 space-y-3">
            {visibleRows.map((row) => (
              <div key={row.owner} className="rounded-2xl bg-slate-50 p-4">
                <div className="flex items-center justify-between">
                  <p className="font-medium text-slate-900">{row.owner}</p>
                  <p className="text-sm text-[#1E6DEB]">{currency(row.volume)}</p>
                </div>
                <div className="mt-2 grid gap-2 text-sm text-slate-600 md:grid-cols-4">
                  <span>{row.deals} deals</span>
                  <span>{row.conversionRate}% conversão</span>
                  <span>{row.won} ganhos</span>
                  <span>{row.lost} perdidos</span>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
