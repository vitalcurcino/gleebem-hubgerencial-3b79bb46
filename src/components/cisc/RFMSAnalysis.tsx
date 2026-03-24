import { useEffect, useState, useMemo } from "react";
import { supabase } from "../../integrations/supabase/client";
import { getIdealSinistralidade, getSinistralityStatus, formatSinistralidade, getEffectiveSinistralidade } from "../../lib/sinistralidade-ideal";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "../ui/sheet";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "../ui/dialog";
import { ScrollArea } from "../ui/scroll-area";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../ui/table";
import { Badge } from "../ui/badge";
import { Popover, PopoverContent, PopoverTrigger } from "../ui/popover";
import { Tooltip as UITooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "../ui/tooltip";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "../ui/collapsible";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "../ui/alert-dialog";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "../ui/command";
import { toast } from "sonner";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, Legend, ResponsiveContainer } from "recharts";
import { Users, DollarSign, TrendingUp, Layers, Target, Info as InfoIcon, ChevronDown, AlertTriangle, HelpCircle, Settings2, X, Plus, UserMinus, Check, ChevronsUpDown, ArrowUpDown, ArrowUp, ArrowDown, Download, Activity, CheckCircle2 } from "lucide-react";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { Button } from "../ui/button";
import { RFVCriteriaLegend } from "../rfv/RFVCriteriaLegend";
import { RFVLabelToggle } from "../rfv/RFVLabelToggle";
import { RFVCellDrawer } from "../rfv/RFVCellDrawer";
import { RFVEducationSection } from "../rfv/RFVEducationSection";
import { RFVGlossary } from "../rfv/RFVGlossary";
import { segmentGlossary } from "../../data/segmentGlossary";
import { cn } from "../../lib/utils";

// Interface atualizada para RFMS Enriquecido (usando view rfms_enriched)
interface RFMSAnalysis {
  id: string;
  generated_at: string | null;
  customer_id: string | null;
  empresa: string | null;
  segment: string | null;
  
  // R - RecÃƒÂªncia
  r_original: number | null;
  r_corrigido: number | null;
  recency_days: number | null;
  recency_dias: number | null;
  
  // F - FrequÃƒÂªncia
  f: number | null;
  
  // M - MonetÃƒÂ¡rio
  m: number | null;
  receita_bruta_mensal: number | null;
  ticket: number | null;
  
  // Vidas
  vidas: number | null;
  
  // Contato
  last_contact_date: string | null;
  dias_sem_contato: number | null;
  contact_this_month: number | null;
  
  // S - Sinistralidade
  sinistralidade: number | null;
  
  // Status
  churned: boolean | null;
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
  count: number;
  pct: number;
}

