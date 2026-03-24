import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Skeleton } from "../components/ui/skeleton";
import { Building2, Calendar, TrendingUp, FileText, AlertCircle } from "lucide-react";
import { Header } from "../components/Header";
import { useToast } from "../hooks/use-toast";

interface HealthReport {
  id: string;
  empresa: string;
  periodo_inicio: string;
  periodo_fim: string;
  total_consultas: number;
  total_usuarios: number | null;
  economia_total_brl: number | null;
  gerado_em: string;
}

const formatBRL = (value: number | null) => {
  if (value == null) return "Ã¢â‚¬â€";
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(value);
};

const formatDate = (dateStr: string) => {
  const date = new Date(dateStr);
  return new Intl.DateTimeFormat("pt-BR", { 
    day: "2-digit",
    month: "short",
    year: "numeric" 
  }).format(date);
};

const formatDateRange = (inicio: string, fim: string) => {
  const dateInicio = new Date(inicio);
  const dateFim = new Date(fim);
  
  const monthInicio = new Intl.DateTimeFormat("pt-BR", { month: "short" }).format(dateInicio);
  const monthFim = new Intl.DateTimeFormat("pt-BR", { month: "short" }).format(dateFim);
  const year = dateInicio.getFullYear();
  
  return `${monthInicio} - ${monthFim} ${year}`;
};

export default function RelatorioSaudeList() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [reports, setReports] = useState<HealthReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchReports();

    // Realtime: atualiza automaticamente quando novos relatÃƒÂ³rios chegarem
    const channel = supabase
      .channel('health-reports-changes')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'health_reports'
        },
        (payload) => {
          console.log('Ã¢Å“â€¦ Novo relatÃƒÂ³rio recebido:', payload.new);
          const newReport = payload.new as HealthReport;
          setReports((prev) => [newReport, ...prev]);
          
          toast({
            title: "Novo relatÃƒÂ³rio recebido!",
            description: `RelatÃƒÂ³rio de ${newReport.empresa} foi adicionado.`,
          });
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'health_reports'
        },
        (payload) => {
          console.log('Ã°Å¸â€â€ž RelatÃƒÂ³rio atualizado:', payload.new);
          setReports((prev) => 
            prev.map((r) => r.id === (payload.new as HealthReport).id ? payload.new as HealthReport : r)
          );
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [toast]);

  const fetchReports = async () => {
    setLoading(true);
    setError(null);

    try {
      const { data, error: fetchError } = await supabase
        .from("health_reports")
        .select("id, empresa, periodo_inicio, periodo_fim, total_consultas, total_usuarios, economia_total_brl, gerado_em")
        .order("gerado_em", { ascending: false });

      if (fetchError) throw fetchError;
      setReports(data || []);
    } catch (err: any) {
      setError(err.message || "Erro ao carregar relatÃƒÂ³rios");
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f6f7f9] text-slate-800 dark:bg-slate-950 dark:text-slate-100">
        <Header />
        <main className="container mx-auto px-4 py-8">
          <Skeleton className="h-12 w-64 mb-6" />
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <Skeleton key={i} className="h-48" />
            ))}
          </div>
        </main>
      </div>
    );
  }

  if (error) {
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
              <Button onClick={fetchReports} variant="outline" className="w-full">
                Tentar novamente
              </Button>
            </CardContent>
          </Card>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f6f7f9] text-slate-800 dark:bg-slate-950 dark:text-slate-100">
      <Header />
      
      <main className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-foreground mb-2 flex items-center gap-3">
            <FileText className="h-8 w-8" />
            RelatÃƒÂ³rios de SaÃƒÂºde Corporativo
          </h1>
          <p className="text-muted-foreground text-lg">
            {reports.length} {reports.length === 1 ? "relatÃƒÂ³rio encontrado" : "relatÃƒÂ³rios encontrados"}
          </p>
        </div>
        {reports.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <FileText className="h-16 w-16 text-muted-foreground mb-4" />
              <p className="text-xl font-semibold mb-2">Nenhum relatÃƒÂ³rio encontrado</p>
              <p className="text-muted-foreground text-center">
                Os relatÃƒÂ³rios enviados via webhook aparecerÃƒÂ£o aqui.
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {reports.map((report) => (
              <Card 
                key={report.id}
                className="group hover:shadow-elevated transition-all duration-300 cursor-pointer border-2 hover:border-primary/50 hover:scale-105"
                onClick={() => navigate(`/relatorio-saude/${report.id}`)}
              >
                <CardHeader>
                  <CardTitle className="flex items-start gap-2 group-hover:text-primary transition-colors">
                    <Building2 className="h-5 w-5 mt-0.5 shrink-0" />
                    <span className="line-clamp-2">{report.empresa}</span>
                  </CardTitle>
                  <CardDescription className="flex items-center gap-2 mt-2">
                    <Calendar className="h-4 w-4" />
                    {formatDateRange(report.periodo_inicio, report.periodo_fim)}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Consultas</span>
                    <span className="font-semibold">{report.total_consultas}</span>
                  </div>
                  
                  {report.total_usuarios != null && (
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground">UsuÃƒÂ¡rios</span>
                      <span className="font-semibold">{report.total_usuarios}</span>
                    </div>
                  )}

                  {report.economia_total_brl != null && (
                    <div className="flex items-center justify-between pt-2 border-t border-border">
                      <span className="text-sm text-muted-foreground flex items-center gap-1">
                        <TrendingUp className="h-4 w-4" />
                        Economia
                      </span>
                      <span className="font-bold text-primary">
                        {formatBRL(report.economia_total_brl)}
                      </span>
                    </div>
                  )}

                  <div className="pt-2 text-xs text-muted-foreground">
                    Gerado em {formatDate(report.gerado_em)}
                  </div>

                  <Button 
                    variant="outline" 
                    className="w-full mt-2"
                    onClick={(e) => {
                      e.stopPropagation();
                      navigate(`/relatorio-saude/${report.id}`);
                    }}
                  >
                    Ver detalhes
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
