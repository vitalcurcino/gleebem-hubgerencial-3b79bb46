import { useEffect, useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from "recharts";
import { AlertCircle, TrendingUp, Users, Clock, Star, DollarSign, Activity } from "lucide-react";

interface HealthReport {
  id: string;
  empresa: string;
  periodo_inicio: string;
  periodo_fim: string;
  total_consultas: number;
  total_usuarios: number | null;
  media_espera_min: number | null;
  csat: number | null;
  especialidade_principal: string | null;
  economia_total_brl: number | null;
  gerado_em: string;
  raw: any;
}

interface Diagnosis {
  rank: number;
  code: string | null;
  name: string;
}

interface Economy {
  especialidade: string;
  n_consultas: number;
  valor_medio_brl: number | null;
  valor_total_brl: number | null;
}

const formatBRL = (value: number | null) => {
  if (value == null) return "—";
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(value);
};

const formatNumber = (value: number | null) => {
  if (value == null) return "—";
  return new Intl.NumberFormat("pt-BR").format(value);
};

const formatMinutos = (value: number | null) => {
  if (value == null) return "—";
  return `${value.toFixed(1)} min`;
};

const formatDate = (dateStr: string) => {
  const date = new Date(dateStr);
  return new Intl.DateTimeFormat("pt-BR", { 
    year: "numeric", 
    month: "long" 
  }).format(date);
};

export default function HealthReport() {
  const { empresa } = useParams<{ empresa: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  
  const [report, setReport] = useState<HealthReport | null>(null);
  const [diagnoses, setDiagnoses] = useState<Diagnosis[]>([]);
  const [economy, setEconomy] = useState<Economy[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  const [inicioFilter, setInicioFilter] = useState(searchParams.get("inicio") || "");
  const [fimFilter, setFimFilter] = useState(searchParams.get("fim") || "");

  const fetchReport = async () => {
    if (!empresa) return;
    
    setLoading(true);
    setError(null);

    try {
      let query = supabase
        .from("health_reports")
        .select("*")
        .eq("empresa", decodeURIComponent(empresa));

      const inicio = searchParams.get("inicio");
      const fim = searchParams.get("fim");

      if (inicio && fim) {
        query = query
          .gte("periodo_inicio", `${inicio}-01`)
          .lte("periodo_fim", `${fim}-31`);
      }

      const { data: reportData, error: reportError } = await query
        .order("gerado_em", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (reportError) throw reportError;
      
      if (!reportData) {
        setError("Nenhum relatório encontrado para esta empresa.");
        setLoading(false);
        return;
      }

      setReport(reportData);

      // Buscar diagnósticos
      const { data: diagData } = await supabase
        .from("health_report_diagnoses")
        .select("*")
        .eq("report_id", reportData.id)
        .order("rank", { ascending: true });

      setDiagnoses(diagData || []);

      // Buscar economia
      const { data: ecoData } = await supabase
        .from("health_report_economy")
        .select("*")
        .eq("report_id", reportData.id)
        .order("n_consultas", { ascending: false });

      setEconomy(ecoData || []);
    } catch (err: any) {
      setError(err.message || "Erro ao carregar o relatório");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReport();
  }, [empresa, searchParams]);

  const handleApplyFilters = () => {
    const params = new URLSearchParams();
    if (inicioFilter) params.set("inicio", inicioFilter);
    if (fimFilter) params.set("fim", fimFilter);
    setSearchParams(params);
  };

  const totalEconomia = economy.reduce((sum, item) => sum + (item.valor_total_brl || 0), 0);

  if (loading) {
    return (
      <div className="min-h-screen bg-background p-4 md:p-8">
        <div className="max-w-7xl mx-auto space-y-6">
          <Skeleton className="h-12 w-64" />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <Skeleton key={i} className="h-32" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error || !report) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="max-w-md w-full">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-destructive">
              <AlertCircle className="h-5 w-5" />
              Erro
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground mb-4">{error}</p>
            <Button onClick={fetchReport} variant="outline" className="w-full">
              Tentar novamente
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const chartData = economy.map((item) => ({
    name: item.especialidade,
    consultas: item.n_consultas,
  }));

  const riscos = report.raw?.riscos || [];
  const recomendacoes = report.raw?.recomendacoes || [];

  return (
    <div className="min-h-screen bg-background">
      <div className="bg-primary text-primary-foreground py-8 px-4 md:px-8">
        <div className="max-w-7xl mx-auto">
          <h1 className="text-3xl md:text-4xl font-bold mb-2">
            Relatório de Saúde Corporativo
          </h1>
          <p className="text-lg opacity-90">{report.empresa}</p>
          <p className="text-sm opacity-75 mt-1">
            Período: {formatDate(report.periodo_inicio)} a {formatDate(report.periodo_fim)}
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto p-4 md:p-8 space-y-8">
        {/* Filtros */}
        <Card>
          <CardHeader>
            <CardTitle>Filtrar por Período</CardTitle>
            <CardDescription>Selecione o mês inicial e final (formato: AAAA-MM)</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col md:flex-row gap-4">
              <Input
                type="month"
                placeholder="Início (AAAA-MM)"
                value={inicioFilter}
                onChange={(e) => setInicioFilter(e.target.value)}
                className="flex-1"
              />
              <Input
                type="month"
                placeholder="Fim (AAAA-MM)"
                value={fimFilter}
                onChange={(e) => setFimFilter(e.target.value)}
                className="flex-1"
              />
              <Button onClick={handleApplyFilters} className="md:w-auto">
                Aplicar
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Métricas Principais */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Total de Consultas</CardTitle>
              <Activity className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{formatNumber(report.total_consultas)}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Total de Usuários</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{formatNumber(report.total_usuarios)}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Tempo Médio de Espera</CardTitle>
              <Clock className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{formatMinutos(report.media_espera_min)}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Satisfação (CSAT)</CardTitle>
              <Star className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {report.csat ? report.csat.toFixed(1) : "—"}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Especialidade Principal</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-lg font-semibold truncate">
                {report.especialidade_principal || "—"}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Economia Total</CardTitle>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{formatBRL(report.economia_total_brl)}</div>
            </CardContent>
          </Card>
        </div>

        {/* Diagnósticos mais recorrentes */}
        {diagnoses.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Diagnósticos mais Recorrentes</CardTitle>
              <CardDescription>Top {diagnoses.length} diagnósticos identificados</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {diagnoses.map((diag, idx) => (
                  <div
                    key={idx}
                    className="flex items-start gap-3 p-3 rounded-lg bg-muted/50 hover:bg-muted transition-colors"
                  >
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground font-semibold text-sm">
                      {diag.rank}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium">{diag.name}</p>
                      {diag.code && (
                        <p className="text-sm text-muted-foreground">Código: {diag.code}</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Gráfico de Consultas por Especialidade */}
        {chartData.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Consultas por Especialidade</CardTitle>
              <CardDescription>Distribuição de consultas realizadas</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis 
                    dataKey="name" 
                    angle={-45}
                    textAnchor="end"
                    height={100}
                    className="text-xs"
                  />
                  <YAxis />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: "hsl(var(--popover))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: "var(--radius)"
                    }}
                  />
                  <Bar dataKey="consultas" fill="hsl(var(--primary))" radius={[8, 8, 0, 0]}>
                    {chartData.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={`hsl(var(--primary))`} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        )}

        {/* Tabela de Economia por Especialidade */}
        {economy.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Economia por Especialidade</CardTitle>
              <CardDescription>Detalhamento de economia gerada por área médica</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-border">
                      <th className="text-left p-3 font-semibold">Especialidade</th>
                      <th className="text-right p-3 font-semibold">Consultas</th>
                      <th className="text-right p-3 font-semibold">Valor Médio</th>
                      <th className="text-right p-3 font-semibold">Valor Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {economy.map((item, idx) => (
                      <tr key={idx} className="border-b border-border hover:bg-muted/50 transition-colors">
                        <td className="p-3">{item.especialidade}</td>
                        <td className="text-right p-3">{formatNumber(item.n_consultas)}</td>
                        <td className="text-right p-3">{formatBRL(item.valor_medio_brl)}</td>
                        <td className="text-right p-3 font-semibold">{formatBRL(item.valor_total_brl)}</td>
                      </tr>
                    ))}
                    <tr className="bg-muted font-semibold">
                      <td className="p-3" colSpan={3}>Total Geral</td>
                      <td className="text-right p-3">{formatBRL(totalEconomia)}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Riscos */}
        {riscos.length > 0 && (
          <Card className="border-destructive/50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-destructive">
                <AlertCircle className="h-5 w-5" />
                Riscos Identificados
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2">
                {riscos.map((risco: string, idx: number) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="text-destructive mt-1">•</span>
                    <span>{risco}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        )}

        {/* Recomendações */}
        {recomendacoes.length > 0 && (
          <Card className="border-primary/50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-primary">
                <TrendingUp className="h-5 w-5" />
                Recomendações
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2">
                {recomendacoes.map((rec: string, idx: number) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="text-primary mt-1">•</span>
                    <span>{rec}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
