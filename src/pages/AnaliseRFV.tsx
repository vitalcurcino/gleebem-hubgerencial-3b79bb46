import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { DashboardSidebar } from "@/components/DashboardSidebar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Search, Bell, Users, DollarSign, TrendingUp, Layers } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { toast } from "sonner";

interface Metrics {
  totalClientes: number;
  valorTotal12m: number;
  ticketMedio: number;
  segmentosAtivos: number;
}

interface SegmentData {
  nome: string;
  emoji: string;
  count: number;
  percentual: number;
  valorMedio: number;
  badgeClass: string;
}

interface MatrixCell {
  r: number;
  fm: number;
  cluster: string;
  count: number;
  percentual: number;
  bgClass: string;
  clientes?: string[];
}

const segmentsBadges = {
  "Novos": { emoji: "🆕", class: "bg-sky-100 text-sky-700" },
  "Em Potenciais": { emoji: "🌟", class: "bg-teal-100 text-teal-700" },
  "Promissores": { emoji: "🚀", class: "bg-cyan-100 text-cyan-700" },
  "Campeões": { emoji: "🏆", class: "bg-emerald-200 text-emerald-900" },
  "Fiéis": { emoji: "💘", class: "bg-pink-100 text-pink-700" },
  "Em Risco": { emoji: "🔥", class: "bg-orange-100 text-orange-700" },
  "Hibernando": { emoji: "💤", class: "bg-zinc-100 text-zinc-700" },
  "Quase dormentes": { emoji: "🌙", class: "bg-violet-200 text-white" },
};

