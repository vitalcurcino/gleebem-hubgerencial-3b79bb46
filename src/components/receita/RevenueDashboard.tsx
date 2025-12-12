import { useEffect, useState, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { 
  PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, 
  CartesianGrid, Tooltip, Legend, LineChart, Line, Area, AreaChart 
} from "recharts";
import { DollarSign, TrendingUp, AlertTriangle, CheckCircle2, Clock, Users, Search, X, LineChartIcon } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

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
  RECEBIDO: "#22c55e",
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

export function RevenueDashboard() {
  const [loading, setLoading] = useState(true);
  const [months, setMonths] = useState<string[]>([]);
  const [selectedMonth, setSelectedMonth] = useState<string>("");
  const [summary, setSummary] = useState<MonthlySummary | null>(null);
  const [statusData, setStatusData] = useState<StatusData[]>([]);
  const [clientData, setClientData] = useState<ClientData[]>([]);
  const [filteredClientData, setFilteredClientData] = useState<ClientData[]>([]);
  const [selectedStatus, setSelectedStatus] = useState<string | null>(null);
  const [filterLoading, setFilterLoading] = useState(false);
  const [clientSearch, setClientSearch] = useState<string>("");
  const [allMonthsSummary, setAllMonthsSummary] = useState<MonthlySummary[]>([]);

  // Lista única de clientes para o filtro
  const clientList = useMemo(() => {
    return [...new Set(clientData.map(c => c.cliente_nome))].sort();
  }, [clientData]);

  useEffect(() => {
    loadMonths();
  }, []);

  useEffect(() => {
    if (selectedMonth) {
      loadMonthData(selectedMonth);
    }
  }, [selectedMonth]);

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
        setSelectedMonth(monthsList[0]);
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

      // Mapear dados para o formato esperado
      // Para dados antigos sem distinção atrasado/em_aberto, usamos valor_nao_pago como atrasado
      // (faturas antigas não pagas são por definição atrasadas)
      const clientDataMapped: ClientData[] = (clientResult || []).map((c) => {
        const valorNaoPago = Number(c.valor_nao_pago) || 0;
        const valorAtrasado = Number(c.valor_atrasado) || 0;
        const valorEmAberto = Number(c.valor_em_aberto) || 0;
        
        // Se ambos são 0 mas há valor não pago, considerar tudo como atrasado (dados antigos)
        const hasNoBreakdown = valorAtrasado === 0 && valorEmAberto === 0 && valorNaoPago > 0;
        
        return {
          cliente_nome: c.cliente_nome,
          valor_total: Number(c.valor_total) || 0,
          valor_pago: Number(c.valor_pago) || 0,
          valor_nao_pago: valorNaoPago,
          valor_atrasado: hasNoBreakdown ? valorNaoPago : valorAtrasado,
          valor_em_aberto: hasNoBreakdown ? 0 : valorEmAberto,
          quantidade: Number(c.quantidade) || 1,
        };
      }).sort((a, b) => b.valor_total - a.valor_total);

      setClientData(clientDataMapped);
    } catch (error) {
      console.error("Erro ao carregar dados do mês:", error);
    } finally {
      setLoading(false);
    }
  };

  const formatMonthLabel = (month: string) => {
    const [year, m] = month.split("-");
    const monthNames = [
      "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
      "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"
    ];
    return `${monthNames[parseInt(m) - 1]} ${year}`;
  };

  const loadFilteredClients = async (status: string | null, month: string) => {
    if (!status) {
      setFilteredClientData(clientData);
      return;
    }

    setFilterLoading(true);
    try {
      let query = supabase
        .from("revenue_entries")
        .select("cliente_nome, valor_total, valor_pago, valor_nao_pago")
        .eq("mes_referencia", month);

      if (status === "RECEBIDO") {
        query = query.eq("eh_recebido", true);
      } else if (status === "ATRASADO") {
        query = query.eq("eh_atrasado", true);
      } else if (status === "EM_ABERTO") {
        query = query.eq("eh_pendente", true).eq("eh_atrasado", false);
      }

      const { data, error } = await query;
      if (error) throw error;

      // Agregar por cliente com base no status filtrado
      const aggregated = (data || []).reduce((acc, entry) => {
        const nome = entry.cliente_nome || "Sem nome";
        if (!acc[nome]) {
          acc[nome] = { cliente_nome: nome, valor_total: 0, valor_pago: 0, valor_nao_pago: 0, valor_atrasado: 0, valor_em_aberto: 0, quantidade: 0 };
        }
        acc[nome].valor_total += Number(entry.valor_total) || 0;
        acc[nome].valor_pago += Number(entry.valor_pago) || 0;
        acc[nome].valor_nao_pago += Number(entry.valor_nao_pago) || 0;
        // Colocar no campo correto baseado no status filtrado
        if (status === "ATRASADO") {
          acc[nome].valor_atrasado += Number(entry.valor_nao_pago) || 0;
        } else if (status === "EM_ABERTO") {
          acc[nome].valor_em_aberto += Number(entry.valor_nao_pago) || 0;
        }
        acc[nome].quantidade += 1;
        return acc;
      }, {} as Record<string, ClientData>);

      const sorted = Object.values(aggregated).sort((a, b) => b.valor_total - a.valor_total);
      setFilteredClientData(sorted);
    } catch (error) {
      console.error("Erro ao filtrar clientes:", error);
      setFilteredClientData([]);
    } finally {
      setFilterLoading(false);
    }
  };

  const handleStatusClick = (status: string | null) => {
    const newStatus = selectedStatus === status ? null : status;
    setSelectedStatus(newStatus);
    loadFilteredClients(newStatus, selectedMonth);
  };

  // Sync filteredClientData when clientData changes or client search changes
  useEffect(() => {
    let filtered = clientData;
    
    // Aplicar filtro de busca por cliente
    if (clientSearch) {
      filtered = filtered.filter(c => 
        c.cliente_nome.toLowerCase().includes(clientSearch.toLowerCase())
      );
    }
    
    if (!selectedStatus) {
      setFilteredClientData(filtered);
    }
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

  // Cálculo do Ticket Médio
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

  // Dados para gráfico de evolução temporal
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
          <h3 className="text-lg font-medium text-foreground mb-2">Nenhum dado de receita disponível</h3>
          <p className="text-muted-foreground">
            Os dados serão exibidos aqui assim que forem recebidos via webhook.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Filters */}
      <div className="flex flex-wrap items-center gap-4">
        <div className="flex items-center gap-2">
          <label className="text-sm font-medium text-foreground">Mês:</label>
          <Select value={selectedMonth} onValueChange={setSelectedMonth}>
            <SelectTrigger className="w-48">
              <SelectValue placeholder="Selecione o mês" />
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

        <div className="flex items-center gap-2">
          <label className="text-sm font-medium text-foreground">Cliente:</label>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Buscar cliente..."
              value={clientSearch}
              onChange={(e) => setClientSearch(e.target.value)}
              className="w-64 pl-9 pr-9"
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
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card 
              className="border-border/50 bg-card/50 hover:border-primary/30 transition-all cursor-pointer"
              onClick={() => handleStatusClick(null)}
            >
              <CardContent className="p-6">
                <div className="flex items-center gap-4">
                  <div className="p-3 rounded-xl bg-primary/10">
                    <DollarSign className="h-6 w-6 text-primary" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Total Geral</p>
                    <p className="text-xl font-bold text-foreground">
                      {formatCurrency(summary?.valor_total_geral || 0)}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card 
              className={`border-border/50 bg-card/50 hover:border-success/30 transition-all cursor-pointer ${selectedStatus === "RECEBIDO" ? "ring-2 ring-success border-success" : ""}`}
              onClick={() => handleStatusClick("RECEBIDO")}
            >
              <CardContent className="p-6">
                <div className="flex items-center gap-4">
                  <div className="p-3 rounded-xl bg-success/10">
                    <CheckCircle2 className="h-6 w-6 text-success" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Recebido</p>
                    <p className="text-xl font-bold text-success">
                      {formatCurrency(summary?.valor_total_recebido || 0)}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card 
              className={`border-border/50 bg-card/50 hover:border-blue-500/30 transition-all cursor-pointer ${selectedStatus === "EM_ABERTO" ? "ring-2 ring-blue-500 border-blue-500" : ""}`}
              onClick={() => handleStatusClick("EM_ABERTO")}
            >
              <CardContent className="p-6">
                <div className="flex items-center gap-4">
                  <div className="p-3 rounded-xl bg-blue-500/10">
                    <Clock className="h-6 w-6 text-blue-500" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Em Aberto</p>
                    <p className="text-xl font-bold text-blue-500">
                      {formatCurrency(summary?.valor_total_em_aberto || 0)}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card 
              className={`border-border/50 bg-card/50 hover:border-destructive/30 transition-all cursor-pointer ${selectedStatus === "ATRASADO" ? "ring-2 ring-destructive border-destructive" : ""}`}
              onClick={() => handleStatusClick("ATRASADO")}
            >
              <CardContent className="p-6">
                <div className="flex items-center gap-4">
                  <div className="p-3 rounded-xl bg-destructive/10">
                    <AlertTriangle className="h-6 w-6 text-destructive" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Vencido</p>
                    <p className="text-xl font-bold text-destructive">
                      {formatCurrency(summary?.valor_total_vencido || 0)}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Ticket Médio Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card className="border-border/50 bg-card/50">
              <CardContent className="p-6">
                <div className="flex items-center gap-4">
                  <div className="p-3 rounded-xl bg-purple-500/10">
                    <TrendingUp className="h-6 w-6 text-purple-500" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Ticket Médio (com Banese)</p>
                    <p className="text-xl font-bold text-purple-500">
                      {formatCurrency(ticketMedioComBanese)}
                    </p>
                    <p className="text-xs text-muted-foreground">{clientData.length} clientes</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-border/50 bg-card/50">
              <CardContent className="p-6">
                <div className="flex items-center gap-4">
                  <div className="p-3 rounded-xl bg-orange-500/10">
                    <TrendingUp className="h-6 w-6 text-orange-500" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Ticket Médio (sem Banese)</p>
                    <p className="text-xl font-bold text-orange-500">
                      {formatCurrency(ticketMedioSemBanese)}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {clientData.filter(c => !c.cliente_nome.toLowerCase().includes("banese")).length} clientes
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Timeline Chart - Evolução Temporal */}
          {timelineChartData.length > 1 && (
            <Card className="border-border/50 bg-card/50">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <LineChartIcon className="h-5 w-5 text-primary" />
                  Evolução do Faturamento ao Longo do Tempo
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={350}>
                  <AreaChart data={timelineChartData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorRecebido" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#22c55e" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="#22c55e" stopOpacity={0}/>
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
                      tick={{ fontSize: 11 }}
                      interval={Math.max(0, Math.floor(timelineChartData.length / 12))}
                    />
                    <YAxis 
                      stroke="hsl(var(--muted-foreground))"
                      tickFormatter={(v) => `R$ ${(v / 1000).toFixed(0)}k`}
                      tick={{ fontSize: 11 }}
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
                      }}
                    />
                    <Legend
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
                      stroke="#22c55e" 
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
                {STATUS_LABELS[selectedStatus]} ✕
              </span>
            </div>
          )}

          {/* Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Pie Chart - Por Status */}
            <Card className="border-border/50 bg-card/50">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <TrendingUp className="h-5 w-5 text-primary" />
                  Distribuição por Status
                </CardTitle>
              </CardHeader>
              <CardContent>
                {pieChartData.length > 0 ? (
                  <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                      <Pie
                        data={pieChartData}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={100}
                        paddingAngle={2}
                        dataKey="value"
                        label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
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
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-[300px] flex items-center justify-center text-muted-foreground">
                    Sem dados de status
                  </div>
                )}

                {/* Status Legend */}
                <div className="flex flex-wrap justify-center gap-4 mt-4">
                  {pieChartData.map((item) => (
                    <div key={item.name} className="flex items-center gap-2">
                      <div
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: item.color }}
                      />
                      <span className="text-sm text-muted-foreground">
                        {item.name}: {item.quantidade} faturas
                      </span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Bar Chart - Top Clientes */}
            <Card className="border-border/50 bg-card/50">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Users className="h-5 w-5 text-primary" />
                  Top 10 Clientes
                </CardTitle>
              </CardHeader>
              <CardContent>
                {barChartData.length > 0 ? (
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={barChartData} layout="vertical" margin={{ left: 20 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                      <XAxis
                        type="number"
                        tickFormatter={(v) => `R$ ${(v / 1000).toFixed(0)}k`}
                        stroke="hsl(var(--muted-foreground))"
                      />
                      <YAxis
                        type="category"
                        dataKey="name"
                        width={100}
                        tick={{ fontSize: 11 }}
                        stroke="hsl(var(--muted-foreground))"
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
                        }}
                      />
                      <Legend
                        formatter={(value) => {
                          const labels: Record<string, string> = {
                            valor_pago: "Pago",
                            valor_em_aberto: "Em Aberto",
                            valor_atrasado: "Atrasado",
                          };
                          return labels[value] || value;
                        }}
                      />
                      <Bar dataKey="valor_pago" stackId="a" fill="#22c55e" />
                      <Bar dataKey="valor_em_aberto" stackId="a" fill="#3b82f6" />
                      <Bar dataKey="valor_atrasado" stackId="a" fill="#ef4444" />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-[300px] flex items-center justify-center text-muted-foreground">
                    Sem dados de clientes
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Client Table */}
          <Card className="border-border/50 bg-card/50">
            <CardHeader>
              <CardTitle className="text-lg">Detalhamento por Cliente</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border">
                      <th className="text-left py-3 px-4 font-medium text-muted-foreground">Cliente</th>
                      <th className="text-right py-3 px-4 font-medium text-muted-foreground">Valor Total</th>
                      <th className="text-right py-3 px-4 font-medium text-muted-foreground">Pago</th>
                      <th className="text-right py-3 px-4 font-medium text-muted-foreground">Em Aberto</th>
                      <th className="text-right py-3 px-4 font-medium text-muted-foreground">Atrasado</th>
                      <th className="text-center py-3 px-4 font-medium text-muted-foreground">Qtd</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredClientData.map((client, idx) => (
                      <tr key={idx} className="border-b border-border/50 hover:bg-muted/30">
                        <td className="py-3 px-4 text-foreground">{client.cliente_nome}</td>
                        <td className="py-3 px-4 text-right text-foreground">{formatCurrency(client.valor_total)}</td>
                        <td className="py-3 px-4 text-right text-green-500">{formatCurrency(client.valor_pago)}</td>
                        <td className="py-3 px-4 text-right text-blue-500">{formatCurrency(client.valor_em_aberto)}</td>
                        <td className="py-3 px-4 text-right text-red-500">{formatCurrency(client.valor_atrasado)}</td>
                        <td className="py-3 px-4 text-center text-muted-foreground">{client.quantidade}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
