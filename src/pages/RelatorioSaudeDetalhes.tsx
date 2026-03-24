import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { supabase } from "../integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Skeleton } from "../components/ui/skeleton";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from "recharts";
import { AlertCircle, TrendingUp, Users, Clock, Star, DollarSign, Activity, ArrowLeft, Lightbulb } from "lucide-react";
import { Header } from "../components/Header";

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
  if (value == null) return "Ã¢â‚¬â€";
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(value);
};

const formatNumber = (value: number | null) => {
  if (value == null) return "Ã¢â‚¬â€";
  return new Intl.NumberFormat("pt-BR").format(value);
};

const formatMinutos = (value: number | null) => {
  if (value == null) return "Ã¢â‚¬â€";
  return `${value.toFixed(1)} min`;
};

const formatDate = (dateStr: string) => {
  const date = new Date(dateStr);
  return new Intl.DateTimeFormat("pt-BR", { 
    year: "numeric", 
    month: "long" 
  }).format(date);
};

export default function RelatorioSaudeDetalhes() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  
  const [report, setReport] = useState<HealthReport | null>(null);
  const [diagnoses, setDiagnoses] = useState<Diagnosis[]>([]);
  const [economy, setEconomy] = useState<Economy[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchReport = async () => {
    if (!id) return;
    
    setLoading(true);
    setError(null);

    try {
      const { data: reportData, error: reportError } = await supabase
        .from("health_reports")
        .select("*")
        .eq("id", id)
        .maybeSingle();

      if (reportError) throw reportError;
      
      if (!reportData) {
        setError("RelatÃƒÂ³rio nÃƒÂ£o encontrado.");
        setLoading(false);
        return;
      }

      setReport(reportData);

      // Buscar diagnÃƒÂ³sticos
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
      setError(err.message || "Erro ao carregar o relatÃƒÂ³rio");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReport();
  }, [id]);

  const totalEconomia = economy.reduce((sum, item) => sum + (item.valor_total_brl || 0), 0);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f6f7f9] text-slate-800 dark:bg-slate-950 dark:text-slate-100">
        <Header />
        <main className="container mx-auto px-4 py-8">
          <Skeleton className="h-12 w-64 mb-6" />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <Skeleton key={i} className="h-32" />
            ))}
          </div>
        </main>
      </div>
    );
  }

  if (error || !report) {
    return (
      <div className="min-h-screen bg-[#f6f7f9] text-slate-800 dark:bg-slate-950 dark:text-slate-100">
        <Header />
        <main className="container mx-auto px-4 py-8 flex items-center justify-center">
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
        </main>
      </div>
    );
  }

  const chartData = economy.map((item) => ({
    name: item.especialidade,
    consultas: item.n_consultas,
  }));

  const riscos = report.raw?.riscos || [];
  const solucoes = report.raw?.solucoes || [];
  const recomendacoes = report.raw?.recomendacoes || [];

  return (
    <div className="min-h-screen bg-[#f6f7f9] text-slate-800 dark:bg-slate-950 dark:text-slate-100">
      <Header />
      
      <main className="container mx-auto px-4 py-8 space-y-8">
        <div className="mb-6">
          <Button
            variant="outline"
            onClick={() => navigate("/relatorio-saude")}
            className="mb-4"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Voltar para lista
          </Button>
          <h1 className="text-4xl font-bold text-foreground mb-2">
            RelatÃƒÂ³rio de SaÃƒÂºde Corporativo
          </h1>
          <p className="text-muted-foreground text-lg">{report.empresa}</p>
          <p className="text-muted-foreground text-sm">
            PerÃƒÂ­odo: {formatDate(report.periodo_inicio)} a {formatDate(report.periodo_fim)}
          </p>
        </div>

        {/* MÃƒÂ©tricas Principais */}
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
              <CardTitle className="text-sm font-medium">Total de UsuÃƒÂ¡rios</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{formatNumber(report.total_usuarios)}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Tempo MÃƒÂ©dio de Espera</CardTitle>
              <Clock className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{formatMinutos(report.media_espera_min)}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">SatisfaÃƒÂ§ÃƒÂ£o (CSAT)</CardTitle>
              <Star className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {report.csat ? report.csat.toFixed(1) : "Ã¢â‚¬â€"}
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
                {report.especialidade_principal || "Ã¢â‚¬â€"}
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

        {/* DiagnÃƒÂ³sticos mais recorrentes */}
        {diagnoses.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>DiagnÃƒÂ³sticos mais Recorrentes</CardTitle>
              <CardDescription>Top {diagnoses.length} diagnÃƒÂ³sticos identificados</CardDescription>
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
                        <p className="text-sm text-muted-foreground">CÃƒÂ³digo: {diag.code}</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* GrÃƒÂ¡fico de Consultas por Especialidade */}
        {chartData.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Consultas por Especialidade</CardTitle>
              <CardDescription>DistribuiÃƒÂ§ÃƒÂ£o de consultas realizadas</CardDescription>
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
              <CardDescription>Detalhamento de economia gerada por ÃƒÂ¡rea mÃƒÂ©dica</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-border">
                      <th className="text-left p-3 font-semibold">Especialidade</th>
                      <th className="text-right p-3 font-semibold">Consultas</th>
                      <th className="text-right p-3 font-semibold">Valor MÃƒÂ©dio</th>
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
              <div className="space-y-4">
                {riscos.map((risco: any, idx: number) => (
                  <div key={idx} className="border-l-4 border-destructive pl-4 py-2">
                    <h4 className="font-semibold text-sm mb-2 capitalize">
                      {risco.tipo?.replace(/_/g, ' ') || 'Risco'}
                    </h4>
                    <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                      {risco.descricao || risco}
                    </p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* SoluÃƒÂ§ÃƒÂµes */}
        {solucoes.length > 0 && (
          <Card className="border-blue-500/50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-blue-600 dark:text-blue-400">
                <Lightbulb className="h-5 w-5" />
                SoluÃƒÂ§ÃƒÂµes Propostas
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {solucoes.map((solucao: any, idx: number) => (
                  <div key={idx} className="border-l-4 border-blue-500 pl-4 py-2">
                    <h4 className="font-semibold text-sm mb-2 capitalize text-blue-700 dark:text-blue-300">
                      {solucao.tipo?.replace(/_/g, ' ') || 'SoluÃƒÂ§ÃƒÂ£o'}
                    </h4>
                    <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                      {solucao.descricao || solucao}
                    </p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* RecomendaÃƒÂ§ÃƒÂµes */}
        {recomendacoes.length > 0 && (
          <Card className="border-primary/50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-primary">
                <TrendingUp className="h-5 w-5" />
                RecomendaÃƒÂ§ÃƒÂµes
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2">
                {recomendacoes.map((rec: any, idx: number) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="text-primary mt-1">Ã¢â‚¬Â¢</span>
                    <span className="whitespace-pre-wrap">
                      {typeof rec === 'string' ? rec : rec.descricao || JSON.stringify(rec)}
                    </span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  );
}