const segmentsBadges = {
  "Alerta": { emoji: "Ã¢Å¡Â Ã¯Â¸Â", class: "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300" },
  "Alto Risco": { emoji: "Ã°Å¸â€Â¥", class: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300" },
  "VIP": { emoji: "Ã°Å¸Ââ€ ", class: "bg-blue-200 text-blue-900 dark:bg-blue-900/30 dark:text-blue-300" },
  "Em risco": { emoji: "Ã°Å¸â€™Â¤", class: "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300" },
  "CampeÃƒÂµes": { emoji: "Ã°Å¸Ââ€ ", class: "bg-blue-200 text-blue-900 dark:bg-blue-900/30 dark:text-blue-300" },
  "FiÃƒÂ©is": { emoji: "Ã°Å¸â€™Ëœ", class: "bg-pink-100 text-pink-700 dark:bg-pink-900/30 dark:text-pink-300" },
  "Promissores": { emoji: "Ã°Å¸Å¡â‚¬", class: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300" },
  "Em Potenciais": { emoji: "Ã°Å¸Å’Å¸", class: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300" },
  "Novos": { emoji: "Ã°Å¸â€ â€¢", class: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300" },
  "Hibernando": { emoji: "Ã°Å¸â€™Â¤", class: "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300" },
  "Quase dormentes": { emoji: "Ã°Å¸Å’â„¢", class: "bg-violet-200 text-violet-800 dark:bg-violet-900/30 dark:text-violet-300" },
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

  // ExclusÃƒÂµes do cÃƒÂ¡lculo de saÃƒÂºde
  const [healthExclusions, setHealthExclusions] = useState<HealthExclusion[]>([]);
  const [isExclusionsOpen, setIsExclusionsOpen] = useState(false);
  
  // Combobox de Empresa
  const [empresaComboOpen, setEmpresaComboOpen] = useState(false);
  
  // Dialog de empresas saudÃƒÂ¡veis/em risco
  const [healthDialogOpen, setHealthDialogOpen] = useState(false);
  const [healthDialogType, setHealthDialogType] = useState<"healthy" | "atRisk">("healthy");
  
  // Dialog sinistralidade ideal
  const [sinistIdealDialogOpen, setSinistIdealDialogOpen] = useState(false);
  const [sinistIdealDialogType, setSinistIdealDialogType] = useState<"ok" | "below">("ok");

  // OrdenaÃƒÂ§ÃƒÂ£o da tabela
  type SortField = "customer_id" | "empresa" | "r_corrigido" | "segment" | "receita_bruta_mensal" | "sinistralidade" | "status";
  const [sortField, setSortField] = useState<SortField | null>(null);
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");

  // MÃƒÂ©tricas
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
  }, [analyses, startDate, endDate, selectedSegment, selectedEmpresa, minSinistralidade, maxSinistralidade, healthExclusions]);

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
      console.error("Erro ao carregar exclusÃƒÂµes:", error);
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
      toast.success(`${empresa || customerId} excluÃƒÂ­da do cÃƒÂ¡lculo de saÃƒÂºde`);
      await loadHealthExclusions();
    } catch (error: any) {
      if (error?.code === "23505") {
        toast.error("Esta empresa jÃƒÂ¡ estÃƒÂ¡ excluÃƒÂ­da");
      } else {
        console.error("Erro ao excluir empresa:", error);
        toast.error("Erro ao excluir empresa do cÃƒÂ¡lculo");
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
      toast.success("Empresa incluÃƒÂ­da novamente no cÃƒÂ¡lculo de saÃƒÂºde");
      await loadHealthExclusions();
    } catch (error) {
      console.error("Erro ao incluir empresa:", error);
      toast.error("Erro ao incluir empresa no cÃƒÂ¡lculo");
    }
  };

  const loadAnalyses = async () => {
    try {
      setLoading(true);
      // Usa a view rfms_enriched que cruza dados de adimplÃƒÂªncia e vidas
      const { data, error } = await supabase
        .from("rfms_enriched" as any)
        .select("*")
        .order("generated_at", { ascending: false });

      if (error) throw error;

      setAnalyses((data as any) || []);
      setFilteredAnalyses((data as any) || []);
    } catch (error) {
      console.error("Erro ao carregar anÃƒÂ¡lises:", error);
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

      toast.success("AnÃƒÂ¡lise excluÃƒÂ­da com sucesso");
      await loadAnalyses();
    } catch (error) {
      console.error("Erro ao excluir anÃƒÂ¡lise:", error);
      toast.error("Erro ao excluir anÃƒÂ¡lise");
    }
  };

  const deleteClienteFromAnalyses = async (customerId: string | null) => {
    const clienteDisplay = customerId || "sem cliente definido";
    if (!confirm(`Tem certeza que deseja excluir TODAS as anÃƒÂ¡lises do cliente "${clienteDisplay}"?`)) {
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

      toast.success(`Todas as anÃƒÂ¡lises do cliente "${clienteDisplay}" foram excluÃƒÂ­das`);
      await loadAnalyses();
    } catch (error) {
      console.error("Erro ao excluir anÃƒÂ¡lises do cliente:", error);
      toast.error("Erro ao excluir anÃƒÂ¡lises do cliente");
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

    // Filtrar empresas excluÃƒÂ­das do cÃƒÂ¡lculo de saÃƒÂºde
    const excludedCustomerIds = new Set(healthExclusions.map(e => e.customer_id));
    filtered = filtered.filter(a => !a.customer_id || !excludedCustomerIds.has(a.customer_id));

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
    const totalValue = filteredAnalyses.reduce((sum, a) => sum + (a.receita_bruta_mensal || 0), 0);
    const avgTicket = filteredAnalyses.reduce((sum, a) => sum + (a.ticket || 0), 0) / uniqueCustomers.size;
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
      
      // Map 'count' from view to 'total' used by frontend
      const mapped = (data as any)?.map((item: any) => ({
        r: item.r,
        fm: item.fm,
        total: item.count || 0,
        count: item.count || 0,
        pct: item.pct || 0,
      })) || [];
      
      setMatrixData(mapped);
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
        breakdown[key][item.segment] = item.count || 0;
      });
      
      setSegmentBreakdown(breakdown);
    } catch (error) {
      console.error('Erro ao carregar distribuiÃƒÂ§ÃƒÂ£o por segment:', error);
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
      segmentCount[seg].totalValor += (a.receita_bruta_mensal || 0);
    });

    return Object.entries(segmentCount).map(([nome, data]) => {
      const badge = segmentsBadges[nome as keyof typeof segmentsBadges] || { emoji: "Ã°Å¸â€œÅ ", class: "bg-muted text-muted-foreground" };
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
    if (r >= 4 && fm >= 4) return "CampeÃƒÂµes";
    if (r >= 4 && fm >= 2) return "FiÃƒÂ©is";
    if (r >= 3 && fm >= 3) return "Promissores";
    if (r >= 3) return "Em Potenciais";
    if (r >= 2 && fm >= 3) return "Novos";
    if (fm >= 4) return "Alto Risco";
    if (fm >= 2) return "Hibernando";
    return "Quase dormentes";
  };

  const getClusterColor = (r: number, fm: number): string => {
    if (r >= 4 && fm >= 4) return "bg-blue-200 hover:bg-blue-300 border-blue-300 dark:bg-blue-900/50 dark:hover:bg-blue-900/70 dark:border-blue-700";
    if (r >= 4 && fm >= 2) return "bg-pink-100 hover:bg-pink-200 border-pink-200 dark:bg-pink-900/50 dark:hover:bg-pink-900/70 dark:border-pink-700";
    if (r >= 3 && fm >= 3) return "bg-blue-100 hover:bg-blue-200 border-blue-200 dark:bg-blue-900/50 dark:hover:bg-blue-900/70 dark:border-blue-700";
    if (r >= 3) return "bg-blue-100 hover:bg-blue-200 border-blue-200 dark:bg-blue-900/50 dark:hover:bg-blue-900/70 dark:border-blue-700";
    if (r >= 2 && fm >= 3) return "bg-blue-100 hover:bg-blue-200 border-blue-200 dark:bg-blue-900/50 dark:hover:bg-blue-900/70 dark:border-blue-700";
    if (fm >= 4) return "bg-red-100 hover:bg-red-200 border-red-200 dark:bg-red-900/50 dark:hover:bg-red-900/70 dark:border-red-700";
    if (fm >= 2) return "bg-zinc-100 hover:bg-zinc-200 border-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 dark:border-zinc-600";
    return "bg-violet-200 hover:bg-violet-300 border-violet-300 dark:bg-violet-900/50 dark:hover:bg-violet-900/70 dark:border-violet-700";
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
  };

  // FunÃƒÂ§ÃƒÂ£o de ordenaÃƒÂ§ÃƒÂ£o
  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortDirection("asc");
    }
  };

  const getSortIcon = (field: SortField) => {
    if (sortField !== field) return <ArrowUpDown className="h-3 w-3 ml-1 text-muted-foreground" />;
    return sortDirection === "asc" 
      ? <ArrowUp className="h-3 w-3 ml-1" /> 
      : <ArrowDown className="h-3 w-3 ml-1" />;
  };

  const getStatusValue = (row: RFMSAnalysis): number => {
    if (row.churned) return 2;
    if (row.contact_this_month && row.contact_this_month > 0) return 0;
    return 1;
  };

  const sortedAnalyses = [...filteredAnalyses].sort((a, b) => {
    if (!sortField) return 0;
    
    let aVal: string | number | null = null;
    let bVal: string | number | null = null;

    switch (sortField) {
      case "customer_id":
        aVal = a.customer_id || "";
        bVal = b.customer_id || "";
        break;
      case "empresa":
        aVal = a.empresa || "";
        bVal = b.empresa || "";
        break;
      case "r_corrigido":
        aVal = (a.r_corrigido || 0) * 100 + (a.f || 0) * 10 + (a.m || 0);
        bVal = (b.r_corrigido || 0) * 100 + (b.f || 0) * 10 + (b.m || 0);
        break;
      case "segment":
        aVal = a.segment || "";
        bVal = b.segment || "";
        break;
      case "receita_bruta_mensal":
        aVal = a.receita_bruta_mensal ?? -1;
        bVal = b.receita_bruta_mensal ?? -1;
        break;
      case "sinistralidade":
        aVal = a.sinistralidade ?? -1;
        bVal = b.sinistralidade ?? -1;
        break;
      case "status":
        aVal = getStatusValue(a);
        bVal = getStatusValue(b);
        break;
    }

    if (aVal === null && bVal === null) return 0;
    if (aVal === null) return 1;
    if (bVal === null) return -1;

    if (typeof aVal === "string" && typeof bVal === "string") {
      return sortDirection === "asc" 
        ? aVal.localeCompare(bVal) 
        : bVal.localeCompare(aVal);
    }

    return sortDirection === "asc" 
      ? (aVal as number) - (bVal as number) 
      : (bVal as number) - (aVal as number);
  });

  // Exportar para CSV/Excel
  const exportToExcel = () => {
    const headers = ["Cliente", "Empresa", "R", "F", "M", "Segmento", "Valor Total", "Sinistralidade (%)", "Status"];
    
    const getStatusText = (row: RFMSAnalysis): string => {
      if (row.churned) return "Churned";
      if (row.contact_this_month && row.contact_this_month > 0) return "Em dia";
      return "Sem contato";
    };

    const rows = sortedAnalyses.map(row => [
      row.customer_id || "",
      row.empresa || "",
      row.r_corrigido || 0,
      row.f || 0,
      row.m || 1,
      row.segment || "",
      row.receita_bruta_mensal != null ? row.receita_bruta_mensal.toFixed(2) : "",
      row.sinistralidade != null ? row.sinistralidade.toFixed(1) : "",
      getStatusText(row)
    ]);

    const csvContent = [
      headers.join(";"),
      ...rows.map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(";"))
    ].join("\n");

    // BOM para Excel reconhecer UTF-8
    const BOM = "\uFEFF";
    const blob = new Blob([BOM + csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `rfms_analise_${new Date().toISOString().split("T")[0]}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    
    toast.success("ExportaÃƒÂ§ÃƒÂ£o concluÃƒÂ­da!", { description: `${sortedAnalyses.length} registros exportados.` });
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
      { range: "M1", value: 1, count: 0 },
      { range: "M2", value: 2, count: 0 },
      { range: "M3", value: 3, count: 0 },
      { range: "M4", value: 4, count: 0 },
      { range: "M5", value: 5, count: 0 },
    ];

    filteredAnalyses.forEach((a) => {
      const monetary = a.m || 1;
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
        <p className="text-muted-foreground">Carregando anÃƒÂ¡lise RFMS...</p>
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
                <p className="text-sm text-muted-foreground">Score M MÃƒÂ©dio</p>
                <p className="text-2xl font-semibold mt-1">{metrics.avgTicket.toFixed(1)}</p>
                <p className="text-xs text-muted-foreground">Score monetÃƒÂ¡rio (0-5)</p>
              </div>
              <DollarSign className="h-8 w-8 text-blue-600" />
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

      {/* Widget SaÃƒÂºde das Empresas */}
      {(() => {
        const excludedCustomerIds = new Set(healthExclusions.map(e => e.customer_id));
        
        // Filtrar empresas para o cÃƒÂ¡lculo de saÃƒÂºde (exclui as marcadas)
        const healthAnalyses = filteredAnalyses.filter(a => !excludedCustomerIds.has(a.customer_id || ""));
        
        // Empresas saudÃƒÂ¡veis = R3, R4 ou R5 (usando r_corrigido)
        const healthyCompanies = healthAnalyses.filter(a => (a.r_corrigido ?? 0) >= 3);
        const atRiskCompanies = healthAnalyses.filter(a => (a.r_corrigido ?? 0) < 3);
        const healthyCount = healthyCompanies.length;
        const atRiskCount = atRiskCompanies.length;
        const atRiskPct = healthAnalyses.length > 0 ? (atRiskCount / healthAnalyses.length) * 100 : 0;
        const healthyPct = healthAnalyses.length > 0 ? (healthyCount / healthAnalyses.length) * 100 : 0;

        const openHealthDialog = (type: "healthy" | "atRisk") => {
          setHealthDialogType(type);
          setHealthDialogOpen(true);
        };

        const currentDialogCompanies = healthDialogType === "healthy" ? healthyCompanies : atRiskCompanies;

        return (
          <Card className="rounded-2xl shadow-sm">
            <CardHeader className="p-5 pb-3">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Target className="h-5 w-5 text-primary" />
                    SaÃƒÂºde das Empresas
                  </CardTitle>
                  <CardDescription>
                    VisÃƒÂ£o geral do status de saÃƒÂºde dos clientes
                    {healthExclusions.length > 0 && (
                      <span className="ml-2 text-orange-600 dark:text-orange-400">
                        ({healthExclusions.length} excluÃƒÂ­da{healthExclusions.length > 1 ? "s" : ""})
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
              {/* Gerenciador de exclusÃƒÂµes */}
              <Collapsible open={isExclusionsOpen} onOpenChange={setIsExclusionsOpen}>
                <CollapsibleContent className="space-y-3">
                  <div className="p-4 rounded-xl bg-orange-50 dark:bg-orange-900/20 border border-orange-200 dark:border-orange-800">
                    <p className="text-sm font-medium text-orange-700 dark:text-orange-400 mb-3">
                      Empresas excluÃƒÂ­das do cÃƒÂ¡lculo de saÃƒÂºde:
                    </p>
                    
                    {healthExclusions.length === 0 ? (
                      <p className="text-sm text-muted-foreground">Nenhuma empresa excluÃƒÂ­da.</p>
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

                    {/* Adicionar exclusÃƒÂ£o */}
                    <div className="mt-3 pt-3 border-t border-orange-200 dark:border-orange-700">
                      <p className="text-xs text-muted-foreground mb-2">Adicionar empresa ÃƒÂ  exclusÃƒÂ£o:</p>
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
                  {/* SaudÃƒÂ¡veis */}
                  <div 
                    className="flex items-center gap-4 p-4 rounded-xl bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 cursor-pointer hover:bg-blue-100 dark:hover:bg-blue-900/30 transition-colors"
                    onClick={() => openHealthDialog("healthy")}
                  >
                    <div className="flex-shrink-0 w-16 h-16 rounded-full bg-blue-100 dark:bg-blue-900/40 flex items-center justify-center">
                      <span className="text-2xl font-bold text-blue-700 dark:text-blue-400">
                        {healthyPct.toFixed(0)}%
                      </span>
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-1.5">
                        <p className="text-sm font-medium text-blue-700 dark:text-blue-400">SaudÃƒÂ¡veis</p>
                        <UITooltip>
                          <TooltipTrigger asChild>
                            <HelpCircle className="h-3.5 w-3.5 text-blue-500 cursor-help" />
                          </TooltipTrigger>
                          <TooltipContent side="top" className="max-w-xs">
                            <p className="font-medium mb-1">Empresas com R Ã¢â€°Â¥ 3</p>
                            <p className="text-xs">Clique para ver a lista completa</p>
                          </TooltipContent>
                        </UITooltip>
                      </div>
                      <p className="text-2xl font-bold text-blue-900 dark:text-blue-300">{healthyCount}</p>
                      <p className="text-xs text-blue-600 dark:text-blue-500">empresas em bom estado</p>
                    </div>
                    <TrendingUp className="h-8 w-8 text-blue-500" />
                  </div>

                  {/* Em Risco */}
                  <div 
                    className="flex items-center gap-4 p-4 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 cursor-pointer hover:bg-red-100 dark:hover:bg-red-900/30 transition-colors"
                    onClick={() => openHealthDialog("atRisk")}
                  >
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
                            <p className="font-medium mb-1">Empresas com R Ã¢â€°Â¤ 2</p>
                            <p className="text-xs">Clique para ver a lista completa</p>
                          </TooltipContent>
                        </UITooltip>
                      </div>
                      <p className="text-2xl font-bold text-red-900 dark:text-red-300">{atRiskCount}</p>
                      <p className="text-xs text-red-600 dark:text-red-500">empresas precisam de atenÃƒÂ§ÃƒÂ£o</p>
                    </div>
                    <AlertTriangle className="h-8 w-8 text-red-500" />
                  </div>
                </div>
              </TooltipProvider>

              {/* Dialog para mostrar lista de empresas */}
              <Dialog open={healthDialogOpen} onOpenChange={setHealthDialogOpen}>
                <DialogContent className="max-w-2xl max-h-[80vh]">
                  <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                      {healthDialogType === "healthy" ? (
                        <>
                          <TrendingUp className="h-5 w-5 text-blue-500" />
                          <span>Empresas SaudÃƒÂ¡veis</span>
                          <Badge variant="secondary" className="bg-blue-100 text-blue-700">{healthyCount}</Badge>
                        </>
                      ) : (
                        <>
                          <AlertTriangle className="h-5 w-5 text-red-500" />
                          <span>Empresas em Risco</span>
                          <Badge variant="secondary" className="bg-red-100 text-red-700">{atRiskCount}</Badge>
                        </>
                      )}
                    </DialogTitle>
                    <DialogDescription>
                      {healthDialogType === "healthy" 
                        ? "Empresas com score de recÃƒÂªncia R Ã¢â€°Â¥ 3 (ativas e engajadas)" 
                        : "Empresas com score de recÃƒÂªncia R Ã¢â€°Â¤ 2 (precisam de atenÃƒÂ§ÃƒÂ£o)"}
                    </DialogDescription>
                  </DialogHeader>
                  <ScrollArea className="max-h-[60vh] pr-4">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Empresa</TableHead>
                          <TableHead className="text-center">R</TableHead>
                          <TableHead className="text-center">F</TableHead>
                          <TableHead className="text-center">M</TableHead>
                          <TableHead>Segmento</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {currentDialogCompanies
                          .sort((a, b) => (a.empresa || "").localeCompare(b.empresa || ""))
                          .map((company) => {
                            const seg = company.segment || "Sem segmento";
                            const badge = segmentsBadges[seg as keyof typeof segmentsBadges];
                            return (
                              <TableRow key={company.id}>
                                <TableCell className="font-medium">{company.empresa || company.customer_id}</TableCell>
                                <TableCell className="text-center">
                                  <Badge variant="outline" className={cn(
                                    "min-w-[28px]",
                                    (company.r_corrigido ?? 0) >= 3 
                                      ? "border-blue-500 text-blue-700" 
                                      : "border-red-500 text-red-700"
                                  )}>
                                    {company.r_corrigido ?? "-"}
                                  </Badge>
                                </TableCell>
                                <TableCell className="text-center">
                                  <Badge variant="outline">{company.f ?? "-"}</Badge>
                                </TableCell>
                                <TableCell className="text-center">
                                  <Badge variant="outline">{company.m ?? "-"}</Badge>
                                </TableCell>
                                <TableCell>
                                  {badge ? (
                                    <Badge className={badge.class}>
                                      {badge.emoji} {seg}
                                    </Badge>
                                  ) : (
                                    <span className="text-muted-foreground text-sm">{seg}</span>
                                  )}
                                </TableCell>
                              </TableRow>
                            );
                          })}
                      </TableBody>
                    </Table>
                  </ScrollArea>
                </DialogContent>
              </Dialog>

              {/* Barra de Progresso Visual */}
              <div className="mt-4">
                <div className="flex h-3 rounded-full overflow-hidden bg-muted">
                  <div 
                    className="bg-blue-500 transition-all duration-500"
                    style={{ width: `${healthyPct}%` }}
                  />
                  <div 
                    className="bg-red-500 transition-all duration-500"
                    style={{ width: `${atRiskPct}%` }}
                  />
                </div>
                <div className="flex justify-between mt-2 text-xs text-muted-foreground">
                  <span>SaudÃƒÂ¡veis: {healthyPct.toFixed(1)}%</span>
                  <span>Em Risco: {atRiskPct.toFixed(1)}%</span>
                </div>
              </div>
            </CardContent>
          </Card>
        );
      })()}

      {/* Card Faixa de Uso Ideal (Sinistralidade) */}
      {(() => {
        const nonChurned = filteredAnalyses.filter(a => !a.churned);
        const companiesWithData = nonChurned
          .map((a) => ({
            ...a,
            sinistralidade: getEffectiveSinistralidade(a.sinistralidade, a.generated_at),
          }))
          .filter(
            (a) => a.vidas != null && a.vidas > 0 && a.sinistralidade != null
          );
        const withinIdeal = companiesWithData.filter(
          (a) => getSinistralityStatus(a.vidas, a.sinistralidade) === "ok"
        );
        const belowIdeal = companiesWithData.filter(
          (a) => getSinistralityStatus(a.vidas, a.sinistralidade) === "below"
        );
        const noData = nonChurned.filter(
          (a) => a.vidas == null || a.vidas <= 0 || getEffectiveSinistralidade(a.sinistralidade, a.generated_at) == null
        );
        const totalWithData = companiesWithData.length;
        const withinPct = totalWithData > 0 ? (withinIdeal.length / totalWithData) * 100 : 0;
        const belowPct = totalWithData > 0 ? (belowIdeal.length / totalWithData) * 100 : 0;

        return (
          <Card className="rounded-2xl shadow-sm">
            <CardHeader className="p-5 pb-3">
              <CardTitle className="text-lg flex items-center gap-2">
                <Activity className="h-5 w-5 text-primary" />
                Faixa de Uso Ideal
              </CardTitle>
              <CardDescription>
                ComparaÃƒÂ§ÃƒÂ£o da sinistralidade real vs. ideal com base na quantidade de vidas ativas
              </CardDescription>
            </CardHeader>
            <CardContent className="p-5 pt-0 space-y-4">
              <TooltipProvider>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Dentro do Ideal */}
                  <div
                    className="flex items-center gap-4 p-4 rounded-xl bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800 cursor-pointer hover:bg-emerald-100 dark:hover:bg-emerald-900/30 transition-colors"
                    onClick={() => {
                      setSinistIdealDialogType("ok");
                      setSinistIdealDialogOpen(true);
                    }}
                  >
                    <div className="flex-shrink-0 w-16 h-16 rounded-full bg-emerald-100 dark:bg-emerald-900/40 flex items-center justify-center">
                      <span className="text-2xl font-bold text-emerald-700 dark:text-emerald-400">
                        {withinPct.toFixed(0)}%
                      </span>
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium text-emerald-700 dark:text-emerald-400">Dentro do Ideal</p>
                      <p className="text-2xl font-bold text-emerald-900 dark:text-emerald-300">{withinIdeal.length}</p>
                      <p className="text-xs text-emerald-600 dark:text-emerald-500">taxa de uso Ã¢â€°Â¥ faixa ideal</p>
                    </div>
                    <CheckCircle2 className="h-8 w-8 text-emerald-500" />
                  </div>

                  {/* Acima do Ideal */}
                  <div
                    className="flex items-center gap-4 p-4 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 cursor-pointer hover:bg-red-100 dark:hover:bg-red-900/30 transition-colors"
                    onClick={() => {
                      setSinistIdealDialogType("below");
                      setSinistIdealDialogOpen(true);
                    }}
                  >
                    <div className="flex-shrink-0 w-16 h-16 rounded-full bg-red-100 dark:bg-red-900/40 flex items-center justify-center">
                      <span className="text-2xl font-bold text-red-700 dark:text-red-400">
                        {belowPct.toFixed(0)}%
                      </span>
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium text-red-700 dark:text-red-400">Abaixo do Ideal</p>
                      <p className="text-2xl font-bold text-red-900 dark:text-red-300">{belowIdeal.length}</p>
                      <p className="text-xs text-red-600 dark:text-red-500">taxa de uso abaixo da faixa</p>
                    </div>
                    <AlertTriangle className="h-8 w-8 text-red-500" />
                  </div>
                </div>
              </TooltipProvider>

              {/* Barra de Progresso */}
              <div className="mt-4">
                <div className="flex h-3 rounded-full overflow-hidden bg-muted">
                  <div className="bg-emerald-500 transition-all duration-500" style={{ width: `${withinPct}%` }} />
                  <div className="bg-red-500 transition-all duration-500" style={{ width: `${belowPct}%` }} />
                </div>
                <div className="flex justify-between mt-2 text-xs text-muted-foreground">
                  <span>Ideal: {withinPct.toFixed(1)}%</span>
                  <span>Abaixo: {belowPct.toFixed(1)}%</span>
                </div>
              </div>

              {/* Dialog detalhes */}
              <Dialog open={sinistIdealDialogOpen} onOpenChange={setSinistIdealDialogOpen}>
                <DialogContent className="max-w-3xl max-h-[80vh]">
                  <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                      {sinistIdealDialogType === "ok" ? (
                        <>
                          <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                          <span>Empresas Dentro do Ideal</span>
                          <Badge variant="secondary" className="bg-emerald-100 text-emerald-700">{withinIdeal.length}</Badge>
                        </>
                      ) : (
                        <>
                          <AlertTriangle className="h-5 w-5 text-red-500" />
                          <span>Empresas Abaixo do Ideal</span>
                          <Badge variant="secondary" className="bg-red-100 text-red-700">{belowIdeal.length}</Badge>
                        </>
                      )}
                    </DialogTitle>
                    <DialogDescription>
                      {sinistIdealDialogType === "ok"
                        ? "Empresas com taxa de uso igual ou acima da faixa ideal para seu porte"
                        : "Empresas com taxa de uso abaixo da faixa ideal Ã¢â‚¬â€ requerem atenÃƒÂ§ÃƒÂ£o"}
                    </DialogDescription>
                  </DialogHeader>
                  <ScrollArea className="max-h-[60vh] pr-4">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Empresa</TableHead>
                          <TableHead className="text-center">Vidas</TableHead>
                          <TableHead className="text-center">Sinistralidade</TableHead>
                          <TableHead className="text-center">Ideal</TableHead>
                          <TableHead className="text-center">DiferenÃƒÂ§a</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {(sinistIdealDialogType === "ok" ? withinIdeal : belowIdeal)
                          .sort((a, b) => (b.sinistralidade ?? 0) - (a.sinistralidade ?? 0))
                          .map((company) => {
                            const ideal = getIdealSinistralidade(company.vidas ?? 0);
                            const diff = ideal != null ? (company.sinistralidade ?? 0) - ideal : null;
                            return (
                              <TableRow key={company.id}>
                                <TableCell className="font-medium">{company.empresa || company.customer_id}</TableCell>
                                <TableCell className="text-center">{company.vidas ?? "Ã¢â‚¬â€"}</TableCell>
                                <TableCell className="text-center">
                                  <Badge variant="outline" className={cn(
                                    "min-w-[50px]",
                                    (diff ?? 0) >= 0 ? "border-emerald-500 text-emerald-700" : "border-red-500 text-red-700"
                                  )}>
                                    {formatSinistralidade(company.sinistralidade)}
                                  </Badge>
                                </TableCell>
                                <TableCell className="text-center text-muted-foreground">
                                  Ã¢â€°Â¥{ideal != null ? `${ideal}%` : "Ã¢â‚¬â€"}
                                </TableCell>
                                <TableCell className="text-center">
                                  {diff != null ? (
                                    <span className={cn("text-sm font-medium", diff >= 0 ? "text-emerald-600" : "text-red-600")}>
                                      {diff > 0 ? "+" : ""}{diff.toFixed(1)}pp
                                    </span>
                                  ) : "Ã¢â‚¬â€"}
                                </TableCell>
                              </TableRow>
                            );
                          })}
                      </TableBody>
                    </Table>
                  </ScrollArea>
                </DialogContent>
              </Dialog>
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
              <Label htmlFor="start-date">Data InÃƒÂ­cio</Label>
              <Input id="start-date" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="bg-muted" />
            </div>

            <div className="space-y-2">
              <Label htmlFor="end-date">Data Fim</Label>
              <Input id="end-date" type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="bg-muted" />
            </div>

            <div className="space-y-2">
              <Label htmlFor="empresa-filter">Empresa</Label>
              <Popover open={empresaComboOpen} onOpenChange={setEmpresaComboOpen}>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    role="combobox"
                    aria-expanded={empresaComboOpen}
                    className="w-full justify-between bg-muted font-normal"
                  >
                    {selectedEmpresa === "all"
                      ? "Todas"
                      : uniqueEmpresas.find((e) => e === selectedEmpresa) || "Todas"}
                    <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-[280px] p-0" align="start">
                  <Command>
                    <CommandInput placeholder="Buscar empresa..." />
                    <CommandList>
                      <CommandEmpty>Nenhuma empresa encontrada.</CommandEmpty>
                      <CommandGroup>
                        <CommandItem
                          value="all"
                          onSelect={() => {
                            setSelectedEmpresa("all");
                            setEmpresaComboOpen(false);
                          }}
                        >
                          <Check
                            className={cn(
                              "mr-2 h-4 w-4",
                              selectedEmpresa === "all" ? "opacity-100" : "opacity-0"
                            )}
                          />
                          Todas
                        </CommandItem>
                        {uniqueEmpresas.map((empresa) => (
                          <CommandItem
                            key={empresa}
                            value={empresa!}
                            onSelect={(currentValue) => {
                              setSelectedEmpresa(currentValue === selectedEmpresa ? "all" : currentValue);
                              setEmpresaComboOpen(false);
                            }}
                          >
                            <Check
                              className={cn(
                                "mr-2 h-4 w-4",
                                selectedEmpresa === empresa ? "opacity-100" : "opacity-0"
                              )}
                            />
                            {empresa}
                          </CommandItem>
                        ))}
                      </CommandGroup>
                    </CommandList>
                  </Command>
                </PopoverContent>
              </Popover>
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

      {/* DistribuiÃƒÂ§ÃƒÂ£o por Segmentos */}
      <Card className="rounded-2xl shadow-sm">
        <CardHeader className="p-5">
          <CardTitle className="text-lg">DistribuiÃƒÂ§ÃƒÂ£o por Segmentos</CardTitle>
          <CardDescription>{filteredAnalyses.length} anÃƒÂ¡lise(s) encontrada(s)</CardDescription>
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
                <p className="text-xs text-muted-foreground/70 mt-2">Valor mÃƒÂ©dio: {formatCurrency(seg.valorMedio)}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Matriz RFV 5x5 */}
      <Card className="rounded-2xl shadow-sm">
        <CardHeader className="p-5">
          <CardTitle className="text-lg">Matriz de ClassificaÃƒÂ§ÃƒÂ£o RFV</CardTitle>
          <CardDescription>RecÃƒÂªncia (R) Ãƒâ€” FrequÃƒÂªncia+MonetÃƒÂ¡rio (FM)</CardDescription>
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
                                  <h4 className="font-semibold text-sm mb-1">Por que empresas estÃƒÂ£o aqui</h4>
                                  <div className="text-xs text-muted-foreground space-y-1">
                                    <p>Ã¢â‚¬Â¢ <strong>R = {r}:</strong> {
                                      r === 5 ? "Muito recentes (Ã¢â€°Â¤7 dias)" :
                                      r === 4 ? "Recentes (8-14 dias)" :
                                      r === 3 ? "Moderadas (15-30 dias)" :
                                      r === 2 ? "Distantes (31-60 dias)" :
                                      "Inativos (60+ dias)"
                                    }</p>
                                    <p>Ã¢â‚¬Â¢ <strong>FM = {fm}:</strong> CombinaÃƒÂ§ÃƒÂ£o de FrequÃƒÂªncia + Valor MonetÃƒÂ¡rio</p>
                                    <p className="pt-1">CÃƒÂ©lulas com FM alto indicam clientes frequentes e/ou de alto valor.</p>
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
                                        AÃƒÂ§ÃƒÂ£o Sugerida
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

      {/* Drawer de detalhes da cÃƒÂ©lula */}
      {selectedCell && (
        <RFVCellDrawer
          open={!!selectedCell}
          onOpenChange={(open) => !open && setSelectedCell(null)}
          r={selectedCell.r}
          fm={selectedCell.fm}
          total={selectedCell.total}
        />
      )}

      {/* GlossÃƒÂ¡rio RFV (ExpansÃƒÂ­vel) */}
      <Card className="rounded-2xl shadow-sm border-2 border-primary/20">
        <Collapsible open={isGlossaryOpen} onOpenChange={setIsGlossaryOpen}>
          <CollapsibleTrigger asChild>
            <button className="w-full p-5 flex items-center justify-between hover:bg-muted/50 transition-colors">
              <div className="flex items-center gap-2">
                <span className="text-2xl">Ã°Å¸â€œËœ</span>
                <h3 className="text-lg font-semibold">Entenda a ClassificaÃƒÂ§ÃƒÂ£o RFV</h3>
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

      {/* GrÃƒÂ¡ficos */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="rounded-2xl shadow-sm">
          <CardHeader className="p-5">
            <CardTitle className="text-lg">DistribuiÃƒÂ§ÃƒÂ£o por Segmento</CardTitle>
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
            <CardTitle className="text-lg">DistribuiÃƒÂ§ÃƒÂ£o MonetÃƒÂ¡ria (Score M)</CardTitle>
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
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
          <div>
            <CardTitle>Registros RFMS Recentes</CardTitle>
            <CardDescription>
              {filteredAnalyses.length} anÃƒÂ¡lise(s) encontrada(s)
            </CardDescription>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={exportToExcel}
            disabled={sortedAnalyses.length === 0}
          >
            <Download className="h-4 w-4 mr-2" />
            Exportar Excel
          </Button>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead 
                    className="cursor-pointer hover:bg-muted/50 select-none"
                    onClick={() => handleSort("customer_id")}
                  >
                    <div className="flex items-center">
                      Cliente {getSortIcon("customer_id")}
                    </div>
                  </TableHead>
                  <TableHead 
                    className="cursor-pointer hover:bg-muted/50 select-none"
                    onClick={() => handleSort("empresa")}
                  >
                    <div className="flex items-center">
                      Empresa {getSortIcon("empresa")}
                    </div>
                  </TableHead>
                  <TableHead 
                    className="cursor-pointer hover:bg-muted/50 select-none"
                    onClick={() => handleSort("r_corrigido")}
                  >
                    <div className="flex items-center">
                      RFM {getSortIcon("r_corrigido")}
                    </div>
                  </TableHead>
                  <TableHead 
                    className="cursor-pointer hover:bg-muted/50 select-none"
                    onClick={() => handleSort("segment")}
                  >
                    <div className="flex items-center">
                      Segmento {getSortIcon("segment")}
                    </div>
                  </TableHead>
                  <TableHead 
                    className="cursor-pointer hover:bg-muted/50 select-none"
                    onClick={() => handleSort("receita_bruta_mensal")}
                  >
                    <div className="flex items-center">
                      Valor Total {getSortIcon("receita_bruta_mensal")}
                    </div>
                  </TableHead>
                  <TableHead 
                    className="cursor-pointer hover:bg-muted/50 select-none"
                    onClick={() => handleSort("sinistralidade")}
                  >
                    <div className="flex items-center">
                      Sinistralidade {getSortIcon("sinistralidade")}
                    </div>
                  </TableHead>
                  <TableHead 
                    className="cursor-pointer hover:bg-muted/50 select-none"
                    onClick={() => handleSort("status")}
                  >
                    <div className="flex items-center">
                      Status {getSortIcon("status")}
                    </div>
                  </TableHead>
                  <TableHead className="w-[100px]">AÃƒÂ§ÃƒÂµes</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sortedAnalyses.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center text-muted-foreground">
                      Nenhum registro encontrado
                    </TableCell>
                  </TableRow>
                ) : (
                  sortedAnalyses.map((row) => (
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
                            R{row.r_corrigido || 0} F{row.f || 0} M{row.m || 1}
                          </Badge>
                          {row.churned && (
                            <span title="Cliente inativo (churned)" className="text-red-500">
                              <AlertTriangle className="h-3 w-3" />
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
                      <TableCell>{row.receita_bruta_mensal != null ? formatCurrency(row.receita_bruta_mensal) : "-"}</TableCell>
                      <TableCell>
                        {row.sinistralidade != null ? (
                          <span className={row.sinistralidade > 100 ? "text-red-500 font-medium" : row.sinistralidade > 70 ? "text-amber-500" : "text-blue-600"}>
                            {row.sinistralidade.toFixed(1)}%
                          </span>
                        ) : "-"}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          {row.churned ? (
                            <Badge variant="destructive" className="text-xs">Churned</Badge>
                          ) : row.contact_this_month && row.contact_this_month > 0 ? (
                            <Badge variant="default" className="text-xs">Em dia</Badge>
                          ) : (
                            <Badge variant="secondary" className="text-xs">Sem contato</Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-7 text-xs text-destructive hover:text-destructive hover:bg-destructive/10"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <X className="h-3 w-3 mr-1" />
                              Excluir
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent onClick={(e) => e.stopPropagation()}>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Excluir do cÃƒÂ¡lculo de saÃƒÂºde?</AlertDialogTitle>
                              <AlertDialogDescription>
                                A empresa <strong>{row.empresa || row.customer_id}</strong> serÃƒÂ¡ removida do cÃƒÂ¡lculo de saÃƒÂºde da carteira. VocÃƒÂª poderÃƒÂ¡ incluÃƒÂ­-la novamente na seÃƒÂ§ÃƒÂ£o "Empresas ExcluÃƒÂ­das".
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancelar</AlertDialogCancel>
                              <AlertDialogAction
                                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                onClick={() => {
                                  if (row.customer_id) {
                                    excludeFromHealth(row.customer_id, row.empresa);
                                  }
                                }}
                              >
                                Excluir
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* SeÃƒÂ§ÃƒÂ£o de Empresas ExcluÃƒÂ­das */}
      {healthExclusions.length > 0 && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <UserMinus className="h-5 w-5 text-muted-foreground" />
                  Empresas ExcluÃƒÂ­das do CÃƒÂ¡lculo de SaÃƒÂºde
                </CardTitle>
                <CardDescription>
                  {healthExclusions.length} empresa(s) excluÃƒÂ­da(s) - clique em "Incluir" para adicionar novamente ao cÃƒÂ¡lculo
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Empresa</TableHead>
                    <TableHead>Motivo</TableHead>
                    <TableHead>ExcluÃƒÂ­do por</TableHead>
                    <TableHead>Data</TableHead>
                    <TableHead className="w-[100px]">AÃƒÂ§ÃƒÂµes</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {healthExclusions.map((exclusion) => (
                    <TableRow key={exclusion.id}>
                      <TableCell className="font-medium">{exclusion.empresa || exclusion.customer_id}</TableCell>
                      <TableCell className="text-muted-foreground">{exclusion.reason || "-"}</TableCell>
                      <TableCell className="text-muted-foreground text-sm">{exclusion.excluded_by || "-"}</TableCell>
                      <TableCell className="text-muted-foreground text-sm">
                        {new Date(exclusion.created_at).toLocaleDateString("pt-BR")}
                      </TableCell>
                      <TableCell>
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-7 text-xs text-primary hover:bg-primary/10"
                          onClick={() => includeInHealth(exclusion.id)}
                        >
                          <Plus className="h-3 w-3 mr-1" />
                          Incluir
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Sheet de Detalhes */}
      <Sheet open={isDrawerOpen} onOpenChange={setIsDrawerOpen}>
        <SheetContent className="overflow-y-auto">
          <SheetHeader>
            <SheetTitle>Detalhes da AnÃƒÂ¡lise RFMS</SheetTitle>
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
                  <Label className="font-semibold">Empresa:</Label>
                  <p className="text-sm text-muted-foreground">{selectedRow.empresa || "-"}</p>
                </div>

                <div>
                  <Label className="font-semibold">Segmento:</Label>
                  <p className="text-sm text-muted-foreground">{selectedRow.segment || "-"}</p>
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
                    {selectedRow.recency_days != null ? `${selectedRow.recency_days} dias de recÃƒÂªncia` : ""}
                  </p>
                </div>

                <div>
                  <Label className="font-semibold">Score F:</Label>
                  <p className="text-sm text-muted-foreground">{selectedRow.f ?? "-"}</p>
                </div>

                <div>
                  <Label className="font-semibold">Score M:</Label>
                  <p className="text-sm text-muted-foreground">{selectedRow.m ?? "-"}</p>
                </div>

                <div className="col-span-2 p-3 rounded-lg bg-muted/50 border">
                  <Label className="font-semibold">Dados Financeiros:</Label>
                  <div className="grid grid-cols-2 gap-2 mt-2 text-sm">
                    <p>Receita Bruta Mensal: <span className="font-medium">
                      {selectedRow.receita_bruta_mensal != null ? formatCurrency(selectedRow.receita_bruta_mensal) : "-"}
                    </span></p>
                    <p>Ticket MÃƒÂ©dio: <span className="font-medium">
                      {selectedRow.ticket != null ? formatCurrency(selectedRow.ticket) : "-"}
                    </span></p>
                  </div>
                </div>

                <div>
                  <Label className="font-semibold">Vidas Ativas:</Label>
                  <p className="text-sm text-muted-foreground">{selectedRow.vidas ?? "-"}</p>
                </div>

                <div>
                  <Label className="font-semibold">ÃƒÅ¡ltimo Contato:</Label>
                  <p className="text-sm text-muted-foreground">
                    {selectedRow.last_contact_date ? new Date(selectedRow.last_contact_date).toLocaleDateString("pt-BR") : "-"}
                  </p>
                </div>

                <div>
                  <Label className="font-semibold">Dias sem Contato:</Label>
                  <p className="text-sm text-muted-foreground">{selectedRow.dias_sem_contato ?? "-"}</p>
                </div>

                <div>
                  <Label className="font-semibold">Contatos este MÃƒÂªs:</Label>
                  <p className="text-sm text-muted-foreground">{selectedRow.contact_this_month ?? 0}</p>
                </div>

                <div>
                  <Label className="font-semibold">Sinistralidade:</Label>
                  <p className="text-sm text-muted-foreground">
                    {selectedRow.sinistralidade != null ? `${selectedRow.sinistralidade.toFixed(1)}%` : "-"}
                  </p>
                </div>

                <div>
                  <Label className="font-semibold">Status:</Label>
                  <p className="text-sm text-muted-foreground">
                    {selectedRow.churned ? "Churned" : "Ativo"}
                  </p>
                </div>
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
};