const AnaliseRFV = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [metrics, setMetrics] = useState<Metrics>({
    totalClientes: 0,
    valorTotal12m: 0,
    ticketMedio: 0,
    segmentosAtivos: 0,
  });
  const [segments, setSegments] = useState<SegmentData[]>([]);
  const [matrix, setMatrix] = useState<MatrixCell[]>([]);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [hoveredCell, setHoveredCell] = useState<MatrixCell | null>(null);

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        navigate("/auth");
        return;
      }

      await loadData();
    } catch (error) {
      console.error("Erro ao verificar autenticação:", error);
      toast.error("Erro ao verificar permissões");
      navigate("/");
    } finally {
      setLoading(false);
    }
  };

  const loadData = async () => {
    try {
      const { data, error } = await supabase
        .from("rfms_enriched" as any)
        .select("*")
        .order("generated_at", { ascending: false });

      if (error) throw error;

      const analyses = (data as any[]) || [];
      
      // Calcular métricas
      const uniqueClients = new Set(analyses.map(a => a.customer_id));
      const totalValor = analyses.reduce((sum, a) => sum + (a.receita_bruta_mensal || 0), 0);
      const uniqueSegments = new Set(analyses.map(a => a.segment).filter(Boolean));

      setMetrics({
        totalClientes: uniqueClients.size,
        valorTotal12m: totalValor,
        ticketMedio: uniqueClients.size > 0 ? totalValor / uniqueClients.size : 0,
        segmentosAtivos: uniqueSegments.size,
      });

      // Calcular distribuição por segmentos
      const segmentCount: Record<string, { count: number; totalValor: number }> = {};
      analyses.forEach(a => {
        const seg = a.segment || "Outros";
        if (!segmentCount[seg]) {
          segmentCount[seg] = { count: 0, totalValor: 0 };
        }
        segmentCount[seg].count++;
        segmentCount[seg].totalValor += (a.receita_bruta_mensal || 0);
      });

      const segmentsData: SegmentData[] = Object.entries(segmentCount).map(([nome, data]) => {
        const badge = segmentsBadges[nome as keyof typeof segmentsBadges] || { emoji: "📊", class: "bg-gray-100 text-gray-700" };
        return {
          nome,
          emoji: badge.emoji,
          count: data.count,
          percentual: (data.count / analyses.length) * 100,
          valorMedio: data.totalValor / data.count,
          badgeClass: badge.class,
        };
      });

      setSegments(segmentsData);

      // Calcular matriz RFV 5x5 usando scores corrigidos
      const matrixData: MatrixCell[] = [];
      for (let r = 1; r <= 5; r++) {
        for (let fm = 1; fm <= 5; fm++) {
          const cellData = analyses.filter(a => {
            const rScore = a.r_corrigido || 0;
            const fmScore = Math.min(5, Math.ceil(((a.f || 0) + (a.m_enriquecido || 0)) / 2));
            return rScore === r && fmScore === fm;
          });

          const cluster = getClusterName(r, fm);
          const bgClass = getClusterColor(cluster);

          matrixData.push({
            r,
            fm,
            cluster,
            count: cellData.length,
            percentual: analyses.length > 0 ? (cellData.length / analyses.length) * 100 : 0,
            bgClass,
            clientes: cellData.slice(0, 5).map(c => c.customer_id || "N/A"),
          });
        }
      }

      setMatrix(matrixData);
    } catch (error) {
      console.error("Erro ao carregar dados:", error);
      toast.error("Erro ao carregar análise RFV");
    }
  };

  const getClusterName = (r: number, fm: number): string => {
    if (r >= 4 && fm >= 4) return "Campeões";
    if (r >= 4 && fm >= 2) return "Fiéis";
    if (r >= 3 && fm >= 3) return "Promissores";
    if (r >= 3) return "Em Potenciais";
    if (r >= 2 && fm >= 3) return "Novos";
    if (fm >= 4) return "Em Risco";
    if (fm >= 2) return "Hibernando";
    return "Quase dormentes";
  };

  const getClusterColor = (cluster: string): string => {
    const colors: Record<string, string> = {
      "Campeões": "bg-emerald-200 hover:bg-emerald-300",
      "Fiéis": "bg-pink-100 hover:bg-pink-200",
      "Promissores": "bg-cyan-100 hover:bg-cyan-200",
      "Em Potenciais": "bg-teal-100 hover:bg-teal-200",
      "Novos": "bg-sky-100 hover:bg-sky-200",
      "Em Risco": "bg-orange-100 hover:bg-orange-200",
      "Hibernando": "bg-zinc-100 hover:bg-zinc-200",
      "Quase dormentes": "bg-violet-200 hover:bg-violet-300",
    };
    return colors[cluster] || "bg-gray-100 hover:bg-gray-200";
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-zinc-50 flex items-center justify-center">
        <p className="text-muted-foreground">Carregando...</p>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-zinc-50">
      <DashboardSidebar />
      
      <div className="flex-1 flex flex-col">
        {/* Topbar */}
        <header className="bg-white border-b border-zinc-200 px-6 py-4 sticky top-0 z-10">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4 flex-1 max-w-md">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
                <Input
                  placeholder="Buscar..."
                  className="pl-10 bg-zinc-50 border-zinc-200"
                />
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              <button className="p-2 hover:bg-zinc-100 rounded-lg transition-colors">
                <Bell className="h-5 w-5 text-zinc-600" />
              </button>
              <Avatar>
                <AvatarFallback className="bg-primary text-white">U</AvatarFallback>
              </Avatar>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 p-6">
          <div className="max-w-[1200px] mx-auto space-y-6">
            {/* Header */}
            <div>
              <h1 className="text-2xl font-semibold text-zinc-900">Análise RFV</h1>
              <p className="text-sm text-zinc-500 mt-1">Recência, Frequência e Valor dos clientes</p>
            </div>

            {/* Filtros */}
            <Card className="rounded-2xl shadow-sm">
              <CardContent className="p-5">
                <div className="flex gap-4 flex-wrap">
                  <div className="space-y-2">
                    <Label htmlFor="start-date" className="text-sm text-zinc-600">Data Início</Label>
                    <Input
                      id="start-date"
                      type="date"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      className="bg-zinc-50"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="end-date" className="text-sm text-zinc-600">Data Fim</Label>
                    <Input
                      id="end-date"
                      type="date"
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      className="bg-zinc-50"
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* KPIs */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <Card className="rounded-2xl shadow-sm">
                <CardContent className="p-5">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-zinc-500">Total de Clientes</p>
                      <p className="text-2xl font-semibold mt-1">{metrics.totalClientes}</p>
                    </div>
                    <Users className="h-8 w-8 text-primary" />
                  </div>
                </CardContent>
              </Card>

              <Card className="rounded-2xl shadow-sm">
                <CardContent className="p-5">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-zinc-500">Valor Total (12m)</p>
                      <p className="text-2xl font-semibold mt-1">{formatCurrency(metrics.valorTotal12m)}</p>
                    </div>
                    <DollarSign className="h-8 w-8 text-emerald-600" />
                  </div>
                </CardContent>
              </Card>

              <Card className="rounded-2xl shadow-sm">
                <CardContent className="p-5">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-zinc-500">Ticket Médio</p>
                      <p className="text-2xl font-semibold mt-1">{formatCurrency(metrics.ticketMedio)}</p>
                    </div>
                    <TrendingUp className="h-8 w-8 text-blue-600" />
                  </div>
                </CardContent>
              </Card>

              <Card className="rounded-2xl shadow-sm">
                <CardContent className="p-5">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-zinc-500">Segmentos Ativos</p>
                      <p className="text-2xl font-semibold mt-1">{metrics.segmentosAtivos}</p>
                    </div>
                    <Layers className="h-8 w-8 text-purple-600" />
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Distribuição por Segmentos */}
            <Card className="rounded-2xl shadow-sm">
              <CardHeader className="p-5">
                <CardTitle className="text-xl font-semibold">Distribuição por Segmentos RFV</CardTitle>
              </CardHeader>
              <CardContent className="p-5 pt-0">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  {segments.map((seg) => (
                    <div key={seg.nome} className="p-4 border border-zinc-200 rounded-xl bg-white hover:shadow-md transition-shadow">
                      <Badge className={`${seg.badgeClass} mb-3`}>
                        <span className="mr-1">{seg.emoji}</span>
                        {seg.nome}
                      </Badge>
                      <p className="text-2xl font-bold text-zinc-900">{seg.count}</p>
                      <p className="text-sm text-zinc-500">{seg.percentual.toFixed(1)}% do total</p>
                      <p className="text-xs text-zinc-400 mt-2">Valor médio: {formatCurrency(seg.valorMedio)}</p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Matriz RFV 5x5 */}
            <Card className="rounded-2xl shadow-sm">
              <CardHeader className="p-5">
                <CardTitle className="text-xl font-semibold">Matriz de Classificação RFV</CardTitle>
                <p className="text-sm text-zinc-500 mt-1">Recência (R) × Frequência+Monetário (FM)</p>
              </CardHeader>
              <CardContent className="p-5 pt-0">
                <div className="overflow-x-auto">
                  <div className="min-w-[720px]">
                    <div className="grid grid-cols-6 gap-3">
                      {/* Header */}
                      <div className="h-16 flex items-center justify-center"></div>
                      {[1, 2, 3, 4, 5].map(r => (
                        <div key={`r-${r}`} className="h-16 flex items-center justify-center font-semibold text-zinc-700">
                          R{r}
                        </div>
                      ))}

                      {/* Rows */}
                      {[5, 4, 3, 2, 1].map(fm => (
                        <>
                          <div key={`fm-${fm}`} className="h-28 flex items-center justify-center font-semibold text-zinc-700">
                            FM{fm}
                          </div>
                          {[1, 2, 3, 4, 5].map(r => {
                            const cell = matrix.find(m => m.r === r && m.fm === fm);
                            if (!cell) return null;

                            return (
                              <Popover key={`${r}-${fm}`}>
                                <PopoverTrigger asChild>
                                  <div
                                    className={`h-28 rounded-xl ${cell.bgClass} cursor-pointer transition-all flex flex-col items-center justify-center text-center p-2`}
                                    onMouseEnter={() => setHoveredCell(cell)}
                                  >
                                    <p className="text-xs font-medium text-zinc-700 mb-1">{cell.cluster}</p>
                                    <p className="text-lg font-bold text-zinc-900">{cell.count}</p>
                                    <p className="text-xs text-zinc-600">{cell.percentual.toFixed(1)}%</p>
                                  </div>
                                </PopoverTrigger>
                                <PopoverContent className="w-[320px] shadow-xl rounded-2xl p-4" side="right">
                                  <div className="space-y-3">
                                    <div>
                                      <h3 className="font-semibold text-zinc-900">{cell.cluster}</h3>
                                      <p className="text-sm text-zinc-500">{cell.count} clientes</p>
                                    </div>

                                    <div className="grid grid-cols-3 gap-2 text-xs">
                                      <div className="bg-zinc-50 p-2 rounded">
                                        <p className="text-zinc-500">R</p>
                                        <p className="font-semibold">{cell.r}</p>
                                      </div>
                                      <div className="bg-zinc-50 p-2 rounded">
                                        <p className="text-zinc-500">F</p>
                                        <p className="font-semibold">{Math.floor(cell.fm * 0.6)}</p>
                                      </div>
                                      <div className="bg-zinc-50 p-2 rounded">
                                        <p className="text-zinc-500">M</p>
                                        <p className="font-semibold">{Math.ceil(cell.fm * 0.4)}</p>
                                      </div>
                                    </div>

                                    <div className="bg-blue-50 p-3 rounded-lg">
                                      <p className="text-xs font-semibold text-blue-900 mb-1">Ação recomendada</p>
                                      <p className="text-xs text-blue-700">
                                        {cell.cluster === "Campeões" && "Manter engajamento com programas VIP"}
                                        {cell.cluster === "Fiéis" && "Reforçar relacionamento e cross-sell"}
                                        {cell.cluster === "Promissores" && "Incentivar aumento de frequência"}
                                        {cell.cluster === "Em Potenciais" && "Campanhas de ativação"}
                                        {cell.cluster === "Novos" && "Onboarding e primeira compra"}
                                        {cell.cluster === "Em Risco" && "Reengajamento urgente"}
                                        {cell.cluster === "Hibernando" && "Campanha de reativação"}
                                        {cell.cluster === "Quase dormentes" && "Win-back agressivo"}
                                      </p>
                                    </div>

                                    {cell.clientes && cell.clientes.length > 0 && (
                                      <div>
                                        <p className="text-xs font-semibold text-zinc-700 mb-2">Amostra de clientes</p>
                                        <div className="space-y-1">
                                          {cell.clientes.map((cliente, idx) => (
                                            <p key={idx} className="text-xs text-zinc-600 truncate">{cliente}</p>
                                          ))}
                                        </div>
                                        {cell.count > 5 && (
                                          <button className="text-xs text-primary hover:underline mt-1">
                                            Ver mais ({cell.count - 5} clientes)
                                          </button>
                                        )}
                                      </div>
                                    )}
                                  </div>
                                </PopoverContent>
                              </Popover>
                            );
                          })}
                        </>
                      ))}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </main>
      </div>
    </div>
  );
};

export default AnaliseRFV;
