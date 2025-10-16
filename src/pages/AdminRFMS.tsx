import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Header } from "@/components/Header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "sonner";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";
import { Users, DollarSign, TrendingUp, Calendar } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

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
}

const AdminRFMS = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [analyses, setAnalyses] = useState<RFMSAnalysis[]>([]);
  const [filteredAnalyses, setFilteredAnalyses] = useState<RFMSAnalysis[]>([]);
  
  // Filtros
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [selectedSegment, setSelectedSegment] = useState<string>("all");
  const [minSinistralidade, setMinSinistralidade] = useState<string>("");
  const [maxSinistralidade, setMaxSinistralidade] = useState<string>("");
  
  // Drawer
  const [selectedRow, setSelectedRow] = useState<RFMSAnalysis | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  
  // Métricas
  const [metrics, setMetrics] = useState({
    totalCustomers: 0,
    avgTicket: 0,
    topSegment: "-"
  });

  useEffect(() => {
    checkAuth();
  }, []);

  useEffect(() => {
    applyFilters();
  }, [analyses, startDate, endDate, selectedSegment, minSinistralidade, maxSinistralidade]);

  useEffect(() => {
    calculateMetrics();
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

      const { data: roles } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", session.user.id);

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
        .order("generated_at", { ascending: false });

      if (error) throw error;

      setAnalyses((data as any) || []);
      setFilteredAnalyses((data as any) || []);
    } catch (error) {
      console.error("Erro ao carregar análises:", error);
      toast.error("Erro ao carregar dados RFMS");
    }
  };

  const applyFilters = () => {
    let filtered = [...analyses];

    // Filtro por data
    if (startDate) {
      filtered = filtered.filter(
        (a) => !a.generated_at || new Date(a.generated_at) >= new Date(startDate)
      );
    }
    if (endDate) {
      filtered = filtered.filter(
        (a) => !a.generated_at || new Date(a.generated_at) <= new Date(endDate)
      );
    }

    // Filtro por segmento
    if (selectedSegment !== "all") {
      filtered = filtered.filter((a) => a.segment === selectedSegment);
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
      setMetrics({ totalCustomers: 0, avgTicket: 0, topSegment: "-" });
      return;
    }

    // Total de clientes únicos
    const uniqueCustomers = new Set(
      filteredAnalyses.map((a) => a.customer_id).filter(Boolean)
    );

    // Ticket médio
    const totalMonetary = filteredAnalyses.reduce(
      (sum, a) => sum + (a.monetary || 0),
      0
    );
    const avgTicket = totalMonetary / filteredAnalyses.length;

    // Segmento mais frequente
    const segmentCount: Record<string, number> = {};
    filteredAnalyses.forEach((a) => {
      if (a.segment) {
        segmentCount[a.segment] = (segmentCount[a.segment] || 0) + 1;
      }
    });

    const topSegment =
      Object.keys(segmentCount).length > 0
        ? Object.entries(segmentCount).sort((a, b) => b[1] - a[1])[0][0]
        : "-";

    setMetrics({
      totalCustomers: uniqueCustomers.size,
      avgTicket,
      topSegment,
    });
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
    // Criar bins de 0-100, 100-500, 500-1000, 1000-5000, 5000+
    const bins = [
      { range: "0-100", min: 0, max: 100, count: 0 },
      { range: "100-500", min: 100, max: 500, count: 0 },
      { range: "500-1k", min: 500, max: 1000, count: 0 },
      { range: "1k-5k", min: 1000, max: 5000, count: 0 },
      { range: "5k+", min: 5000, max: Infinity, count: 0 },
    ];

    filteredAnalyses.forEach((a) => {
      const monetary = a.monetary || 0;
      for (const bin of bins) {
        if (monetary >= bin.min && monetary < bin.max) {
          bin.count++;
          break;
        }
      }
    });

    return bins.map(({ range, count }) => ({ range, count }));
  };

  const uniqueSegments = Array.from(
    new Set(analyses.map((a) => a.segment).filter(Boolean))
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background to-muted flex items-center justify-center">
        <p className="text-muted-foreground">Carregando...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background to-muted">
      <Header />
      <main className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-foreground mb-2">
            Análise RFMS da Gleebem
          </h1>
          <p className="text-muted-foreground text-lg">
            Recency, Frequency, Monetary e Sinistralidade - Segmentação estratégica de clientes
          </p>
        </div>

        {/* Cards de Métricas */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Clientes Analisados</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{metrics.totalCustomers}</div>
              <p className="text-xs text-muted-foreground">Únicos identificados</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Ticket Médio</CardTitle>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                R$ {metrics.avgTicket.toFixed(2)}
              </div>
              <p className="text-xs text-muted-foreground">Valor monetário médio</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Segmento Líder</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{metrics.topSegment}</div>
              <p className="text-xs text-muted-foreground">Mais frequente</p>
            </CardContent>
          </Card>
        </div>

        {/* Filtros */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle>Filtros</CardTitle>
            <CardDescription>Refine a visualização dos dados</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="space-y-2">
                <Label htmlFor="start-date">Data Início</Label>
                <Input
                  id="start-date"
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="end-date">Data Fim</Label>
                <Input
                  id="end-date"
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="segment-filter">Segmento</Label>
                <Select value={selectedSegment} onValueChange={setSelectedSegment}>
                  <SelectTrigger id="segment-filter">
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
                  />
                  <Input
                    id="sinistralidade-max"
                    type="number"
                    placeholder="Max"
                    value={maxSinistralidade}
                    onChange={(e) => setMaxSinistralidade(e.target.value)}
                    step="0.1"
                  />
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Gráficos */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          <Card>
            <CardHeader>
              <CardTitle>Distribuição por Segmento</CardTitle>
              <CardDescription>Contagem de clientes por segmento</CardDescription>
            </CardHeader>
            <CardContent>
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

          <Card>
            <CardHeader>
              <CardTitle>Distribuição Monetária</CardTitle>
              <CardDescription>Histograma de valores</CardDescription>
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
            <CardDescription>
              {filteredAnalyses.length} análise(s) encontrada(s)
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Data</TableHead>
                    <TableHead>Cliente</TableHead>
                    <TableHead>Recência (dias)</TableHead>
                    <TableHead>Frequência</TableHead>
                    <TableHead>Monetário (R$)</TableHead>
                    <TableHead>Sinistralidade (%)</TableHead>
                    <TableHead>Segmento</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredAnalyses.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center text-muted-foreground">
                        Nenhum registro encontrado
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredAnalyses.map((row) => (
                      <TableRow
                        key={row.id}
                        className="cursor-pointer hover:bg-muted/50"
                        onClick={() => {
                          setSelectedRow(row);
                          setIsDrawerOpen(true);
                        }}
                      >
                        <TableCell>
                          {row.generated_at
                            ? new Date(row.generated_at).toLocaleDateString("pt-BR")
                            : "-"}
                        </TableCell>
                        <TableCell>{row.customer_id || "-"}</TableCell>
                        <TableCell>{row.recency_days ?? "-"}</TableCell>
                        <TableCell>{row.frequency ?? "-"}</TableCell>
                        <TableCell>
                          {row.monetary != null
                            ? `R$ ${row.monetary.toFixed(2)}`
                            : "-"}
                        </TableCell>
                        <TableCell>
                          {row.sinistralidade != null
                            ? `${row.sinistralidade.toFixed(1)}%`
                            : "-"}
                        </TableCell>
                        <TableCell>{row.segment || "-"}</TableCell>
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
              <SheetDescription>
                Cliente: {selectedRow?.customer_id || "N/A"}
              </SheetDescription>
            </SheetHeader>

            {selectedRow && (
              <div className="mt-6 space-y-4">
                <div>
                  <Label className="font-semibold">Gerado em:</Label>
                  <p className="text-sm text-muted-foreground">
                    {selectedRow.generated_at
                      ? new Date(selectedRow.generated_at).toLocaleString("pt-BR")
                      : "-"}
                  </p>
                </div>

                <div>
                  <Label className="font-semibold">Fonte:</Label>
                  <p className="text-sm text-muted-foreground">
                    {selectedRow.source || "-"}
                  </p>
                </div>

                <div>
                  <Label className="font-semibold">Score Total:</Label>
                  <p className="text-sm text-muted-foreground">
                    {selectedRow.score_total ?? "-"}
                  </p>
                </div>

                <div>
                  <Label className="font-semibold">Prioridade:</Label>
                  <p className="text-sm text-muted-foreground">
                    {selectedRow.prioridade || "-"}
                  </p>
                </div>

                <div>
                  <Label className="font-semibold">Recomendação:</Label>
                  <p className="text-sm text-muted-foreground">
                    {selectedRow.recomendacao || "-"}
                  </p>
                </div>

                <div>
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
