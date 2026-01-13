import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Tooltip as UITooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { toast } from "sonner";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, Legend, ResponsiveContainer } from "recharts";
import { Users, DollarSign, TrendingUp, Layers, Target, Info as InfoIcon, ChevronDown, Trash2, AlertTriangle, TrendingDown, HelpCircle, Settings2, X, Plus } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { RFVCriteriaLegend } from "@/components/rfv/RFVCriteriaLegend";
import { RFVLabelToggle } from "@/components/rfv/RFVLabelToggle";
import { RFVCellDrawer } from "@/components/rfv/RFVCellDrawer";
import { RFVEducationSection } from "@/components/rfv/RFVEducationSection";
import { RFVGlossary } from "@/components/rfv/RFVGlossary";
import { segmentGlossary } from "@/data/segmentGlossary";

// Interface atualizada para RFMS Enriquecido (usando view rfms_enriched)
interface RFMSAnalysis {
  id: string;
  source: string | null;
  generated_at: string | null;
  customer_id: string | null;
  empresa: string | null;
  segment: string | null;
  status: string | null;
  motivo: string | null;
  recomendacao: string | null;
  
  // R - Recência (original e corrigido)
  r_original: number | null;
  recency_days: number | null;
  dias_calculado: number | null;
  r_corrigido: number | null;
  
  // F - Frequência
  f: number | null;
  frequency: number | null;
  freq30d: number | null;
  
  // M - Monetário (original e enriquecido)
  m_original: number | null;
  monetary: number | null;
  valor_total_mes: number | null;
  m_enriquecido: number | null;
  
  // Dados de adimplência
  taxa_pagamento: number | null;
  total_atrasado: number | null;
  inadimplente: boolean | null;
  
  // Dados de vidas
  vidas_atual: number | null;
  vidas_anterior: number | null;
  variacao_vidas: number | null;
  perdendo_vidas: boolean | null;
  
  // S - Sinistralidade
  sinistralidade: number | null;
  sinistralidade30: number | null;
  
  // Score RFM recalculado
  rfm_enriquecido: string | null;
  
