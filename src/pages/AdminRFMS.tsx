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
    topSegment: "-",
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
      filtered = filtered.filter((a) => !a.generated_at || new Date(a.generated_at) >= new Date(startDate));
    }
    if (endDate) {
      filtered = filtered.filter((a) => !a.generated_at || new Date(a.generated_at) <= new Date(endDate));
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
    const uniqueCustomers = new Set(filteredAnalyses.map((a) => a.customer_id).filter(Boolean));

    // Score M médio
    const totalMonetary = filteredAnalyses.reduce((sum, a) => sum + (a.monetary || 0), 0);
    const avgTicket = totalMonetary / filteredAnalyses.length;

    // Segmento mais frequente
    const segmentCount: Record<string, number> = {};
    filteredAnalyses.forEach((a) => {
      if (a.segment) {
        segmentCount[a.segment] = (segmentCount[a.segment] || 0) + 1;
      }
    });

    const topSegment =
      Object.keys(segmentCount).length > 0 ? Object.entries(segmentCount).sort((a, b) => b[1] - a[1])[0][0] : "-";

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
          <h1 className="text-4xl font-bold text-foreground mb-2">CS GLEEBEM</h1>
          <p className="text-muted-foreground text-lg">
            Recência, Frequência, Valor Monetário e Sinistralidade - Segmentação estratégica de clientes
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
              <CardTitle className="text-sm font-medium">Score M Médio</CardTitle>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{metrics.avgTicket.toFixed(1)}</div>
              <p className="text-xs text-muted-foreground">Score monetário médio (0-5)</p>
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
                <Input id="start-date" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
              </div>

              <div className="space-y-2">
                <Label htmlFor="end-date">Data Fim</Label>
                <Input id="end-date" type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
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
              <CardTitle>Distribuição Monetária (Score M)</CardTitle>
              <CardDescription>Distribuição do score M (0-5)</CardDescription>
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
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredAnalyses.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={20} className="text-center text-muted-foreground">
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
                          {row.generated_at ? new Date(row.generated_at).toLocaleDateString("pt-BR") : "-"}
                        </TableCell>
                        <TableCell>{row.customer_id || "-"}</TableCell>
                        <TableCell>{row.status || "-"}</TableCell>
                        <TableCell>{row.rfm || "-"}</TableCell>
                        <TableCell>{row.r ?? "-"}</TableCell>
                        <TableCell>{row.f ?? "-"}</TableCell>
                        <TableCell>{row.m ?? "-"}</TableCell>
                        <TableCell>{row.segment || "-"}</TableCell>
                        <TableCell>{row.prioridade_int ?? "-"}</TableCell>
                        <TableCell>{row.vidas_ativas ?? "-"}</TableCell>
                        <TableCell>{row.freq30d ?? "-"}</TableCell>
                        <TableCell>{row.sinistralidade != null ? `${row.sinistralidade.toFixed(1)}%` : "-"}</TableCell>
                        <TableCell>{row.csat_medio != null ? row.csat_medio.toFixed(2) : "-"}</TableCell>
                        <TableCell>{row.especialidade_principal || "-"}</TableCell>
                        <TableCell>{row.mes_referencia || "-"}</TableCell>
                        <TableCell>{row.pagamento_status_mes || "-"}</TableCell>
                        <TableCell>{row.valor_total_mes != null ? `R$ ${row.valor_total_mes.toFixed(2)}` : "-"}</TableCell>
                        <TableCell>{row.valor_pago_mes != null ? `R$ ${row.valor_pago_mes.toFixed(2)}` : "-"}</TableCell>
                        <TableCell>{row.valor_em_aberto_mes != null ? `R$ ${row.valor_em_aberto_mes.toFixed(2)}` : "-"}</TableCell>
                        <TableCell>{row.pagante ? "Sim" : "Não"}</TableCell>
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
