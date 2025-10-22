import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Header } from "@/components/Header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { toast } from "sonner";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";
import { Users, DollarSign, TrendingUp, Calendar, Layers, Target, Info as InfoIcon, ChevronDown, Trash2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { RFVCriteriaLegend } from "@/components/rfv/RFVCriteriaLegend";
import { RFVLabelToggle } from "@/components/rfv/RFVLabelToggle";
import { RFVCellDrawer } from "@/components/rfv/RFVCellDrawer";
import { RFVEducationSection } from "@/components/rfv/RFVEducationSection";
import { RFVGlossary } from "@/components/rfv/RFVGlossary";
import { segmentGlossary } from "@/data/segmentGlossary";

interface RFMSAnalysis {
  id: string;
  source: string | null;
  generated_at: string | null;
  customer_id: string | null;
  recency_days: number | null;
  frequency: number | null;
  monetary: number | null;
  sinistralidade: number | null;
  segment: string | null;
  score_total: number | null;
  prioridade: string | null;
  recomendacao: string | null;
  raw: any;
  
  // Campos de negócio
  empresa: string | null;
  status: string | null;
  motivo: string | null;
  prioridade_int: number | null;
  
  // RFM e variações
  r: number | null;
  f: number | null;
  m: number | null;
  rfm: string | null;
  recency_dias: number | null;
  
  // Métricas operacionais/comerciais
  freq30d: number | null;
  sinistralidade30: number | null;
  csat_medio: number | null;
  tempo_medio_espera_s: number | null;
  especialidade_principal: string | null;
  vidas_ativas: number | null;
  
  // Financeiro / cobrança
  mes_referencia: string | null;
  pagamento_status_mes: string | null;
  valor_total_mes: number | null;
  valor_pago_mes: number | null;
  valor_em_aberto_mes: number | null;
  faturas_mes: number | null;
  faturas_pagas_mes: number | null;
  pagante: boolean | null;
  needs_ids: boolean | null;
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
  total: number;
  pct: number;
}

interface MatrixDetail {
  customer_id: string;
  segment: string;
  r: number;
  f: number;
  m: number;
}

const segmentsBadges = {
  "Alerta": { emoji: "⚠️", class: "bg-orange-100 text-orange-700" },
  "Alto Risco": { emoji: "🔥", class: "bg-red-100 text-red-700" },
  "VIP": { emoji: "🏆", class: "bg-emerald-200 text-emerald-900" },
  "Em risco": { emoji: "💤", class: "bg-zinc-100 text-zinc-700" },
  "Campeões": { emoji: "🏆", class: "bg-emerald-200 text-emerald-900" },
  "Fiéis": { emoji: "💘", class: "bg-pink-100 text-pink-700" },
  "Promissores": { emoji: "🚀", class: "bg-cyan-100 text-cyan-700" },
  "Em Potenciais": { emoji: "🌟", class: "bg-teal-100 text-teal-700" },
  "Novos": { emoji: "🆕", class: "bg-sky-100 text-sky-700" },
  "Hibernando": { emoji: "💤", class: "bg-zinc-100 text-zinc-700" },
  "Quase dormentes": { emoji: "🌙", class: "bg-violet-200 text-white" },
};

const AdminRFMS = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [analyses, setAnalyses] = useState<RFMSAnalysis[]>([]);
  const [filteredAnalyses, setFilteredAnalyses] = useState<RFMSAnalysis[]>([]);

  // Filtros
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [selectedSegment, setSelectedSegment] = useState<string>("all");
  const [selectedEmpresa, setSelectedEmpresa] = useState<string>("all");
  const [minSinistralidade, setMinSinistralidade] = useState<string>("");
  const [maxSinistralidade, setMaxSinistralidade] = useState<string>("");

  // Drawer
  const [selectedRow, setSelectedRow] = useState<RFMSAnalysis | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  // Matriz RFV
  const [matrixData, setMatrixData] = useState<MatrixCell[]>([]);
  const [labelMode, setLabelMode] = useState<"position" | "segment">("position");
  const [selectedCell, setSelectedCell] = useState<{ r: number; fm: number; total: number } | null>(null);
  const [segmentBreakdown, setSegmentBreakdown] = useState<Record<string, Record<string, number>>>({});
  
  // Estado do glossário (colapsável)
  const [isGlossaryOpen, setIsGlossaryOpen] = useState(false);

  // Métricas
  const [metrics, setMetrics] = useState({
    totalCustomers: 0,
    avgTicket: 0,
    totalValue: 0,
    activeSegments: 0,
  });

  useEffect(() => {
    checkAuth();
  }, []);

  useEffect(() => {
    applyFilters();
  }, [analyses, startDate, endDate, selectedSegment, selectedEmpresa, minSinistralidade, maxSinistralidade]);

  useEffect(() => {
    calculateMetrics();
    loadMatrixData();
    loadSegmentBreakdown();
  }, [filteredAnalyses]);

  const checkAuth = async () => {
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        navigate("/auth");
        return;
      }

      const { data: roles } = await supabase.from("user_roles").select("role").eq("user_id", session.user.id);

      const hasAdminRole = roles?.some((r) => r.role === "admin");

      if (!hasAdminRole) {
        toast.error("Acesso negado. Apenas administradores podem acessar esta página.");
        navigate("/");
        return;
      }

      await loadAnalyses();
    } catch (error) {
      console.error("Erro ao verificar autenticação:", error);
      toast.error("Erro ao verificar permissões");
      navigate("/");
    } finally {
      setLoading(false);
    }
  };

  const loadAnalyses = async () => {
    try {
      const { data, error } = await supabase
        .from("rfms_analyses")
        .select("*")
        .neq("pagamento_status_mes", "SEM_COBRANCA")
        .order("generated_at", { ascending: false });

      if (error) throw error;

      setAnalyses((data as any) || []);
      setFilteredAnalyses((data as any) || []);
    } catch (error) {
      console.error("Erro ao carregar análises:", error);
      toast.error("Erro ao carregar dados RFMS");
    }
  };

  const deleteAnalysis = async (id: string) => {
    try {
      const { error } = await supabase
        .from("rfms_analyses")
        .delete()
        .eq("id", id);

      if (error) throw error;

      toast.success("Análise excluída com sucesso");
      await loadAnalyses();
    } catch (error) {
      console.error("Erro ao excluir análise:", error);
      toast.error("Erro ao excluir análise");
    }
  };

  const deleteClienteFromAnalyses = async (customerId: string | null) => {
    const clienteDisplay = customerId || "sem cliente definido";
    if (!confirm(`Tem certeza que deseja excluir TODAS as análises do cliente "${clienteDisplay}"?`)) {
      return;
    }

    try {
      let error;
      
      // Se customerId for null ou string vazia, buscar registros onde customer_id IS NULL
      if (!customerId) {
        const result = await supabase
          .from("rfms_analyses")
          .delete()
          .is("customer_id", null);
        error = result.error;
      } else {
        const result = await supabase
          .from("rfms_analyses")
          .delete()
          .eq("customer_id", customerId);
        error = result.error;
      }

      if (error) throw error;

      toast.success(`Todas as análises do cliente "${clienteDisplay}" foram excluídas`);
      await loadAnalyses();
    } catch (error) {
      console.error("Erro ao excluir análises do cliente:", error);
      toast.error("Erro ao excluir análises do cliente");
    }
  };

  const applyFilters = () => {
    let filtered = [...analyses];
    
    // Filtrar para manter apenas a análise mais recente de cada cliente
    const latestByCustomer = new Map<string, RFMSAnalysis>();
    filtered.forEach((analysis) => {
      const customerId = analysis.customer_id;
      if (!customerId) return;
      
      const existing = latestByCustomer.get(customerId);
      if (!existing || (analysis.generated_at && existing.generated_at && 
          new Date(analysis.generated_at) > new Date(existing.generated_at))) {
        latestByCustomer.set(customerId, analysis);
      }
    });
    
    filtered = Array.from(latestByCustomer.values());

    // Filtro por data
    if (startDate) {
      filtered = filtered.filter((a) => !a.generated_at || new Date(a.generated_at) >= new Date(startDate));
    }
    if (endDate) {
      filtered = filtered.filter((a) => !a.generated_at || new Date(a.generated_at) <= new Date(endDate));
    }

    // Filtro por segmento
    if (selectedSegment !== "all") {
      filtered = filtered.filter((a) => a.segment === selectedSegment);
    }

    // Filtro por empresa
    if (selectedEmpresa !== "all") {
      filtered = filtered.filter((a) => a.empresa === selectedEmpresa);
    }

    // Filtro por sinistralidade
    if (minSinistralidade) {
      const min = parseFloat(minSinistralidade);
      filtered = filtered.filter((a) => a.sinistralidade !== null && a.sinistralidade >= min);
    }
    if (maxSinistralidade) {
      const max = parseFloat(maxSinistralidade);
      filtered = filtered.filter((a) => a.sinistralidade !== null && a.sinistralidade <= max);
    }

    setFilteredAnalyses(filtered);
  };

  const calculateMetrics = () => {
    if (filteredAnalyses.length === 0) {
      setMetrics({ totalCustomers: 0, avgTicket: 0, totalValue: 0, activeSegments: 0 });
      return;
    }

    const uniqueCustomers = new Set(filteredAnalyses.map((a) => a.customer_id).filter(Boolean));
    const totalValue = filteredAnalyses.reduce((sum, a) => sum + (a.valor_total_mes || 0), 0);
    const avgTicket = totalValue / uniqueCustomers.size;
    const activeSegments = new Set(filteredAnalyses.map(a => a.segment).filter(Boolean)).size;

    setMetrics({
      totalCustomers: uniqueCustomers.size,
      avgTicket,
      totalValue,
      activeSegments,
    });
  };

  const loadMatrixData = async () => {
    try {
      const { data, error } = await supabase
        .from('rfv_matrix_from_pipeline_v1')
        .select('*');
      
      if (error) throw error;
      
      console.log('Matriz RFV carregada:', data);
      setMatrixData((data as any) || []);
    } catch (error) {
      console.error('Erro ao carregar matriz RFV:', error);
      toast.error('Erro ao carregar matriz RFV');
    }
  };

  const loadSegmentBreakdown = async () => {
    try {
      const { data, error } = await supabase
        .from('rfv_matrix_segment_breakdown_v1')
        .select('*');
      
      if (error) throw error;
      
      const breakdown: Record<string, Record<string, number>> = {};
      (data as any)?.forEach((item: any) => {
        const key = `${item.r}-${item.fm}`;
        if (!breakdown[key]) breakdown[key] = {};
        breakdown[key][item.segment] = item.qtd;
      });
      
      setSegmentBreakdown(breakdown);
    } catch (error) {
      console.error('Erro ao carregar distribuição por segment:', error);
    }
  };

  const getSegmentsData = (): SegmentData[] => {
    const segmentCount: Record<string, { count: number; totalValor: number }> = {};
    filteredAnalyses.forEach((a) => {
      const seg = a.segment || "Outros";
      if (!segmentCount[seg]) {
        segmentCount[seg] = { count: 0, totalValor: 0 };
      }
      segmentCount[seg].count++;
      segmentCount[seg].totalValor += (a.valor_total_mes || 0);
    });

    return Object.entries(segmentCount).map(([nome, data]) => {
      const badge = segmentsBadges[nome as keyof typeof segmentsBadges] || { emoji: "📊", class: "bg-gray-100 text-gray-700" };
      return {
        nome,
        emoji: badge.emoji,
        count: data.count,
        percentual: (data.count / filteredAnalyses.length) * 100,
        valorMedio: data.count > 0 ? data.totalValor / data.count : 0,
        badgeClass: badge.class,
      };
    });
  };

  const getCellData = (r: number, fm: number): MatrixCell | undefined => {
    return matrixData.find(cell => cell.r === r && cell.fm === fm);
  };

  const getCellLabel = (r: number, fm: number): string => {
    if (labelMode === "position") {
      return getClusterName(r, fm);
    } else {
      const key = `${r}-${fm}`;
      const segments = segmentBreakdown[key];
      if (!segments) return "-";
      
      const topSegment = Object.entries(segments)
        .sort(([, a], [, b]) => (b as number) - (a as number))[0];
      
      return topSegment?.[0] || "-";
    }
  };

  const getClusterName = (r: number, fm: number): string => {
    if (r >= 4 && fm >= 4) return "Campeões";
    if (r >= 4 && fm >= 2) return "Fiéis";
    if (r >= 3 && fm >= 3) return "Promissores";
    if (r >= 3) return "Em Potenciais";
    if (r >= 2 && fm >= 3) return "Novos";
    if (fm >= 4) return "Alto Risco";
    if (fm >= 2) return "Hibernando";
    return "Quase dormentes";
  };

  const getClusterColor = (r: number, fm: number): string => {
    // Cores baseadas no posicionamento R × FM
    if (r >= 4 && fm >= 4) return "bg-emerald-200 hover:bg-emerald-300 border-emerald-300";
    if (r >= 4 && fm >= 2) return "bg-pink-100 hover:bg-pink-200 border-pink-200";
    if (r >= 3 && fm >= 3) return "bg-cyan-100 hover:bg-cyan-200 border-cyan-200";
    if (r >= 3) return "bg-teal-100 hover:bg-teal-200 border-teal-200";
    if (r >= 2 && fm >= 3) return "bg-sky-100 hover:bg-sky-200 border-sky-200";
    if (fm >= 4) return "bg-red-100 hover:bg-red-200 border-red-200";
    if (fm >= 2) return "bg-zinc-100 hover:bg-zinc-200 border-zinc-200";
    return "bg-violet-200 hover:bg-violet-300 border-violet-300";
  };

  const getRecommendedAction = (r: number, fm: number): string => {
    if (r >= 4 && fm >= 4) return "Fidelizar e recompensar. São seus melhores clientes.";
    if (r >= 4 && fm >= 2) return "Aumentar engajamento e frequência de compras.";
    if (r >= 3 && fm >= 3) return "Nutrir relacionamento para se tornarem Campeões.";
    if (r >= 3) return "Estimular primeira compra ou aumentar ticket.";
    if (r >= 2 && fm >= 3) return "Re-engajar rapidamente antes que percam interesse.";
    if (fm >= 4) return "URGENTE: Reativar com campanhas agressivas.";
    if (fm >= 2) return "Tentar reativar com ofertas especiais.";
    return "Avaliar se vale a pena investir em reativação.";
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
  };

  const getSegmentData = () => {
    const segmentCount: Record<string, number> = {};
    filteredAnalyses.forEach((a) => {
      if (a.segment) {
        segmentCount[a.segment] = (segmentCount[a.segment] || 0) + 1;
      }
    });

    return Object.entries(segmentCount).map(([segment, count]) => ({
      segment,
      count,
    }));
  };

  const getMonetaryDistribution = () => {
    // Criar bins de score M (0-5)
    const bins = [
      { range: "M0", value: 0, count: 0 },
      { range: "M1", value: 1, count: 0 },
      { range: "M2", value: 2, count: 0 },
      { range: "M3", value: 3, count: 0 },
      { range: "M4", value: 4, count: 0 },
      { range: "M5", value: 5, count: 0 },
    ];

    filteredAnalyses.forEach((a) => {
      const monetary = a.monetary || 0;
      const bin = bins.find(b => b.value === monetary);
      if (bin) {
        bin.count++;
      }
    });

    return bins.map(({ range, count }) => ({ range, count }));
  };

  const uniqueSegments = Array.from(new Set(analyses.map((a) => a.segment).filter(Boolean)));
  const uniqueEmpresas = Array.from(new Set(analyses.map((a) => a.empresa).filter(Boolean)));

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background to-muted flex items-center justify-center">
        <p className="text-muted-foreground">Carregando...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-50">
      <Header />
      <main className="container mx-auto px-4 py-8 max-w-[1400px]">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-2xl font-semibold text-foreground">CS GLEEBEM - Análise RFMS</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Recência, Frequência, Valor Monetário e Sinistralidade
          </p>
        </div>

        {/* KPIs */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <Card className="rounded-2xl shadow-sm">
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Clientes Analisados</p>
                  <p className="text-2xl font-semibold mt-1">{metrics.totalCustomers}</p>
                </div>
                <Users className="h-8 w-8 text-primary" />
              </div>
            </CardContent>
          </Card>

          <Card className="rounded-2xl shadow-sm">
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Score M Médio</p>
                  <p className="text-2xl font-semibold mt-1">{metrics.avgTicket.toFixed(1)}</p>
                  <p className="text-xs text-muted-foreground">Score monetário (0-5)</p>
                </div>
                <DollarSign className="h-8 w-8 text-emerald-600" />
              </div>
            </CardContent>
          </Card>

          <Card className="rounded-2xl shadow-sm">
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Valor Total (12m)</p>
                  <p className="text-2xl font-semibold mt-1">{formatCurrency(metrics.totalValue)}</p>
                </div>
                <TrendingUp className="h-8 w-8 text-blue-600" />
              </div>
            </CardContent>
          </Card>

          <Card className="rounded-2xl shadow-sm">
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Segmentos Ativos</p>
                  <p className="text-2xl font-semibold mt-1">{metrics.activeSegments}</p>
                </div>
                <Layers className="h-8 w-8 text-purple-600" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Filtros */}
        <Card className="mb-6 rounded-2xl shadow-sm">
          <CardHeader className="p-5">
            <CardTitle className="text-lg">Filtros</CardTitle>
          </CardHeader>
          <CardContent className="p-5 pt-0">
            <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
              <div className="space-y-2">
                <Label htmlFor="start-date">Data Início</Label>
                <Input id="start-date" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="bg-zinc-50" />
              </div>

              <div className="space-y-2">
                <Label htmlFor="end-date">Data Fim</Label>
                <Input id="end-date" type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="bg-zinc-50" />
              </div>

              <div className="space-y-2">
                <Label htmlFor="empresa-filter">Empresa</Label>
                <Select value={selectedEmpresa} onValueChange={setSelectedEmpresa}>
                  <SelectTrigger id="empresa-filter" className="bg-zinc-50">
                    <SelectValue placeholder="Todas" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todas</SelectItem>
                    {uniqueEmpresas.map((empresa) => (
                      <SelectItem key={empresa} value={empresa!}>
                        {empresa}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="segment-filter">Segmento</Label>
                <Select value={selectedSegment} onValueChange={setSelectedSegment}>
                  <SelectTrigger id="segment-filter" className="bg-zinc-50">
                    <SelectValue placeholder="Todos" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos</SelectItem>
                    {uniqueSegments.map((seg) => (
                      <SelectItem key={seg} value={seg!}>
                        {seg}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="sinistralidade-filter">Sinistralidade (%)</Label>
                <div className="flex gap-2">
                  <Input
                    id="sinistralidade-min"
                    type="number"
                    placeholder="Min"
                    value={minSinistralidade}
                    onChange={(e) => setMinSinistralidade(e.target.value)}
                    step="0.1"
                    className="bg-zinc-50"
                  />
                  <Input
                    id="sinistralidade-max"
                    type="number"
                    placeholder="Max"
                    value={maxSinistralidade}
                    onChange={(e) => setMaxSinistralidade(e.target.value)}
                    step="0.1"
                    className="bg-zinc-50"
                  />
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Distribuição por Segmentos */}
        <Card className="mb-6 rounded-2xl shadow-sm">
          <CardHeader className="p-5">
            <CardTitle className="text-lg">Distribuição por Segmentos</CardTitle>
            <CardDescription>{filteredAnalyses.length} análise(s) encontrada(s)</CardDescription>
          </CardHeader>
          <CardContent className="p-5 pt-0">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {getSegmentsData().map((seg) => (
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
        <Card className="mb-6 rounded-2xl shadow-sm">
          <CardHeader className="p-5">
            <CardTitle className="text-lg">Matriz de Classificação RFV</CardTitle>
            <CardDescription>Recência (R) × Frequência+Monetário (FM)</CardDescription>
          </CardHeader>
          <CardContent className="p-5 pt-0">
            <div className="overflow-x-auto">
              <div className="min-w-[720px]">
                <div className="grid grid-cols-6 gap-3">
                  <div className="h-16"></div>
                  {[1, 2, 3, 4, 5].map(r => (
                    <div key={`r-${r}`} className="h-16 flex items-center justify-center font-semibold text-zinc-700">R{r}</div>
                  ))}
                  {[5, 4, 3, 2, 1].map(fm => (
                    <>
                      <div key={`fm-${fm}`} className="h-28 flex items-center justify-center font-semibold text-zinc-700">FM{fm}</div>
                      {[1, 2, 3, 4, 5].map(r => {
                        const cell = getCellData(r, fm);
                        const bgClass = getClusterColor(r, fm);
                        const label = getCellLabel(r, fm);
                        const count = cell?.total || 0;
                        
                          return (
                          <div className="relative group">
                            <div 
                              key={`${r}-${fm}`}
                              className={`h-28 rounded-xl ${bgClass} cursor-pointer transition-all flex flex-col items-center justify-center text-center p-2 border hover:shadow-lg ${count === 0 ? 'opacity-20' : ''}`}
                              onClick={() => setSelectedCell({ r, fm, total: count })}
                            >
                              <p className="text-2xl font-bold text-zinc-900 mb-1">{count}</p>
                              <p className="text-xs font-medium text-zinc-700">{label}</p>
                            </div>
                            
                            {/* Popover de informação */}
                            <Popover>
                              <PopoverTrigger asChild>
                                <button
                                  className="absolute top-1 right-1 p-1 bg-white/90 rounded-full shadow-sm hover:bg-white hover:shadow-md transition-all opacity-0 group-hover:opacity-100"
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  <InfoIcon className="h-3 w-3 text-primary" />
                                </button>
                              </PopoverTrigger>
                              <PopoverContent className="w-80" side="right">
                                <div className="space-y-3">
                                  <div>
                                    <h4 className="font-semibold text-sm mb-1">Por que empresas estão aqui</h4>
                                    <div className="text-xs text-muted-foreground space-y-1">
                                      <p>• <strong>R = {r}:</strong> {
                                        r === 5 ? "Muito recentes (≤7 dias)" :
                                        r === 4 ? "Recentes (8-14 dias)" :
                                        r === 3 ? "Moderadas (15-30 dias)" :
                                        r === 2 ? "Distantes (31-60 dias)" :
                                        "Inativos (60+ dias)"
                                      }</p>
                                      <p>• <strong>FM = {fm}:</strong> Combinação de Frequência + Valor Monetário</p>
                                      <p className="pt-1">Células com FM alto indicam clientes frequentes e/ou de alto valor.</p>
                                    </div>
                                  </div>
                                  
                                  {label && segmentGlossary[label as keyof typeof segmentGlossary] && (
                                    <div className="pt-2 border-t">
                                      <h4 className="font-semibold text-sm mb-1 flex items-center gap-1">
                                        <span>{segmentGlossary[label as keyof typeof segmentGlossary].emoji}</span>
                                        Segmento: {label}
                                      </h4>
                                      <p className="text-xs text-muted-foreground mb-2">
                                        {segmentGlossary[label as keyof typeof segmentGlossary].definicao}
                                      </p>
                                      <div className="bg-blue-50 p-2 rounded">
                                        <p className="text-xs font-medium text-blue-900 mb-1">
                                          <Target className="h-3 w-3 inline mr-1" />
                                          Ação Sugerida
                                        </p>
                                        <p className="text-xs text-blue-800">
                                          {segmentGlossary[label as keyof typeof segmentGlossary].acaoSugerida}
                                        </p>
                                      </div>
                                    </div>
                                  )}
                                </div>
                              </PopoverContent>
                            </Popover>
                          </div>
                        );
                      })}
                    </>
                  ))}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Drawer de detalhes da célula */}
        {selectedCell && (
          <RFVCellDrawer
            open={!!selectedCell}
            onOpenChange={(open) => !open && setSelectedCell(null)}
            r={selectedCell.r}
            fm={selectedCell.fm}
            total={selectedCell.total}
          />
        )}

        {/* Glossário RFV (Expansível) - Apenas conteúdo educativo */}
        <Card className="mb-6 rounded-2xl shadow-sm border-2 border-primary/20">
          <Collapsible open={isGlossaryOpen} onOpenChange={setIsGlossaryOpen}>
            <CollapsibleTrigger asChild>
              <button className="w-full p-5 flex items-center justify-between hover:bg-muted/50 transition-colors">
                <div className="flex items-center gap-2">
                  <span className="text-2xl">📘</span>
                  <h3 className="text-lg font-semibold">Entenda a Classificação RFV</h3>
                </div>
                <ChevronDown 
                  className={`h-5 w-5 text-muted-foreground transition-transform ${isGlossaryOpen ? 'rotate-180' : ''}`} 
                />
              </button>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <div className="px-5 pb-5 space-y-6">
                {/* Seção Educativa RFV */}
                <RFVEducationSection />

                {/* Legenda e Toggle */}
                <RFVCriteriaLegend />
                <RFVLabelToggle value={labelMode} onChange={setLabelMode} />

                {/* Glossário */}
                <RFVGlossary />
              </div>
            </CollapsibleContent>
          </Collapsible>
        </Card>

        {/* Gráficos */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          <Card className="rounded-2xl shadow-sm">
            <CardHeader className="p-5">
              <CardTitle className="text-lg">Distribuição por Segmento</CardTitle>
            </CardHeader>
            <CardContent className="p-5 pt-0">
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={getSegmentData()}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="segment" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="count" fill="hsl(var(--primary))" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card className="rounded-2xl shadow-sm">
            <CardHeader className="p-5">
              <CardTitle className="text-lg">Distribuição Monetária (Score M)</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={getMonetaryDistribution()}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="range" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="count" fill="hsl(var(--chart-2))" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>

        {/* Tabela */}
        <Card>
          <CardHeader>
            <CardTitle>Registros RFMS</CardTitle>
            <CardDescription>{filteredAnalyses.length} análise(s) encontrada(s)</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Data</TableHead>
                    <TableHead>Cliente</TableHead>
                    <TableHead>Empresa</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>RFM</TableHead>
                    <TableHead>R</TableHead>
                    <TableHead>F</TableHead>
                    <TableHead>M</TableHead>
                    <TableHead>Segmento</TableHead>
                    <TableHead>Prioridade</TableHead>
                    <TableHead>Vidas Ativas</TableHead>
                    <TableHead>Freq. 30d</TableHead>
                    <TableHead>Sinistr. %</TableHead>
                    <TableHead>CSAT</TableHead>
                    <TableHead>Esp. Principal</TableHead>
                    <TableHead>Mês Ref.</TableHead>
                    <TableHead>Status Pag.</TableHead>
                    <TableHead>Valor Total</TableHead>
                    <TableHead>Valor Pago</TableHead>
                    <TableHead>Em Aberto</TableHead>
                    <TableHead>Pagante</TableHead>
                    <TableHead className="w-[100px]">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredAnalyses.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={22} className="text-center text-muted-foreground">
                        Nenhum registro encontrado
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredAnalyses.map((row) => (
                      <TableRow
                        key={row.id}
                        className="hover:bg-muted/50"
                      >
                        <TableCell
                          className="cursor-pointer"
                          onClick={() => {
                            setSelectedRow(row);
                            setIsDrawerOpen(true);
                          }}
                        >
                          {row.generated_at ? new Date(row.generated_at).toLocaleDateString("pt-BR") : "-"}
                        </TableCell>
                        <TableCell
                          className="cursor-pointer"
                          onClick={() => {
                            setSelectedRow(row);
                            setIsDrawerOpen(true);
                          }}
                        >{row.customer_id || "-"}</TableCell>
                        <TableCell
                          className="cursor-pointer"
                          onClick={() => {
                            setSelectedRow(row);
                            setIsDrawerOpen(true);
                          }}
                        >{row.empresa || "-"}</TableCell>
                        <TableCell
                          className="cursor-pointer"
                          onClick={() => {
                            setSelectedRow(row);
                            setIsDrawerOpen(true);
                          }}
                        >{row.status || "-"}</TableCell>
                        <TableCell
                          className="cursor-pointer"
                          onClick={() => {
                            setSelectedRow(row);
                            setIsDrawerOpen(true);
                          }}
                        >{row.rfm || "-"}</TableCell>
                        <TableCell
                          className="cursor-pointer"
                          onClick={() => {
                            setSelectedRow(row);
                            setIsDrawerOpen(true);
                          }}
                        >{row.r ?? "-"}</TableCell>
                        <TableCell
                          className="cursor-pointer"
                          onClick={() => {
                            setSelectedRow(row);
                            setIsDrawerOpen(true);
                          }}
                        >{row.f ?? "-"}</TableCell>
                        <TableCell
                          className="cursor-pointer"
                          onClick={() => {
                            setSelectedRow(row);
                            setIsDrawerOpen(true);
                          }}
                        >{row.m ?? "-"}</TableCell>
                        <TableCell
                          className="cursor-pointer"
                          onClick={() => {
                            setSelectedRow(row);
                            setIsDrawerOpen(true);
                          }}
                        >{row.segment || "-"}</TableCell>
                        <TableCell
                          className="cursor-pointer"
                          onClick={() => {
                            setSelectedRow(row);
                            setIsDrawerOpen(true);
                          }}
                        >{row.prioridade_int ?? "-"}</TableCell>
                        <TableCell
                          className="cursor-pointer"
                          onClick={() => {
                            setSelectedRow(row);
                            setIsDrawerOpen(true);
                          }}
                        >{row.vidas_ativas ?? "-"}</TableCell>
                        <TableCell
                          className="cursor-pointer"
                          onClick={() => {
                            setSelectedRow(row);
                            setIsDrawerOpen(true);
                          }}
                        >{row.freq30d ?? "-"}</TableCell>
                        <TableCell
                          className="cursor-pointer"
                          onClick={() => {
                            setSelectedRow(row);
                            setIsDrawerOpen(true);
                          }}
                        >{row.sinistralidade != null ? `${row.sinistralidade.toFixed(1)}%` : "-"}</TableCell>
                        <TableCell
                          className="cursor-pointer"
                          onClick={() => {
                            setSelectedRow(row);
                            setIsDrawerOpen(true);
                          }}
                        >{row.csat_medio != null ? row.csat_medio.toFixed(2) : "-"}</TableCell>
                        <TableCell
                          className="cursor-pointer"
                          onClick={() => {
                            setSelectedRow(row);
                            setIsDrawerOpen(true);
                          }}
                        >{row.especialidade_principal || "-"}</TableCell>
                        <TableCell
                          className="cursor-pointer"
                          onClick={() => {
                            setSelectedRow(row);
                            setIsDrawerOpen(true);
                          }}
                        >{row.mes_referencia || "-"}</TableCell>
                        <TableCell
                          className="cursor-pointer"
                          onClick={() => {
                            setSelectedRow(row);
                            setIsDrawerOpen(true);
                          }}
                        >{row.pagamento_status_mes || "-"}</TableCell>
                        <TableCell
                          className="cursor-pointer"
                          onClick={() => {
                            setSelectedRow(row);
                            setIsDrawerOpen(true);
                          }}
                        >{row.valor_total_mes != null ? `R$ ${row.valor_total_mes.toFixed(2)}` : "-"}</TableCell>
                        <TableCell
                          className="cursor-pointer"
                          onClick={() => {
                            setSelectedRow(row);
                            setIsDrawerOpen(true);
                          }}
                        >{row.valor_pago_mes != null ? `R$ ${row.valor_pago_mes.toFixed(2)}` : "-"}</TableCell>
                        <TableCell
                          className="cursor-pointer"
                          onClick={() => {
                            setSelectedRow(row);
                            setIsDrawerOpen(true);
                          }}
                        >{row.valor_em_aberto_mes != null ? `R$ ${row.valor_em_aberto_mes.toFixed(2)}` : "-"}</TableCell>
                        <TableCell
                          className="cursor-pointer"
                          onClick={() => {
                            setSelectedRow(row);
                            setIsDrawerOpen(true);
                          }}
                        >{row.pagante ? "Sim" : "Não"}</TableCell>
                        <TableCell>
                          <div className="flex gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={(e) => {
                                e.stopPropagation();
                                if (confirm(`Deseja excluir a análise do cliente ${row.customer_id}?`)) {
                                  deleteAnalysis(row.id);
                                }
                              }}
                              className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10"
                              title="Excluir esta análise"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={(e) => {
                                e.stopPropagation();
                                deleteClienteFromAnalyses(row.customer_id!);
                              }}
                              className="h-8 px-2 text-xs text-orange-600 hover:text-orange-700 hover:bg-orange-50"
                              title="Excluir todas as análises deste cliente"
                            >
                              <Trash2 className="h-3 w-3 mr-1" />
                              Cliente
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>

        {/* Drawer de Detalhes */}
        <Sheet open={isDrawerOpen} onOpenChange={setIsDrawerOpen}>
          <SheetContent className="overflow-y-auto">
            <SheetHeader>
              <SheetTitle>Detalhes da Análise RFMS</SheetTitle>
              <SheetDescription>Cliente: {selectedRow?.customer_id || "N/A"}</SheetDescription>
            </SheetHeader>

            {selectedRow && (
              <div className="mt-6 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="font-semibold">Gerado em:</Label>
                    <p className="text-sm text-muted-foreground">
                      {selectedRow.generated_at ? new Date(selectedRow.generated_at).toLocaleString("pt-BR") : "-"}
                    </p>
                  </div>

                  <div>
                    <Label className="font-semibold">Fonte:</Label>
                    <p className="text-sm text-muted-foreground">{selectedRow.source || "-"}</p>
                  </div>

                  <div>
                    <Label className="font-semibold">Empresa:</Label>
                    <p className="text-sm text-muted-foreground">{selectedRow.empresa || "-"}</p>
                  </div>

                  <div>
                    <Label className="font-semibold">Status:</Label>
                    <p className="text-sm text-muted-foreground">{selectedRow.status || "-"}</p>
                  </div>

                  <div>
                    <Label className="font-semibold">Motivo:</Label>
                    <p className="text-sm text-muted-foreground">{selectedRow.motivo || "-"}</p>
                  </div>

                  <div>
                    <Label className="font-semibold">Prioridade:</Label>
                    <p className="text-sm text-muted-foreground">{selectedRow.prioridade_int ?? "-"}</p>
                  </div>

                  <div className="col-span-2">
                    <Label className="font-semibold">Recomendação:</Label>
                    <p className="text-sm text-muted-foreground">{selectedRow.recomendacao || "-"}</p>
                  </div>

                  <div>
                    <Label className="font-semibold">RFM:</Label>
                    <p className="text-sm text-muted-foreground">{selectedRow.rfm || "-"}</p>
                  </div>

                  <div>
                    <Label className="font-semibold">Score R:</Label>
                    <p className="text-sm text-muted-foreground">{selectedRow.r ?? "-"}</p>
                  </div>

                  <div>
                    <Label className="font-semibold">Score F:</Label>
                    <p className="text-sm text-muted-foreground">{selectedRow.f ?? "-"}</p>
                  </div>

                  <div>
                    <Label className="font-semibold">Score M:</Label>
                    <p className="text-sm text-muted-foreground">{selectedRow.m ?? "-"}</p>
                  </div>

                  <div>
                    <Label className="font-semibold">Recência (dias):</Label>
                    <p className="text-sm text-muted-foreground">{selectedRow.recency_dias ?? "-"}</p>
                  </div>

                  <div>
                    <Label className="font-semibold">Freq. 30 dias:</Label>
                    <p className="text-sm text-muted-foreground">{selectedRow.freq30d ?? "-"}</p>
                  </div>

                  <div>
                    <Label className="font-semibold">Sinistralidade 30d:</Label>
                    <p className="text-sm text-muted-foreground">
                      {selectedRow.sinistralidade30 != null ? `${selectedRow.sinistralidade30.toFixed(1)}%` : "-"}
                    </p>
                  </div>

                  <div>
                    <Label className="font-semibold">Sinistralidade:</Label>
                    <p className="text-sm text-muted-foreground">
                      {selectedRow.sinistralidade != null ? `${selectedRow.sinistralidade.toFixed(1)}%` : "-"}
                    </p>
                  </div>

                  <div>
                    <Label className="font-semibold">CSAT Médio:</Label>
                    <p className="text-sm text-muted-foreground">
                      {selectedRow.csat_medio != null ? selectedRow.csat_medio.toFixed(2) : "-"}
                    </p>
                  </div>

                  <div>
                    <Label className="font-semibold">Tempo Médio Espera (s):</Label>
                    <p className="text-sm text-muted-foreground">{selectedRow.tempo_medio_espera_s ?? "-"}</p>
                  </div>

                  <div>
                    <Label className="font-semibold">Especialidade Principal:</Label>
                    <p className="text-sm text-muted-foreground">{selectedRow.especialidade_principal || "-"}</p>
                  </div>

                  <div>
                    <Label className="font-semibold">Vidas Ativas:</Label>
                    <p className="text-sm text-muted-foreground">{selectedRow.vidas_ativas ?? "-"}</p>
                  </div>

                  <div>
                    <Label className="font-semibold">Mês Referência:</Label>
                    <p className="text-sm text-muted-foreground">{selectedRow.mes_referencia || "-"}</p>
                  </div>

                  <div>
                    <Label className="font-semibold">Status Pagamento:</Label>
                    <p className="text-sm text-muted-foreground">{selectedRow.pagamento_status_mes || "-"}</p>
                  </div>

                  <div>
                    <Label className="font-semibold">Valor Total Mês:</Label>
                    <p className="text-sm text-muted-foreground">
                      {selectedRow.valor_total_mes != null ? `R$ ${selectedRow.valor_total_mes.toFixed(2)}` : "-"}
                    </p>
                  </div>

                  <div>
                    <Label className="font-semibold">Valor Pago Mês:</Label>
                    <p className="text-sm text-muted-foreground">
                      {selectedRow.valor_pago_mes != null ? `R$ ${selectedRow.valor_pago_mes.toFixed(2)}` : "-"}
                    </p>
                  </div>

                  <div>
                    <Label className="font-semibold">Valor Em Aberto:</Label>
                    <p className="text-sm text-muted-foreground">
                      {selectedRow.valor_em_aberto_mes != null ? `R$ ${selectedRow.valor_em_aberto_mes.toFixed(2)}` : "-"}
                    </p>
                  </div>

                  <div>
                    <Label className="font-semibold">Faturas Mês:</Label>
                    <p className="text-sm text-muted-foreground">{selectedRow.faturas_mes ?? "-"}</p>
                  </div>

                  <div>
                    <Label className="font-semibold">Faturas Pagas Mês:</Label>
                    <p className="text-sm text-muted-foreground">{selectedRow.faturas_pagas_mes ?? "-"}</p>
                  </div>

                  <div>
                    <Label className="font-semibold">Pagante:</Label>
                    <p className="text-sm text-muted-foreground">{selectedRow.pagante ? "Sim" : "Não"}</p>
                  </div>

                  <div>
                    <Label className="font-semibold">Needs IDs:</Label>
                    <p className="text-sm text-muted-foreground">{selectedRow.needs_ids ? "Sim" : "Não"}</p>
                  </div>
                </div>

                <div className="mt-6">
                  <Label className="font-semibold">Dados Brutos (JSON):</Label>
                  <pre className="mt-2 p-3 bg-muted rounded text-xs overflow-x-auto">
                    {JSON.stringify(selectedRow.raw, null, 2)}
                  </pre>
                </div>
              </div>
            )}
          </SheetContent>
        </Sheet>
      </main>
    </div>
  );
};

export default AdminRFMS;
