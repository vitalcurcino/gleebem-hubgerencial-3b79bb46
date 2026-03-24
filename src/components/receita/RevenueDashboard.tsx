import { useEffect, useState, useMemo } from "react";
import { supabase } from "../../integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select";
import { 
  PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, 
  CartesianGrid, Tooltip, Legend, LineChart, Line, Area, AreaChart 
} from "recharts";
import { DollarSign, TrendingUp, AlertTriangle, CheckCircle2, Clock, Users, Search, X, LineChartIcon, Percent, Handshake, Calculator } from "lucide-react";
import { Skeleton } from "../ui/skeleton";
import { Input } from "../ui/input";
import { Button } from "../ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../ui/tabs";
import { MarginDashboard } from "./MarginDashboard";
import { PartnershipsTab } from "./PartnershipsTab";
import { CACAnalysisPanel } from "./CACAnalysisPanel";
interface MonthlySummary {
  mes_referencia: string;
  valor_total_em_aberto: number;
  valor_total_recebido: number;
  valor_total_vencido: number;
  valor_total_geral: number;
}

interface StatusData {
  status: string;
  valor_total: number;
  valor_pago: number;
  valor_nao_pago: number;
  quantidade: number;
}

interface ClientData {
  cliente_nome: string;
  valor_total: number;
  valor_pago: number;
  valor_nao_pago: number;
  valor_atrasado: number;
  valor_em_aberto: number;
  quantidade: number;
}

const STATUS_COLORS: Record<string, string> = {
  RECEBIDO: "#0966ff",
  EM_ABERTO: "#3b82f6",
  ATRASADO: "#ef4444",
};

const STATUS_LABELS: Record<string, string> = {
  RECEBIDO: "Recebido",
  EM_ABERTO: "Em Aberto",
  ATRASADO: "Atrasado",
};

const formatCurrency = (value: number) => {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(value);
};

interface RevenueDashboardProps {
  onRefreshReady?: (refresh: () => Promise<void>) => void;
}

