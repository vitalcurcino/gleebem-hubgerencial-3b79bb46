import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Users,
  FileCheck,
  Target,
  TrendingUp,
  Search,
  AlertCircle,
  CheckCircle2,
  Clock,
  ArrowUpDown,
} from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

type SortField = "empresa" | "vidas_contratadas" | "vidas_cadastradas" | "potencial_vidas" | "gap_contratadas" | "ocupacao_contratadas";
type SortDirection = "asc" | "desc";

export function V3Panel() {
  const [searchTerm, setSearchTerm] = useState("");
  const [sortField, setSortField] = useState<SortField>("empresa");
  const [sortDirection, setSortDirection] = useState<SortDirection>("asc");

  // Fetch latest summary
  const { data: summary, isLoading: summaryLoading } = useQuery({
    queryKey: ["v3-lives-summary"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("v3_lives_summary")
        .select("*")
        .order("gerado_em", { ascending: false })
        .limit(1)
        .single();

      if (error) throw error;
      return data;
    },
  });

  // Fetch company data for the latest summary
  const { data: companies, isLoading: companiesLoading } = useQuery({
    queryKey: ["v3-lives-companies", summary?.id],
    queryFn: async () => {
      if (!summary?.id) return [];

      const { data, error } = await supabase
        .from("v3_lives_by_company")
        .select("*")
        .eq("summary_id", summary.id);

      if (error) throw error;
      return data || [];
    },
    enabled: !!summary?.id,
  });

  const isLoading = summaryLoading || companiesLoading;

  // Filter and sort companies
  const filteredCompanies = companies
    ?.filter((c) =>
      c.empresa.toLowerCase().includes(searchTerm.toLowerCase())
    )
    .sort((a, b) => {
      const aVal = a[sortField];
      const bVal = b[sortField];

      if (typeof aVal === "string" && typeof bVal === "string") {
        return sortDirection === "asc"
          ? aVal.localeCompare(bVal)
          : bVal.localeCompare(aVal);
      }

      const aNum = Number(aVal) || 0;
      const bNum = Number(bVal) || 0;
      return sortDirection === "asc" ? aNum - bNum : bNum - aNum;
    });

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortField(field);
      setSortDirection("asc");
    }
  };

  const SortButton = ({ field, children }: { field: SortField; children: React.ReactNode }) => (
    <Button
      variant="ghost"
      size="sm"
      className="h-auto p-0 hover:bg-transparent font-medium"
      onClick={() => handleSort(field)}
    >
      {children}
      <ArrowUpDown className="ml-1 h-3 w-3" />
    </Button>
  );

  const formatPercentage = (value: number | null) => {
    if (value === null || value === undefined) return "-";
    return `${(value * 100).toFixed(1)}%`;
  };

  const getOcupacaoColor = (value: number | null) => {
    if (value === null) return "text-muted-foreground";
    if (value >= 0.9) return "text-green-600";
    if (value >= 0.7) return "text-yellow-600";
    return "text-red-600";
  };

  const getGapBadge = (gap: number) => {
    if (gap === 0) return <Badge variant="outline" className="bg-green-50 text-green-700">OK</Badge>;
    if (gap > 0) return <Badge variant="outline" className="bg-red-50 text-red-700">-{gap}</Badge>;
    return <Badge variant="outline" className="bg-blue-50 text-blue-700">+{Math.abs(gap)}</Badge>;
  };

  // Stats cards
  const statsCards = [
    {
      title: "Vidas Contratadas",
      value: summary?.total_contratadas || 0,
      icon: FileCheck,
      description: "Total de vidas contratadas",
      color: "text-blue-600",
    },
    {
      title: "Vidas Cadastradas",
      value: summary?.total_cadastradas || 0,
      icon: Users,
      description: "Total de usuários cadastrados",
      color: "text-green-600",
    },
    {
      title: "Potencial de Vidas",
      value: summary?.total_potencial || 0,
      icon: Target,
      description: "Potencial total de vidas",
      color: "text-purple-600",
    },
    {
      title: "Taxa de Ocupação",
      value: summary?.total_contratadas
        ? `${((summary.total_cadastradas / summary.total_contratadas) * 100).toFixed(1)}%`
        : "0%",
      icon: TrendingUp,
      description: "Cadastradas / Contratadas",
      color: "text-orange-600",
    },
  ];

  // Quick stats for status
  const statusStats = [
    {
      label: "Com Gap",
      value: companies?.filter((c) => c.gap_contratadas > 0).length || 0,
      icon: AlertCircle,
      color: "text-destructive",
    },
    {
      label: "Completos",
      value: companies?.filter((c) => c.gap_contratadas <= 0).length || 0,
      icon: CheckCircle2,
      color: "text-green-600",
    },
    {
      label: "Total Empresas",
      value: summary?.total_empresas || 0,
      icon: Clock,
      color: "text-blue-600",
    },
  ];

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mb-4" />
        <p className="text-muted-foreground">Carregando dados...</p>
      </div>
    );
  }

  if (!summary) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <div className="p-4 rounded-full bg-muted/50 mb-4">
          <Users className="h-8 w-8 text-muted-foreground" />
        </div>
        <h3 className="font-semibold text-lg mb-2">Nenhum dado disponível</h3>
        <p className="text-muted-foreground max-w-md">
          Ainda não há dados do Painel V3. Configure o webhook no n8n para enviar os dados.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Última atualização */}
      <div className="text-sm text-muted-foreground">
        Última atualização:{" "}
        {format(new Date(summary.gerado_em), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {statsCards.map((stat, index) => (
          <Card key={index}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">{stat.title}</CardTitle>
              <stat.icon className={`h-4 w-4 ${stat.color}`} />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stat.value.toLocaleString("pt-BR")}</div>
              <p className="text-xs text-muted-foreground">{stat.description}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Quick Status Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {statusStats.map((stat) => (
          <div
            key={stat.label}
            className="p-4 rounded-lg border bg-card hover:shadow-md transition-shadow"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">{stat.label}</p>
                <p className="text-2xl font-bold mt-1">{stat.value}</p>
              </div>
              <stat.icon className={`h-8 w-8 ${stat.color}`} />
            </div>
          </div>
        ))}
      </div>

      {/* Search */}
      <div className="flex items-center gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Buscar empresa..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
        <Badge variant="secondary">
          {filteredCompanies?.length || 0} empresas
        </Badge>
      </div>

      {/* Table */}
      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>
                    <SortButton field="empresa">Empresa</SortButton>
                  </TableHead>
                  <TableHead className="text-right">
                    <SortButton field="vidas_contratadas">Contratadas</SortButton>
                  </TableHead>
                  <TableHead className="text-right">
                    <SortButton field="vidas_cadastradas">Cadastradas</SortButton>
                  </TableHead>
                  <TableHead className="text-right">
                    <SortButton field="potencial_vidas">Potencial</SortButton>
                  </TableHead>
                  <TableHead className="text-right">
                    <SortButton field="gap_contratadas">Gap</SortButton>
                  </TableHead>
                  <TableHead className="text-right">
                    <SortButton field="ocupacao_contratadas">Ocupação</SortButton>
                  </TableHead>
                  <TableHead>Observação</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredCompanies?.map((company) => (
                  <TableRow key={company.id}>
                    <TableCell className="font-medium">{company.empresa}</TableCell>
                    <TableCell className="text-right">
                      {company.vidas_contratadas.toLocaleString("pt-BR")}
                    </TableCell>
                    <TableCell className="text-right">
                      {company.vidas_cadastradas.toLocaleString("pt-BR")}
                    </TableCell>
                    <TableCell className="text-right">
                      {company.potencial_vidas.toLocaleString("pt-BR")}
                    </TableCell>
                    <TableCell className="text-right">
                      {getGapBadge(company.gap_contratadas)}
                    </TableCell>
                    <TableCell className={`text-right ${getOcupacaoColor(company.ocupacao_contratadas)}`}>
                      {formatPercentage(company.ocupacao_contratadas)}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground max-w-[200px] truncate">
                      {company.observacao || "-"}
                    </TableCell>
                  </TableRow>
                ))}
                {(!filteredCompanies || filteredCompanies.length === 0) && (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                      Nenhuma empresa encontrada
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