  // Outros campos
  csat_medio: number | null;
  tempo_medio_espera_s: number | null;
  vidas_webhook: number | null;
  pagamento_status_mes: string | null;
  raw: any;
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

const segmentsBadges = {
  "Alerta": { emoji: "⚠️", class: "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300" },
  "Alto Risco": { emoji: "🔥", class: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300" },
  "VIP": { emoji: "🏆", class: "bg-emerald-200 text-emerald-900 dark:bg-emerald-900/30 dark:text-emerald-300" },
  "Em risco": { emoji: "💤", class: "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300" },
  "Campeões": { emoji: "🏆", class: "bg-emerald-200 text-emerald-900 dark:bg-emerald-900/30 dark:text-emerald-300" },
  "Fiéis": { emoji: "💘", class: "bg-pink-100 text-pink-700 dark:bg-pink-900/30 dark:text-pink-300" },
  "Promissores": { emoji: "🚀", class: "bg-cyan-100 text-cyan-700 dark:bg-cyan-900/30 dark:text-cyan-300" },
  "Em Potenciais": { emoji: "🌟", class: "bg-teal-100 text-teal-700 dark:bg-teal-900/30 dark:text-teal-300" },
  "Novos": { emoji: "🆕", class: "bg-sky-100 text-sky-700 dark:bg-sky-900/30 dark:text-sky-300" },
  "Hibernando": { emoji: "💤", class: "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300" },
  "Quase dormentes": { emoji: "🌙", class: "bg-violet-200 text-violet-800 dark:bg-violet-900/30 dark:text-violet-300" },
};

interface HealthExclusion {
  id: string;
  customer_id: string;
  empresa: string | null;
  reason: string | null;
  excluded_by: string | null;
  created_at: string;
}

export const RFMSAnalysis = () => {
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
  const [isGlossaryOpen, setIsGlossaryOpen] = useState(false);

  // Exclusões do cálculo de saúde
  const [healthExclusions, setHealthExclusions] = useState<HealthExclusion[]>([]);
  const [isExclusionsOpen, setIsExclusionsOpen] = useState(false);

  // Métricas
  const [metrics, setMetrics] = useState({
    totalCustomers: 0,
    avgTicket: 0,
    totalValue: 0,
    activeSegments: 0,
  });

  useEffect(() => {
    loadAnalyses();
    loadHealthExclusions();
  }, []);

  useEffect(() => {
    applyFilters();
  }, [analyses, startDate, endDate, selectedSegment, selectedEmpresa, minSinistralidade, maxSinistralidade]);

  useEffect(() => {
    calculateMetrics();
    loadMatrixData();
    loadSegmentBreakdown();
  }, [filteredAnalyses]);

  const loadHealthExclusions = async () => {
    try {
      const { data, error } = await supabase
        .from("rfms_health_exclusions")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;
      setHealthExclusions((data as HealthExclusion[]) || []);
    } catch (error) {
      console.error("Erro ao carregar exclusões:", error);
    }
  };

  const excludeFromHealth = async (customerId: string, empresa: string | null) => {
    try {
      const { data: userData } = await supabase.auth.getUser();
      const { error } = await supabase
        .from("rfms_health_exclusions")
        .insert({
          customer_id: customerId,
          empresa: empresa,
          reason: "Fora da carteira",
          excluded_by: userData.user?.email || null,
        });

      if (error) throw error;
      toast.success(`${empresa || customerId} excluída do cálculo de saúde`);
      await loadHealthExclusions();
    } catch (error: any) {
      if (error?.code === "23505") {
        toast.error("Esta empresa já está excluída");
      } else {
        console.error("Erro ao excluir empresa:", error);
        toast.error("Erro ao excluir empresa do cálculo");
      }
    }
  };

  const includeInHealth = async (exclusionId: string) => {
    try {
      const { error } = await supabase
        .from("rfms_health_exclusions")
        .delete()
        .eq("id", exclusionId);

      if (error) throw error;
      toast.success("Empresa incluída novamente no cálculo de saúde");
      await loadHealthExclusions();
    } catch (error) {
      console.error("Erro ao incluir empresa:", error);
      toast.error("Erro ao incluir empresa no cálculo");
    }
  };

  const loadAnalyses = async () => {
    try {
      setLoading(true);
      // Usa a view rfms_enriched que cruza dados de adimplência e vidas
      const { data, error } = await supabase
        .from("rfms_enriched" as any)
        .select("*")
        .order("generated_at", { ascending: false });

      if (error) throw error;

      setAnalyses((data as any) || []);
      setFilteredAnalyses((data as any) || []);
    } catch (error) {
      console.error("Erro ao carregar análises:", error);
      toast.error("Erro ao carregar dados RFMS");
    } finally {
      setLoading(false);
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

    if (startDate) {
      filtered = filtered.filter((a) => !a.generated_at || new Date(a.generated_at) >= new Date(startDate));
    }
    if (endDate) {
      filtered = filtered.filter((a) => !a.generated_at || new Date(a.generated_at) <= new Date(endDate));
    }
    if (selectedSegment !== "all") {
      filtered = filtered.filter((a) => a.segment === selectedSegment);
    }
    if (selectedEmpresa !== "all") {
      filtered = filtered.filter((a) => a.empresa === selectedEmpresa);
    }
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
      const badge = segmentsBadges[nome as keyof typeof segmentsBadges] || { emoji: "📊", class: "bg-muted text-muted-foreground" };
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
    if (r >= 4 && fm >= 4) return "bg-emerald-200 hover:bg-emerald-300 border-emerald-300 dark:bg-emerald-900/50 dark:hover:bg-emerald-900/70 dark:border-emerald-700";
    if (r >= 4 && fm >= 2) return "bg-pink-100 hover:bg-pink-200 border-pink-200 dark:bg-pink-900/50 dark:hover:bg-pink-900/70 dark:border-pink-700";
    if (r >= 3 && fm >= 3) return "bg-cyan-100 hover:bg-cyan-200 border-cyan-200 dark:bg-cyan-900/50 dark:hover:bg-cyan-900/70 dark:border-cyan-700";
    if (r >= 3) return "bg-teal-100 hover:bg-teal-200 border-teal-200 dark:bg-teal-900/50 dark:hover:bg-teal-900/70 dark:border-teal-700";
    if (r >= 2 && fm >= 3) return "bg-sky-100 hover:bg-sky-200 border-sky-200 dark:bg-sky-900/50 dark:hover:bg-sky-900/70 dark:border-sky-700";
    if (fm >= 4) return "bg-red-100 hover:bg-red-200 border-red-200 dark:bg-red-900/50 dark:hover:bg-red-900/70 dark:border-red-700";
    if (fm >= 2) return "bg-zinc-100 hover:bg-zinc-200 border-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 dark:border-zinc-600";
    return "bg-violet-200 hover:bg-violet-300 border-violet-300 dark:bg-violet-900/50 dark:hover:bg-violet-900/70 dark:border-violet-700";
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
    const bins = [
      { range: "M0", value: 0, count: 0 },
      { range: "M1", value: 1, count: 0 },
      { range: "M2", value: 2, count: 0 },
      { range: "M3", value: 3, count: 0 },
      { range: "M4", value: 4, count: 0 },
      { range: "M5", value: 5, count: 0 },
    ];

    filteredAnalyses.forEach((a) => {
      const monetary = a.m_enriquecido || 0;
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
      <div className="flex items-center justify-center py-12">
        <p className="text-muted-foreground">Carregando análise RFMS...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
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

      {/* Widget Saúde das Empresas */}
      {(() => {
        const riskSegments = ["Alto Risco", "Alerta", "Em risco"];
        const healthySegments = ["Campeões", "Fiéis", "Promissores", "Em Potenciais", "Novos", "VIP"];
        const excludedCustomerIds = new Set(healthExclusions.map(e => e.customer_id));
        
        // Filtrar empresas para o cálculo de saúde (exclui as marcadas)
        const healthAnalyses = filteredAnalyses.filter(a => !excludedCustomerIds.has(a.customer_id || ""));
        const excludedAnalyses = filteredAnalyses.filter(a => excludedCustomerIds.has(a.customer_id || ""));
        
        const atRiskCount = healthAnalyses.filter(a => riskSegments.includes(a.segment || "")).length;
        const healthyCount = healthAnalyses.length - atRiskCount;
        const atRiskPct = healthAnalyses.length > 0 ? (atRiskCount / healthAnalyses.length) * 100 : 0;
        const healthyPct = healthAnalyses.length > 0 ? (healthyCount / healthAnalyses.length) * 100 : 0;

        return (
          <Card className="rounded-2xl shadow-sm">
            <CardHeader className="p-5 pb-3">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Target className="h-5 w-5 text-primary" />
                    Saúde das Empresas
                  </CardTitle>
                  <CardDescription>
                    Visão geral do status de saúde dos clientes
                    {healthExclusions.length > 0 && (
                      <span className="ml-2 text-orange-600 dark:text-orange-400">
                        ({healthExclusions.length} excluída{healthExclusions.length > 1 ? "s" : ""})
                      </span>
                    )}
                  </CardDescription>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setIsExclusionsOpen(!isExclusionsOpen)}
                  className="gap-2"
                >
                  <Settings2 className="h-4 w-4" />
                  Gerenciar
                </Button>
              </div>
            </CardHeader>
            <CardContent className="p-5 pt-0 space-y-4">
              {/* Gerenciador de exclusões */}
              <Collapsible open={isExclusionsOpen} onOpenChange={setIsExclusionsOpen}>
                <CollapsibleContent className="space-y-3">
                  <div className="p-4 rounded-xl bg-orange-50 dark:bg-orange-900/20 border border-orange-200 dark:border-orange-800">
                    <p className="text-sm font-medium text-orange-700 dark:text-orange-400 mb-3">
                      Empresas excluídas do cálculo de saúde:
                    </p>
                    
                    {healthExclusions.length === 0 ? (
                      <p className="text-sm text-muted-foreground">Nenhuma empresa excluída.</p>
                    ) : (
                      <div className="space-y-2 max-h-40 overflow-y-auto">
                        {healthExclusions.map((exclusion) => (
                          <div key={exclusion.id} className="flex items-center justify-between p-2 bg-background rounded-lg">
                            <div>
                              <span className="text-sm font-medium">{exclusion.empresa || exclusion.customer_id}</span>
                              {exclusion.reason && (
                                <span className="text-xs text-muted-foreground ml-2">({exclusion.reason})</span>
                              )}
                            </div>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7 text-red-500 hover:text-red-700 hover:bg-red-100"
                              onClick={() => includeInHealth(exclusion.id)}
                            >
                              <X className="h-4 w-4" />
                            </Button>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Adicionar exclusão */}
                    <div className="mt-3 pt-3 border-t border-orange-200 dark:border-orange-700">
                      <p className="text-xs text-muted-foreground mb-2">Adicionar empresa à exclusão:</p>
                      <div className="flex gap-2">
                        <Select onValueChange={(customerId) => {
                          const empresa = filteredAnalyses.find(a => a.customer_id === customerId);
                          if (customerId) excludeFromHealth(customerId, empresa?.empresa || null);
                        }}>
                          <SelectTrigger className="flex-1 bg-background">
                            <SelectValue placeholder="Selecione uma empresa..." />
                          </SelectTrigger>
                          <SelectContent>
                            {filteredAnalyses
                              .filter(a => a.customer_id && !excludedCustomerIds.has(a.customer_id))
                              .map((a) => (
                                <SelectItem key={a.customer_id} value={a.customer_id!}>
                                  {a.empresa || a.customer_id}
                                </SelectItem>
                              ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </div>
                </CollapsibleContent>
              </Collapsible>

              <TooltipProvider>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Saudáveis */}
                  <div className="flex items-center gap-4 p-4 rounded-xl bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800">
                    <div className="flex-shrink-0 w-16 h-16 rounded-full bg-emerald-100 dark:bg-emerald-900/40 flex items-center justify-center">
                      <span className="text-2xl font-bold text-emerald-700 dark:text-emerald-400">
                        {healthyPct.toFixed(0)}%
                      </span>
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-1.5">
                        <p className="text-sm font-medium text-emerald-700 dark:text-emerald-400">Saudáveis</p>
                        <UITooltip>
                          <TooltipTrigger asChild>
                            <HelpCircle className="h-3.5 w-3.5 text-emerald-500 cursor-help" />
                          </TooltipTrigger>
                          <TooltipContent side="top" className="max-w-xs">
                            <p className="font-medium mb-1">Segmentos Saudáveis:</p>
                            <ul className="text-xs space-y-0.5">
                              <li>🏆 <strong>Campeões</strong> - Alta recência e valor</li>
                              <li>💘 <strong>Fiéis</strong> - Clientes leais e engajados</li>
                              <li>🚀 <strong>Promissores</strong> - Potencial de crescimento</li>
                              <li>🌟 <strong>Em Potenciais</strong> - Boas perspectivas</li>
                              <li>🆕 <strong>Novos</strong> - Clientes recentes</li>
                              <li>🏆 <strong>VIP</strong> - Clientes premium</li>
                            </ul>
                          </TooltipContent>
                        </UITooltip>
                      </div>
                      <p className="text-2xl font-bold text-emerald-900 dark:text-emerald-300">{healthyCount}</p>
                      <p className="text-xs text-emerald-600 dark:text-emerald-500">empresas em bom estado</p>
                    </div>
                    <TrendingUp className="h-8 w-8 text-emerald-500" />
                  </div>

                  {/* Em Risco */}
                  <div className="flex items-center gap-4 p-4 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800">
                    <div className="flex-shrink-0 w-16 h-16 rounded-full bg-red-100 dark:bg-red-900/40 flex items-center justify-center">
                      <span className="text-2xl font-bold text-red-700 dark:text-red-400">
                        {atRiskPct.toFixed(0)}%
                      </span>
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-1.5">
                        <p className="text-sm font-medium text-red-700 dark:text-red-400">Em Risco</p>
                        <UITooltip>
                          <TooltipTrigger asChild>
                            <HelpCircle className="h-3.5 w-3.5 text-red-500 cursor-help" />
                          </TooltipTrigger>
                          <TooltipContent side="top" className="max-w-xs">
                            <p className="font-medium mb-1">Segmentos em Risco:</p>
                            <ul className="text-xs space-y-0.5">
                              <li>🔥 <strong>Alto Risco</strong> - Clientes inativos com alto valor histórico</li>
                              <li>⚠️ <strong>Alerta</strong> - Sinais de desengajamento</li>
                              <li>💤 <strong>Em risco</strong> - Baixa atividade recente</li>
                            </ul>
                            <p className="text-xs mt-2 text-muted-foreground">Esses clientes precisam de atenção imediata para evitar churn.</p>
                          </TooltipContent>
                        </UITooltip>
                      </div>
                      <p className="text-2xl font-bold text-red-900 dark:text-red-300">{atRiskCount}</p>
                      <p className="text-xs text-red-600 dark:text-red-500">empresas precisam de atenção</p>
                    </div>
                    <AlertTriangle className="h-8 w-8 text-red-500" />
                  </div>
                </div>
              </TooltipProvider>

              {/* Barra de Progresso Visual */}
              <div className="mt-4">
                <div className="flex h-3 rounded-full overflow-hidden bg-muted">
                  <div 
                    className="bg-emerald-500 transition-all duration-500"
                    style={{ width: `${healthyPct}%` }}
                  />
                  <div 
                    className="bg-red-500 transition-all duration-500"
                    style={{ width: `${atRiskPct}%` }}
                  />
                </div>
                <div className="flex justify-between mt-2 text-xs text-muted-foreground">
                  <span>Saudáveis: {healthyPct.toFixed(1)}%</span>
                  <span>Em Risco: {atRiskPct.toFixed(1)}%</span>
                </div>
              </div>
            </CardContent>
          </Card>
        );
      })()}

      {/* Filtros */}
      <Card className="rounded-2xl shadow-sm">
        <CardHeader className="p-5">
          <CardTitle className="text-lg">Filtros</CardTitle>
        </CardHeader>
        <CardContent className="p-5 pt-0">
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
            <div className="space-y-2">
              <Label htmlFor="start-date">Data Início</Label>
              <Input id="start-date" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="bg-muted" />
            </div>

            <div className="space-y-2">
              <Label htmlFor="end-date">Data Fim</Label>
              <Input id="end-date" type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="bg-muted" />
            </div>

            <div className="space-y-2">
              <Label htmlFor="empresa-filter">Empresa</Label>
              <Select value={selectedEmpresa} onValueChange={setSelectedEmpresa}>
                <SelectTrigger id="empresa-filter" className="bg-muted">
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
                <SelectTrigger id="segment-filter" className="bg-muted">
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
                  className="bg-muted"
                />
                <Input
                  id="sinistralidade-max"
                  type="number"
                  placeholder="Max"
                  value={maxSinistralidade}
                  onChange={(e) => setMaxSinistralidade(e.target.value)}
                  step="0.1"
                  className="bg-muted"
                />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Distribuição por Segmentos */}
      <Card className="rounded-2xl shadow-sm">
        <CardHeader className="p-5">
          <CardTitle className="text-lg">Distribuição por Segmentos</CardTitle>
          <CardDescription>{filteredAnalyses.length} análise(s) encontrada(s)</CardDescription>
        </CardHeader>
        <CardContent className="p-5 pt-0">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {getSegmentsData().map((seg) => (
              <div key={seg.nome} className="p-4 border border-border rounded-xl bg-card hover:shadow-md transition-shadow">
                <Badge className={`${seg.badgeClass} mb-3`}>
                  <span className="mr-1">{seg.emoji}</span>
                  {seg.nome}
                </Badge>
                <p className="text-2xl font-bold text-foreground">{seg.count}</p>
                <p className="text-sm text-muted-foreground">{seg.percentual.toFixed(1)}% do total</p>
                <p className="text-xs text-muted-foreground/70 mt-2">Valor médio: {formatCurrency(seg.valorMedio)}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Matriz RFV 5x5 */}
      <Card className="rounded-2xl shadow-sm">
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
                  <div key={`r-${r}`} className="h-16 flex items-center justify-center font-semibold text-foreground">R{r}</div>
                ))}
                {[5, 4, 3, 2, 1].map(fm => (
                  <>
                    <div key={`fm-${fm}`} className="h-28 flex items-center justify-center font-semibold text-foreground">FM{fm}</div>
                    {[1, 2, 3, 4, 5].map(r => {
                      const cell = getCellData(r, fm);
                      const bgClass = getClusterColor(r, fm);
                      const label = getCellLabel(r, fm);
                      const count = cell?.total || 0;
                      
                      return (
                        <div key={`${r}-${fm}`} className="relative group">
                          <div 
                            className={`h-28 rounded-xl ${bgClass} cursor-pointer transition-all flex flex-col items-center justify-center text-center p-2 border hover:shadow-lg ${count === 0 ? 'opacity-20' : ''}`}
                            onClick={() => setSelectedCell({ r, fm, total: count })}
                          >
                            <p className="text-2xl font-bold text-foreground mb-1">{count}</p>
                            <p className="text-xs font-medium text-foreground/80">{label}</p>
                          </div>
                          
                          <Popover>
                            <PopoverTrigger asChild>
                              <button
                                className="absolute top-1 right-1 p-1 bg-background/90 rounded-full shadow-sm hover:bg-background hover:shadow-md transition-all opacity-0 group-hover:opacity-100"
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

      {/* Glossário RFV (Expansível) */}
      <Card className="rounded-2xl shadow-sm border-2 border-primary/20">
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
              <RFVEducationSection />
              <RFVCriteriaLegend />
              <RFVLabelToggle value={labelMode} onChange={setLabelMode} />
              <RFVGlossary />
            </div>
          </CollapsibleContent>
        </Collapsible>
      </Card>

      {/* Gráficos */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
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
                <RechartsTooltip />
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
                <RechartsTooltip />
                <Legend />
                <Bar dataKey="count" fill="hsl(var(--chart-2))" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Tabela abreviada - link para ver detalhes completos */}
      <Card>
        <CardHeader>
          <CardTitle>Registros RFMS Recentes</CardTitle>
          <CardDescription>
            {filteredAnalyses.length} análise(s) encontrada(s)
            {filteredAnalyses.length > 10 && " - Mostrando primeiras 10"}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Cliente</TableHead>
                  <TableHead>Empresa</TableHead>
                  <TableHead>RFM</TableHead>
                  <TableHead>Segmento</TableHead>
                  <TableHead>Valor Total</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredAnalyses.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center text-muted-foreground">
                      Nenhum registro encontrado
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredAnalyses.slice(0, 10).map((row) => (
                    <TableRow 
                      key={row.id}
                      className="cursor-pointer hover:bg-muted/50"
                      onClick={() => {
                        setSelectedRow(row);
                        setIsDrawerOpen(true);
                      }}
                    >
                      <TableCell className="font-mono text-xs">{row.customer_id || "-"}</TableCell>
                      <TableCell>{row.empresa || "-"}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <Badge variant="outline">
                            R{row.r_corrigido || 0} F{row.f || 0} M{row.m_enriquecido || 0}
                          </Badge>
                          {/* Indicadores de penalidade */}
                          {row.inadimplente && (
                            <span title="Inadimplente (-1 M)" className="text-amber-500">
                              <AlertTriangle className="h-3 w-3" />
                            </span>
                          )}
                          {row.perdendo_vidas && (
                            <span title="Perdendo vidas (-1 M)" className="text-red-500">
                              <TrendingDown className="h-3 w-3" />
                            </span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        {row.segment && (
                          <Badge className={segmentsBadges[row.segment as keyof typeof segmentsBadges]?.class || "bg-muted text-muted-foreground"}>
                            {segmentsBadges[row.segment as keyof typeof segmentsBadges]?.emoji} {row.segment}
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell>{row.valor_total_mes != null ? formatCurrency(row.valor_total_mes) : "-"}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          {row.inadimplente ? (
                            <Badge variant="destructive" className="text-xs">Inadimplente</Badge>
                          ) : (
                            <Badge variant="default" className="text-xs">Em dia</Badge>
                          )}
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

      {/* Sheet de Detalhes */}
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

                <div className="col-span-2">
                  <Label className="font-semibold">Recomendação:</Label>
                  <p className="text-sm text-muted-foreground">{selectedRow.recomendacao || "-"}</p>
                </div>

                <div>
                  <Label className="font-semibold">RFM Enriquecido:</Label>
                  <p className="text-sm text-muted-foreground">{selectedRow.rfm_enriquecido || "-"}</p>
                </div>

                <div>
                  <Label className="font-semibold">Score R (Corrigido):</Label>
                  <div className="flex items-center gap-2">
                    <p className="text-sm text-muted-foreground">{selectedRow.r_corrigido ?? "-"}</p>
                    {selectedRow.r_original !== selectedRow.r_corrigido && (
                      <span className="text-xs text-amber-600">(era {selectedRow.r_original ?? 0})</span>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {selectedRow.dias_calculado != null ? `${selectedRow.dias_calculado} dias desde último evento` : ""}
                  </p>
                </div>

                <div>
                  <Label className="font-semibold">Score F:</Label>
                  <p className="text-sm text-muted-foreground">{selectedRow.f ?? "-"}</p>
                </div>

                <div>
                  <Label className="font-semibold">Score M (Enriquecido):</Label>
                  <div className="flex items-center gap-2">
                    <p className="text-sm text-muted-foreground">{selectedRow.m_enriquecido ?? "-"}</p>
                    {selectedRow.m_original !== selectedRow.m_enriquecido && (
                      <span className="text-xs text-amber-600">(era {selectedRow.m_original ?? 0})</span>
                    )}
                  </div>
                  <div className="text-xs space-y-0.5 mt-1">
                    {selectedRow.inadimplente && (
                      <p className="text-amber-600 flex items-center gap-1">
                        <AlertTriangle className="h-3 w-3" /> Inadimplente (-1)
                      </p>
                    )}
                    {selectedRow.perdendo_vidas && (
                      <p className="text-red-600 flex items-center gap-1">
                        <TrendingDown className="h-3 w-3" /> Perdendo vidas (-1)
                      </p>
                    )}
                  </div>
                </div>

                <div className="col-span-2 p-3 rounded-lg bg-muted/50 border">
                  <Label className="font-semibold">Dados de Adimplência:</Label>
                  <div className="grid grid-cols-2 gap-2 mt-2 text-sm">
                    <p>Taxa de Pagamento: <span className={selectedRow.inadimplente ? "text-red-600 font-medium" : "text-green-600 font-medium"}>
                      {selectedRow.taxa_pagamento != null ? `${selectedRow.taxa_pagamento.toFixed(1)}%` : "-"}
                    </span></p>
                    <p>Total Atrasado: <span className={selectedRow.total_atrasado && selectedRow.total_atrasado > 0 ? "text-red-600 font-medium" : ""}>
                      {selectedRow.total_atrasado != null ? formatCurrency(selectedRow.total_atrasado) : "-"}
                    </span></p>
                  </div>
                </div>

                <div className="col-span-2 p-3 rounded-lg bg-muted/50 border">
                  <Label className="font-semibold">Variação de Vidas:</Label>
                  <div className="grid grid-cols-3 gap-2 mt-2 text-sm">
                    <p>Atual: <span className="font-medium">{selectedRow.vidas_atual ?? "-"}</span></p>
                    <p>Anterior: <span className="font-medium">{selectedRow.vidas_anterior ?? "-"}</span></p>
                    <p>Variação: <span className={selectedRow.variacao_vidas && selectedRow.variacao_vidas < 0 ? "text-red-600 font-medium" : "text-green-600 font-medium"}>
                      {selectedRow.variacao_vidas != null ? `${selectedRow.variacao_vidas > 0 ? '+' : ''}${selectedRow.variacao_vidas.toFixed(1)}%` : "-"}
                    </span></p>
                  </div>
                </div>

                <div>
                  <Label className="font-semibold">Vidas (Webhook):</Label>
                  <p className="text-sm text-muted-foreground">{selectedRow.vidas_webhook ?? "-"}</p>
                </div>

                <div>
                  <Label className="font-semibold">CSAT Médio:</Label>
                  <p className="text-sm text-muted-foreground">
                    {selectedRow.csat_medio != null ? selectedRow.csat_medio.toFixed(2) : "-"}
                  </p>
                </div>

                <div>
                  <Label className="font-semibold">Sinistralidade:</Label>
                  <p className="text-sm text-muted-foreground">
                    {selectedRow.sinistralidade != null ? `${selectedRow.sinistralidade.toFixed(1)}%` : "-"}
                  </p>
                </div>

                <div>
                  <Label className="font-semibold">Valor Total Mês:</Label>
                  <p className="text-sm text-muted-foreground">
                    {selectedRow.valor_total_mes != null ? formatCurrency(selectedRow.valor_total_mes) : "-"}
                  </p>
                </div>

                <div>
                  <Label className="font-semibold">Status Pagamento:</Label>
                  <p className="text-sm text-muted-foreground">{selectedRow.pagamento_status_mes || "-"}</p>
                </div>
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
};