export function RevenueDashboard({ onRefreshReady }: RevenueDashboardProps = {}) {
  const [loading, setLoading] = useState(true);
  const [months, setMonths] = useState<string[]>([]);
  const [selectedMonth, setSelectedMonth] = useState<string>("");
  const [summary, setSummary] = useState<MonthlySummary | null>(null);
  const [statusData, setStatusData] = useState<StatusData[]>([]);
  const [clientData, setClientData] = useState<ClientData[]>([]);
  const [filteredClientData, setFilteredClientData] = useState<ClientData[]>([]);
  const [selectedStatus, setSelectedStatus] = useState<string | null>(null);
  
  const [clientSearch, setClientSearch] = useState<string>("");
  const [allMonthsSummary, setAllMonthsSummary] = useState<MonthlySummary[]>([]);
  const [canViewMargin, setCanViewMargin] = useState(false);
  const [activeTab, setActiveTab] = useState("faturamento");

  // Lista ÃƒÂºnica de clientes para o filtro
  const clientList = useMemo(() => {
    return [...new Set(clientData.map(c => c.cliente_nome))].sort();
  }, [clientData]);

  useEffect(() => {
    loadMonths();
    checkMarginAccess();
  }, []);

  useEffect(() => {
    if (selectedMonth) {
      loadMonthData(selectedMonth);
    }
  }, [selectedMonth]);

  // Expose refresh function to parent
  useEffect(() => {
    if (onRefreshReady) {
      onRefreshReady(async () => {
        await loadMonths();
      });
    }
  }, [onRefreshReady]);

  const checkMarginAccess = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user?.email) return;

      const { data } = await supabase
        .from("margin_authorized_users")
        .select("id")
        .eq("email", user.email.toLowerCase())
        .maybeSingle();

      setCanViewMargin(!!data);
    } catch (error) {
      console.error("Error checking margin access:", error);
    }
  };

  const loadMonths = async () => {
    try {
      const { data, error } = await supabase
        .from("revenue_monthly_summary")
        .select("*")
        .order("mes_referencia", { ascending: true });

      if (error) throw error;

      const summaries = data || [];
      setAllMonthsSummary(summaries);
      
      const monthsList = summaries.map((d) => d.mes_referencia).reverse();
      setMonths(monthsList);

      if (monthsList.length > 0) {
        // Selecionar o mÃƒÂªs atual se disponÃƒÂ­vel, senÃƒÂ£o o mais recente (primeiro da lista jÃƒÂ¡ ordenada decrescente)
        const now = new Date();
        const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
        // monthsList jÃƒÂ¡ estÃƒÂ¡ ordenado do mais recente ao mais antigo (por causa do .reverse())
        const monthToSelect = monthsList.includes(currentMonth) ? currentMonth : monthsList[0];
        setSelectedMonth(monthToSelect);
      } else {
        setLoading(false);
      }
    } catch (error) {
      console.error("Erro ao carregar meses:", error);
      setLoading(false);
    }
  };

  const loadMonthData = async (month: string) => {
    setLoading(true);
    try {
      // Carregar resumo
      const { data: summaryData, error: summaryError } = await supabase
        .from("revenue_monthly_summary")
        .select("*")
        .eq("mes_referencia", month)
        .maybeSingle();

      if (summaryError) throw summaryError;
      setSummary(summaryData);

      // Carregar dados por status
      const { data: statusResult, error: statusError } = await supabase
        .from("revenue_by_status")
        .select("*")
        .eq("mes_referencia", month);

      if (statusError) throw statusError;
      setStatusData(statusResult || []);

      // Carregar dados por cliente da tabela revenue_by_client
      const { data: clientResult, error: clientError } = await supabase
        .from("revenue_by_client")
        .select("*")
        .eq("mes_referencia", month);

      if (clientError) throw clientError;

      // Carregar breakdown atrasado/em_aberto da tabela revenue_entries (se existir)
      const { data: entriesBreakdown } = await supabase
        .from("revenue_entries")
        .select("cliente_nome, valor_nao_pago, eh_atrasado, eh_pendente")
        .eq("mes_referencia", month)
        .gt("valor_nao_pago", 0);

      // Agregar breakdown por cliente
      const breakdownByClient: Record<string, { atrasado: number; em_aberto: number }> = {};
      (entriesBreakdown || []).forEach((e) => {
        const nome = e.cliente_nome || "Sem nome";
        if (!breakdownByClient[nome]) {
          breakdownByClient[nome] = { atrasado: 0, em_aberto: 0 };
        }
        const valor = Number(e.valor_nao_pago) || 0;
        if (e.eh_atrasado) {
          breakdownByClient[nome].atrasado += valor;
        } else if (e.eh_pendente) {
          breakdownByClient[nome].em_aberto += valor;
        }
      });

      const hasEntriesData = Object.keys(breakdownByClient).length > 0;

      // Mapear dados para o formato esperado
      const clientDataMapped: ClientData[] = (clientResult || []).map((c) => {
        const valorNaoPago = Number(c.valor_nao_pago) || 0;
        const breakdown = breakdownByClient[c.cliente_nome];
        
        // Se temos dados de entries, usar o breakdown correto
        // SenÃƒÂ£o, para dados antigos, considerar tudo como atrasado
        let valorAtrasado = 0;
        let valorEmAberto = 0;
        
        if (hasEntriesData && breakdown) {
          valorAtrasado = breakdown.atrasado;
          valorEmAberto = breakdown.em_aberto;
        } else if (valorNaoPago > 0) {
          // Dados antigos sem breakdown: considerar tudo atrasado
          valorAtrasado = valorNaoPago;
          valorEmAberto = 0;
        }
        
        return {
          cliente_nome: c.cliente_nome,
          valor_total: Number(c.valor_total) || 0,
          valor_pago: Number(c.valor_pago) || 0,
          valor_nao_pago: valorNaoPago,
          valor_atrasado: valorAtrasado,
          valor_em_aberto: valorEmAberto,
          quantidade: Number(c.quantidade) || 1,
        };
      }).sort((a, b) => b.valor_total - a.valor_total);

      setClientData(clientDataMapped);
    } catch (error) {
      console.error("Erro ao carregar dados do mÃƒÂªs:", error);
    } finally {
      setLoading(false);
    }
  };

  const formatMonthLabel = (month: string) => {
    const [year, m] = month.split("-");
    const monthNames = [
      "Janeiro", "Fevereiro", "MarÃƒÂ§o", "Abril", "Maio", "Junho",
      "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"
    ];
    return `${monthNames[parseInt(m) - 1]} ${year}`;
  };

  // Filtrar clientes com base no status selecionado usando dados jÃƒÂ¡ carregados
  // (revenue_entries sÃƒÂ³ tem dados do mÃƒÂªs atual, entÃƒÂ£o usamos clientData agregado)
  const filterClientsByStatus = (status: string | null) => {
    if (!status) {
      return clientData;
    }

    // Filtrar baseado no status
    if (status === "RECEBIDO") {
      // Clientes que tÃƒÂªm valor pago > 0
      return clientData.filter(c => c.valor_pago > 0);
    } else if (status === "ATRASADO") {
      // Clientes que tÃƒÂªm valor atrasado > 0
      return clientData.filter(c => c.valor_atrasado > 0);
    } else if (status === "EM_ABERTO") {
      // Clientes que tÃƒÂªm valor em aberto > 0
      return clientData.filter(c => c.valor_em_aberto > 0);
    }
    
    return clientData;
  };

  const handleStatusClick = (status: string | null) => {
    const newStatus = selectedStatus === status ? null : status;
    setSelectedStatus(newStatus);
    // Filtro ÃƒÂ© aplicado no useEffect abaixo
  };

  // Sync filteredClientData when clientData, status or search changes
  useEffect(() => {
    // Primeiro, aplicar filtro de status
    let filtered = filterClientsByStatus(selectedStatus);
    
    // Depois, aplicar filtro de busca por cliente
    if (clientSearch) {
      filtered = filtered.filter(c => 
        c.cliente_nome.toLowerCase().includes(clientSearch.toLowerCase())
      );
    }
    
    setFilteredClientData(filtered);
  }, [clientData, selectedStatus, clientSearch]);

  const pieChartData = statusData.map((s) => ({
    name: STATUS_LABELS[s.status] || s.status,
    value: s.valor_total,
    color: STATUS_COLORS[s.status] || "#94a3b8",
    quantidade: s.quantidade,
    status: s.status,
  }));

  const barChartData = filteredClientData.slice(0, 10).map((c) => ({
    name: c.cliente_nome.length > 20 ? c.cliente_nome.substring(0, 20) + "..." : c.cliente_nome,
    fullName: c.cliente_nome,
    valor_pago: c.valor_pago,
    valor_em_aberto: c.valor_em_aberto,
    valor_atrasado: c.valor_atrasado,
  }));

  // CÃƒÂ¡lculo do Ticket MÃƒÂ©dio
  const ticketMedioComBanese = useMemo(() => {
    if (clientData.length === 0) return 0;
    const total = clientData.reduce((sum, c) => sum + c.valor_total, 0);
    return total / clientData.length;
  }, [clientData]);

  const ticketMedioSemBanese = useMemo(() => {
    const semBanese = clientData.filter(c => !c.cliente_nome.toLowerCase().includes("banese"));
    if (semBanese.length === 0) return 0;
    const total = semBanese.reduce((sum, c) => sum + c.valor_total, 0);
    return total / semBanese.length;
  }, [clientData]);

  // Dados para grÃƒÂ¡fico de evoluÃƒÂ§ÃƒÂ£o temporal
  const timelineChartData = useMemo(() => {
    return allMonthsSummary.map((m) => {
      const [year, month] = m.mes_referencia.split("-");
      const monthNames = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
      return {
        mes: `${monthNames[parseInt(month) - 1]}/${year.slice(2)}`,
        mes_referencia: m.mes_referencia,
        total: m.valor_total_geral,
        recebido: m.valor_total_recebido,
        em_aberto: m.valor_total_em_aberto,
        vencido: m.valor_total_vencido,
      };
    });
  }, [allMonthsSummary]);

  if (loading && months.length === 0) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-48" />
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-32" />
          ))}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Skeleton className="h-80" />
          <Skeleton className="h-80" />
        </div>
      </div>
    );
  }

  if (months.length === 0) {
    return (
      <Card className="border-border/50 bg-card/50">
        <CardContent className="p-8 text-center">
          <DollarSign className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <h3 className="text-lg font-medium text-foreground mb-2">Nenhum dado de receita disponÃƒÂ­vel</h3>
          <p className="text-muted-foreground">
            Os dados serÃƒÂ£o exibidos aqui assim que forem recebidos via webhook.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4 md:space-y-6 w-full overflow-hidden">
      {/* Tab Navigation */}
      <TabsList className={`grid w-full ${canViewMargin ? 'grid-cols-4' : 'grid-cols-2'}`}>
        <TabsTrigger value="faturamento" className="gap-1 md:gap-2 text-xs md:text-sm px-2 md:px-4">
          <DollarSign className="h-4 w-4" />
          <span>Fatur.</span>
        </TabsTrigger>
        <TabsTrigger value="cac" className="gap-1 md:gap-2 text-xs md:text-sm px-2 md:px-4">
          <Calculator className="h-4 w-4" />
          <span>CAC</span>
        </TabsTrigger>
        {canViewMargin && (
          <>
            <TabsTrigger value="margem" className="gap-1 md:gap-2 text-xs md:text-sm px-2 md:px-4">
              <Percent className="h-4 w-4" />
              <span>Margem</span>
            </TabsTrigger>
            <TabsTrigger value="parcerias" className="gap-1 md:gap-2 text-xs md:text-sm px-2 md:px-4">
              <Handshake className="h-4 w-4" />
              <span>Parcerias</span>
            </TabsTrigger>
          </>
        )}
      </TabsList>

      {/* Margin Tab */}
      {canViewMargin && (
        <TabsContent value="margem" className="mt-0">
          <MarginDashboard />
        </TabsContent>
      )}

      {/* Partnerships Tab */}
      {canViewMargin && (
        <TabsContent value="parcerias" className="mt-0">
          <PartnershipsTab />
        </TabsContent>
      )}

      {/* CAC Tab */}
      <TabsContent value="cac" className="mt-0">
        <CACAnalysisPanel />
      </TabsContent>

      {/* Revenue Tab */}
      <TabsContent value="faturamento" className="mt-0 space-y-4 md:space-y-6">
      {/* Filters */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-col gap-2">
          <label className="text-sm font-medium text-foreground">MÃƒÂªs:</label>
          <Select value={selectedMonth} onValueChange={setSelectedMonth}>
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Selecione o mÃƒÂªs" />
            </SelectTrigger>
            <SelectContent>
              {months.map((month) => (
                <SelectItem key={month} value={month}>
                  {formatMonthLabel(month)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-col gap-2">
          <label className="text-sm font-medium text-foreground">Cliente:</label>
          <div className="relative w-full">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Buscar cliente..."
              value={clientSearch}
              onChange={(e) => setClientSearch(e.target.value)}
              className="w-full pl-9 pr-9"
            />
            {clientSearch && (
              <Button
                variant="ghost"
                size="icon"
                className="absolute right-1 top-1/2 -translate-y-1/2 h-6 w-6"
                onClick={() => setClientSearch("")}
              >
                <X className="h-4 w-4" />
              </Button>
            )}
          </div>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-32" />
          ))}
        </div>
      ) : (
        <>
          {/* Summary Cards */}
          <div className="grid grid-cols-2 gap-2 md:grid-cols-4 md:gap-4">
            <Card 
              className="border-border/50 bg-card/50 hover:border-primary/30 transition-all cursor-pointer"
              onClick={() => handleStatusClick(null)}
            >
              <CardContent className="p-2 md:p-4">
                <div className="flex flex-col gap-1">
                  <div className="p-1.5 md:p-2 rounded-lg bg-primary/10 w-fit">
                    <DollarSign className="h-4 w-4 md:h-5 md:w-5 text-primary" />
                  </div>
                  <p className="text-[10px] md:text-xs text-muted-foreground">Total Geral</p>
                  <p className="text-sm md:text-lg font-bold text-foreground truncate">
                    {formatCurrency(summary?.valor_total_geral || 0)}
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card 
              className={`border-border/50 bg-card/50 hover:border-success/30 transition-all cursor-pointer ${selectedStatus === "RECEBIDO" ? "ring-2 ring-success border-success" : ""}`}
              onClick={() => handleStatusClick("RECEBIDO")}
            >
              <CardContent className="p-2 md:p-4">
                <div className="flex flex-col gap-1">
                  <div className="p-1.5 md:p-2 rounded-lg bg-success/10 w-fit">
                    <CheckCircle2 className="h-4 w-4 md:h-5 md:w-5 text-success" />
                  </div>
                  <p className="text-[10px] md:text-xs text-muted-foreground">Recebido</p>
                  <p className="text-sm md:text-lg font-bold text-success truncate">
                    {formatCurrency(summary?.valor_total_recebido || 0)}
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card 
              className={`border-border/50 bg-card/50 hover:border-blue-500/30 transition-all cursor-pointer ${selectedStatus === "EM_ABERTO" ? "ring-2 ring-blue-500 border-blue-500" : ""}`}
              onClick={() => handleStatusClick("EM_ABERTO")}
            >
              <CardContent className="p-2 md:p-4">
                <div className="flex flex-col gap-1">
                  <div className="p-1.5 md:p-2 rounded-lg bg-blue-500/10 w-fit">
                    <Clock className="h-4 w-4 md:h-5 md:w-5 text-blue-500" />
                  </div>
                  <p className="text-[10px] md:text-xs text-muted-foreground">Em Aberto</p>
                  <p className="text-sm md:text-lg font-bold text-blue-500 truncate">
                    {formatCurrency(summary?.valor_total_em_aberto || 0)}
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card 
              className={`border-border/50 bg-card/50 hover:border-destructive/30 transition-all cursor-pointer ${selectedStatus === "ATRASADO" ? "ring-2 ring-destructive border-destructive" : ""}`}
              onClick={() => handleStatusClick("ATRASADO")}
            >
              <CardContent className="p-2 md:p-4">
                <div className="flex flex-col gap-1">
                  <div className="p-1.5 md:p-2 rounded-lg bg-destructive/10 w-fit">
                    <AlertTriangle className="h-4 w-4 md:h-5 md:w-5 text-destructive" />
                  </div>
                  <p className="text-[10px] md:text-xs text-muted-foreground">Vencido</p>
                  <p className="text-sm md:text-lg font-bold text-destructive truncate">
                    {formatCurrency(summary?.valor_total_vencido || 0)}
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Ticket MÃƒÂ©dio Cards */}
          <div className="grid grid-cols-2 gap-2 md:gap-4">
            <Card className="border-border/50 bg-card/50">
              <CardContent className="p-2 md:p-4">
                <div className="flex flex-col gap-1">
                  <div className="p-1.5 md:p-2 rounded-lg bg-purple-500/10 w-fit">
                    <TrendingUp className="h-4 w-4 md:h-5 md:w-5 text-purple-500" />
                  </div>
                  <p className="text-[10px] md:text-xs text-muted-foreground">Ticket MÃƒÂ©dio (c/ Banese)</p>
                  <p className="text-sm md:text-lg font-bold text-purple-500 truncate">
                    {formatCurrency(ticketMedioComBanese)}
                  </p>
                  <p className="text-[10px] text-muted-foreground">{clientData.length} clientes</p>
                </div>
              </CardContent>
            </Card>

            <Card className="border-border/50 bg-card/50">
              <CardContent className="p-2 md:p-4">
                <div className="flex flex-col gap-1">
                  <div className="p-1.5 md:p-2 rounded-lg bg-orange-500/10 w-fit">
                    <TrendingUp className="h-4 w-4 md:h-5 md:w-5 text-orange-500" />
                  </div>
                  <p className="text-[10px] md:text-xs text-muted-foreground">Ticket MÃƒÂ©dio (s/ Banese)</p>
                  <p className="text-sm md:text-lg font-bold text-orange-500 truncate">
                    {formatCurrency(ticketMedioSemBanese)}
                  </p>
                  <p className="text-[10px] text-muted-foreground">
                    {clientData.filter(c => !c.cliente_nome.toLowerCase().includes("banese")).length} clientes
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Timeline Chart - EvoluÃƒÂ§ÃƒÂ£o Temporal */}
          {timelineChartData.length > 1 && (
            <Card className="border-border/50 bg-card/50">
              <CardHeader className="pb-2 md:pb-6">
                <CardTitle className="flex items-center gap-2 text-sm md:text-lg">
                  <LineChartIcon className="h-4 w-4 md:h-5 md:w-5 text-primary" />
                  <span className="hidden sm:inline">EvoluÃƒÂ§ÃƒÂ£o do Faturamento ao Longo do Tempo</span>
                  <span className="sm:hidden">EvoluÃƒÂ§ÃƒÂ£o do Faturamento</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="p-2 md:p-6">
                <ResponsiveContainer width="100%" height={200}>
                  <AreaChart data={timelineChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorRecebido" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#0966ff" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="#0966ff" stopOpacity={0}/>
                      </linearGradient>
                      <linearGradient id="colorEmAberto" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                      </linearGradient>
                      <linearGradient id="colorVencido" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#ef4444" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="#ef4444" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis 
                      dataKey="mes" 
                      stroke="hsl(var(--muted-foreground))"
                      tick={{ fontSize: 9 }}
                      interval={Math.max(0, Math.floor(timelineChartData.length / 6))}
                    />
                    <YAxis 
                      stroke="hsl(var(--muted-foreground))"
                      tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`}
                      tick={{ fontSize: 9 }}
                      width={40}
                    />
                    <Tooltip
                      formatter={(value: number, name: string) => {
                        const labels: Record<string, string> = {
                          recebido: "Recebido",
                          em_aberto: "Em Aberto",
                          vencido: "Vencido",
                          total: "Total Geral",
                        };
                        return [formatCurrency(value), labels[name] || name];
                      }}
                      contentStyle={{
                        backgroundColor: "hsl(var(--card))",
                        border: "1px solid hsl(var(--border))",
                        borderRadius: "8px",
                        fontSize: "12px",
                      }}
                    />
                    <Legend
                      wrapperStyle={{ fontSize: "10px" }}
                      formatter={(value) => {
                        const labels: Record<string, string> = {
                          recebido: "Recebido",
                          em_aberto: "Em Aberto",
                          vencido: "Vencido",
                        };
                        return labels[value] || value;
                      }}
                    />
                    <Area 
                      type="monotone" 
                      dataKey="recebido" 
                      stroke="#0966ff" 
                      strokeWidth={2}
                      fillOpacity={1} 
                      fill="url(#colorRecebido)" 
                    />
                    <Area 
                      type="monotone" 
                      dataKey="em_aberto" 
                      stroke="#3b82f6" 
                      strokeWidth={2}
                      fillOpacity={1} 
                      fill="url(#colorEmAberto)" 
                    />
                    <Area 
                      type="monotone" 
                      dataKey="vencido" 
                      stroke="#ef4444" 
                      strokeWidth={2}
                      fillOpacity={1} 
                      fill="url(#colorVencido)" 
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          )}

          {/* Active Filter Indicator */}
          {selectedStatus && (
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">Filtro ativo:</span>
              <span 
                className="px-3 py-1 rounded-full text-sm font-medium text-white cursor-pointer hover:opacity-80"
                style={{ backgroundColor: STATUS_COLORS[selectedStatus] }}
                onClick={() => setSelectedStatus(null)}
              >
                {STATUS_LABELS[selectedStatus]} Ã¢Å“â€¢
              </span>
            </div>
          )}

          {/* Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-6">
            {/* Pie Chart - Por Status */}
            <Card className="border-border/50 bg-card/50">
              <CardHeader className="pb-2 md:pb-6">
                <CardTitle className="flex items-center gap-2 text-sm md:text-lg">
                  <TrendingUp className="h-4 w-4 md:h-5 md:w-5 text-primary" />
                  DistribuiÃƒÂ§ÃƒÂ£o por Status
                </CardTitle>
              </CardHeader>
              <CardContent className="p-2 md:p-6">
                {pieChartData.length > 0 ? (
                  <ResponsiveContainer width="100%" height={200}>
                    <PieChart>
                      <Pie
                        data={pieChartData}
                        cx="50%"
                        cy="50%"
                        innerRadius={40}
                        outerRadius={70}
                        paddingAngle={2}
                        dataKey="value"
                        label={({ name, percent }) => `${(percent * 100).toFixed(0)}%`}
                        onClick={(data) => handleStatusClick(data.status)}
                        style={{ cursor: "pointer" }}
                      >
                        {pieChartData.map((entry, index) => (
                          <Cell 
                            key={`cell-${index}`} 
                            fill={entry.color} 
                            opacity={selectedStatus && selectedStatus !== entry.status ? 0.3 : 1}
                          />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(value: number) => formatCurrency(value)}
                        contentStyle={{
                          backgroundColor: "hsl(var(--card))",
                          border: "1px solid hsl(var(--border))",
                          borderRadius: "8px",
                          fontSize: "12px",
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-[220px] md:h-[300px] flex items-center justify-center text-muted-foreground">
                    Sem dados de status
                  </div>
                )}

                {/* Status Legend */}
                <div className="flex flex-wrap justify-center gap-2 md:gap-4 mt-2 md:mt-4">
                  {pieChartData.map((item) => (
                    <div key={item.name} className="flex items-center gap-1 md:gap-2">
                      <div
                        className="w-2 h-2 md:w-3 md:h-3 rounded-full"
                        style={{ backgroundColor: item.color }}
                      />
                      <span className="text-xs md:text-sm text-muted-foreground">
                        {item.name}: {item.quantidade}
                      </span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Bar Chart - Top Clientes */}
            <Card className="border-border/50 bg-card/50">
              <CardHeader className="pb-2 md:pb-6">
                <CardTitle className="flex items-center gap-2 text-sm md:text-lg">
                  <Users className="h-4 w-4 md:h-5 md:w-5 text-primary" />
                  Top 10 Clientes
                </CardTitle>
              </CardHeader>
              <CardContent className="p-2 md:p-6">
                {barChartData.length > 0 ? (
                  <ResponsiveContainer width="100%" height={250}>
                    <BarChart data={barChartData} layout="vertical" margin={{ left: 0, right: 10 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                      <XAxis
                        type="number"
                        tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`}
                        stroke="hsl(var(--muted-foreground))"
                        tick={{ fontSize: 9 }}
                      />
                      <YAxis
                        type="category"
                        dataKey="name"
                        width={70}
                        tick={{ fontSize: 9 }}
                        stroke="hsl(var(--muted-foreground))"
                        tickFormatter={(v) => v.length > 12 ? v.substring(0, 12) + "..." : v}
                      />
                      <Tooltip
                        formatter={(value: number, name: string) => {
                          const labels: Record<string, string> = {
                            valor_pago: "Pago",
                            valor_em_aberto: "Em Aberto",
                            valor_atrasado: "Atrasado",
                          };
                          return [formatCurrency(value), labels[name] || name];
                        }}
                        labelFormatter={(label, payload) => payload?.[0]?.payload?.fullName || label}
                        contentStyle={{
                          backgroundColor: "hsl(var(--card))",
                          border: "1px solid hsl(var(--border))",
                          borderRadius: "8px",
                          fontSize: "12px",
                        }}
                      />
                      <Legend
                        wrapperStyle={{ fontSize: "10px" }}
                        formatter={(value) => {
                          const labels: Record<string, string> = {
                            valor_pago: "Pago",
                            valor_em_aberto: "Aberto",
                            valor_atrasado: "Atrasado",
                          };
                          return labels[value] || value;
                        }}
                      />
                      <Bar dataKey="valor_pago" stackId="a" fill="#0966ff" />
                      <Bar dataKey="valor_em_aberto" stackId="a" fill="#3b82f6" />
                      <Bar dataKey="valor_atrasado" stackId="a" fill="#ef4444" />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-[280px] md:h-[300px] flex items-center justify-center text-muted-foreground">
                    Sem dados de clientes
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Client Table */}
          <Card className="border-border/50 bg-card/50">
            <CardHeader className="pb-2 md:pb-6">
              <CardTitle className="text-sm md:text-lg">Detalhamento por Cliente</CardTitle>
            </CardHeader>
            <CardContent className="p-2 md:p-6">
              <div className="overflow-x-auto -mx-2 md:mx-0">
                <table className="w-full text-xs md:text-sm min-w-[600px]">
                  <thead>
                    <tr className="border-b border-border">
                      <th className="text-left py-2 md:py-3 px-2 md:px-4 font-medium text-muted-foreground">Cliente</th>
                      <th className="text-right py-2 md:py-3 px-2 md:px-4 font-medium text-muted-foreground">Total</th>
                      <th className="text-right py-2 md:py-3 px-2 md:px-4 font-medium text-muted-foreground">Pago</th>
                      <th className="text-right py-2 md:py-3 px-2 md:px-4 font-medium text-muted-foreground">Aberto</th>
                      <th className="text-right py-2 md:py-3 px-2 md:px-4 font-medium text-muted-foreground">Atrasado</th>
                      <th className="text-center py-2 md:py-3 px-2 md:px-4 font-medium text-muted-foreground">Qtd</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredClientData.map((client, idx) => (
                      <tr key={idx} className="border-b border-border/50 hover:bg-muted/30">
                        <td className="py-2 md:py-3 px-2 md:px-4 text-foreground max-w-[120px] md:max-w-none truncate">{client.cliente_nome}</td>
                        <td className="py-2 md:py-3 px-2 md:px-4 text-right text-foreground whitespace-nowrap">{formatCurrency(client.valor_total)}</td>
                        <td className="py-2 md:py-3 px-2 md:px-4 text-right text-blue-500 whitespace-nowrap">{formatCurrency(client.valor_pago)}</td>
                        <td className="py-2 md:py-3 px-2 md:px-4 text-right text-blue-500 whitespace-nowrap">{formatCurrency(client.valor_em_aberto)}</td>
                        <td className="py-2 md:py-3 px-2 md:px-4 text-right text-red-500 whitespace-nowrap">{formatCurrency(client.valor_atrasado)}</td>
                        <td className="py-2 md:py-3 px-2 md:px-4 text-center text-muted-foreground">{client.quantidade}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </>
      )}
      </TabsContent>
    </Tabs>
  );
}
