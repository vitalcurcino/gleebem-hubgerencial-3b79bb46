import { BarChart3, Building2, Plus, User2 } from "lucide-react";
import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Badge } from "../../components/ui/badge";
import { Button } from "../../components/ui/button";
import { Card, CardContent } from "../../components/ui/card";
import { crmDeals } from "../../data/crmMockData";
import { useCrmPipelineConfig } from "../../hooks/useCrmPipelineConfig";

const currency = (value: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 }).format(value);

export default function PipelinePage() {
  const navigate = useNavigate();
  const { pipelineConfig, crmStageLabels } = useCrmPipelineConfig();

  const metrics = useMemo(() => {
    const totalVolume = crmDeals.reduce((sum, deal) => sum + deal.value, 0);
    return [
      { label: "Deals abertos", value: String(crmDeals.length), helper: "Negócios em andamento" },
      { label: "Volume total", value: currency(totalVolume), helper: "Carteira atual" },
      { label: "Taxa de conversão", value: "31%", helper: "+6 p.p." },
      { label: "Ciclo médio", value: "19 dias", helper: "-4 dias" },
    ];
  }, []);

  const columns = pipelineConfig
    .filter((stage) => stage.dealStage)
    .map((stage) => {
      const deals = crmDeals.filter((deal) => deal.stage === stage.dealStage);
      return {
        id: stage.id,
        name: crmStageLabels[stage.dealStage!],
        deals,
        volume: deals.reduce((sum, deal) => sum + deal.value, 0),
      };
    });

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-950">Pipeline</h1>
          <p className="mt-1 text-sm text-slate-500">
            {crmDeals.length} negócios ativos · {currency(crmDeals.reduce((sum, deal) => sum + deal.value, 0))}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" className="border-slate-200 bg-white text-slate-700">
            <BarChart3 className="mr-2 h-4 w-4" />
            Forecast
          </Button>
          <Button className="bg-[#1E6DEB] text-white hover:bg-[#185cc8]">
            <Plus className="mr-2 h-4 w-4" />
            Novo deal
          </Button>
        </div>
      </header>

      <div className="grid gap-4 xl:grid-cols-4">
        {metrics.map((metric) => (
          <Card key={metric.label} className="border-slate-200">
            <CardContent className="p-4">
              <p className="text-sm text-slate-500">{metric.label}</p>
              <p className="mt-2 text-2xl font-semibold text-slate-950">{metric.value}</p>
              <p className="mt-1 text-xs text-slate-400">{metric.helper}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 xl:grid-cols-5">
        {columns.map((column) => (
          <section key={column.id} className="flex min-h-[520px] flex-col rounded-[24px] border border-slate-200 bg-slate-50/70">
            <div className="border-b border-slate-200 px-4 py-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-semibold text-slate-900">{column.name}</p>
                  <p className="mt-1 text-xs text-slate-500">{currency(column.volume)}</p>
                </div>
                <span className="rounded-full bg-white px-2 py-1 text-xs font-medium text-slate-600">
                  {column.deals.length}
                </span>
              </div>
            </div>

            <div className="flex-1 space-y-3 p-3">
              {column.deals.map((deal) => (
                <button
                  key={deal.id}
                  type="button"
                  onClick={() => navigate(`/crm/deals/${deal.id}`)}
                  className="w-full rounded-2xl border border-slate-200 bg-white p-3 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md"
                >
                  <p className="text-sm font-semibold text-slate-900">{deal.title}</p>
                  <div className="mt-2 space-y-1 text-xs text-slate-500">
                    <div className="flex items-center gap-2">
                      <Building2 className="h-3.5 w-3.5" />
                      {deal.company}
                    </div>
                    <div className="flex items-center gap-2">
                      <User2 className="h-3.5 w-3.5" />
                      {deal.contact}
                    </div>
                  </div>
                  <p className="mt-3 text-lg font-semibold text-[#1E6DEB]">{currency(deal.value)}</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {deal.products.slice(0, 2).map((product) => (
                      <Badge key={product} variant="outline" className="border-slate-200 bg-slate-50 text-slate-700">
                        {product}
                      </Badge>
                    ))}
                  </div>
                </button>
              ))}
            </div>

            <div className="border-t border-slate-200 p-3">
              <Button variant="ghost" className="w-full justify-center text-slate-600 hover:bg-white">
                <Plus className="mr-2 h-4 w-4" />
                Novo deal nesta etapa
              </Button>
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
