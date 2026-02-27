import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { DashboardSidebar } from "@/components/DashboardSidebar";
import { Header } from "@/components/Header";
import { Input } from "@/components/ui/input";
import { Search, AlertCircle, CheckCircle2, Clock, Filter } from "lucide-react";
import { CompanyCard } from "@/components/cisc/CompanyCard";
import { useToast } from "@/hooks/use-toast";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export default function CISCEmpresas() {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [npsFilter, setNpsFilter] = useState<string>("all");
  const [hasAccess, setHasAccess] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    const checkAccess = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        toast({
          title: "Acesso negado",
          description: "Você precisa estar autenticado.",
          variant: "destructive",
        });
        navigate("/auth");
        return;
      }

      const { data: roles } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", session.user.id);

      const userHasAccess = roles?.some((r) => r.role === "admin" || r.role === "colaborador");

      if (!userHasAccess) {
        toast({
          title: "Acesso negado",
          description: "Você não tem permissão para acessar o CISC.",
          variant: "destructive",
        });
        navigate("/");
        return;
      }

      setHasAccess(true);
    };

    checkAccess();
  }, [navigate, toast]);

  const {
    data: companies,
    isLoading,
    refetch,
  } = useQuery({
    queryKey: ["cisc-companies", searchTerm],
    queryFn: async () => {
      const { data: latestBatch } = await supabase
        .from("rfms_analyses")
        .select("generated_at")
        .order("generated_at", { ascending: false })
        .limit(1)
        .single();

      if (!latestBatch) return [];

      let query = supabase
        .from("rfms_analyses")
        .select("customer_id, empresa")
        .eq("generated_at", latestBatch.generated_at);

      if (searchTerm) {
        query = query.or(`empresa.ilike.%${searchTerm}%,customer_id.ilike.%${searchTerm}%`);
      }

      const { data: rfmsData, error } = await query;

      if (error) throw error;

      const companyIds = rfmsData?.map(c => c.customer_id).filter(Boolean) || [];
      
      const { data: csData } = await supabase
        .from("cs_company_summary")
        .select("*")
        .in("company_id", companyIds);

      const companiesMap = new Map(csData?.map(c => [c.company_id, c]) || []);
      
      return rfmsData?.map(rfms => {
        const csInfo = companiesMap.get(rfms.customer_id);
        return {
          company_id: rfms.customer_id,
          company_name: rfms.empresa || rfms.customer_id,
          cnpj: null,
          email: csInfo?.email || null,
          phone: csInfo?.phone || null,
          last_contact_date: csInfo?.last_contact_date || null,
          contacts_this_month: csInfo?.contacts_this_month || 0,
          last_nps: csInfo?.last_nps || null,
          last_nps_date: csInfo?.last_nps_date || null,
          last_contact_by: csInfo?.last_contact_by || null,
        };
      }).sort((a, b) => a.company_name.localeCompare(b.company_name)) || [];
    },
    enabled: hasAccess,
  });

  if (!hasAccess) {
    return null;
  }

  const filteredCompanies = companies?.filter((company) => {
    if (statusFilter !== "all") {
      const daysSinceContact = company.last_contact_date
        ? Math.floor(
            (Date.now() - new Date(company.last_contact_date).getTime()) /
              (1000 * 60 * 60 * 24)
          )
        : 999;

      if (statusFilter === "needs-attention" && daysSinceContact <= 30) return false;
      if (statusFilter === "active" && (daysSinceContact > 30 || !company.last_contact_date))
        return false;
      if (statusFilter === "inactive" && company.last_contact_date) return false;
    }

    if (npsFilter !== "all") {
      if (npsFilter === "promoter" && (company.last_nps === null || company.last_nps < 9))
        return false;
      if (
        npsFilter === "passive" &&
        (company.last_nps === null || company.last_nps < 7 || company.last_nps >= 9)
      )
        return false;
      if (npsFilter === "detractor" && (company.last_nps === null || company.last_nps >= 7))
        return false;
      if (npsFilter === "no-nps" && company.last_nps !== null) return false;
    }

    return true;
  });

  const statsCards = [
    {
      label: "Precisam Atenção",
      value: companies?.filter((c) => {
        const days = c.last_contact_date
          ? Math.floor((Date.now() - new Date(c.last_contact_date).getTime()) / (1000 * 60 * 60 * 24))
          : 999;
        return days > 30;
      }).length || 0,
      icon: AlertCircle,
      color: "text-destructive",
    },
    {
      label: "Ativos",
      value: companies?.filter((c) => {
        const days = c.last_contact_date
          ? Math.floor((Date.now() - new Date(c.last_contact_date).getTime()) / (1000 * 60 * 60 * 24))
          : 999;
        return days <= 30;
      }).length || 0,
      icon: CheckCircle2,
      color: "text-green-600",
    },
    {
      label: "Sem Contato",
      value: companies?.filter((c) => !c.last_contact_date).length || 0,
      icon: Clock,
      color: "text-orange-500",
    },
  ];

  return (
    <div className="flex min-h-screen w-full bg-[#f6f7f9] text-slate-800 dark:bg-slate-950 dark:text-slate-100">
      <DashboardSidebar />
      <div className="flex-1 flex min-w-0 flex-col">
        <Header />
        <main className="flex-1 overflow-auto p-4 md:p-8 pb-24 md:pb-8">
          <div className="max-w-7xl mx-auto space-y-6">
          <div className="space-y-2">
            <h1 className="text-3xl font-bold tracking-tight">Empresas</h1>
            <p className="text-muted-foreground">
              Gerencie relacionamentos e acompanhe o sucesso dos clientes
            </p>
          </div>

          {/* Quick Stats */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {statsCards.map((stat) => (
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

          {/* Filtros */}
          <div className="flex flex-col md:flex-row gap-4 p-4 rounded-lg border bg-card/50">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Buscar empresas..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>

            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full md:w-[180px]">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos Status</SelectItem>
                <SelectItem value="needs-attention">Precisa Atenção</SelectItem>
                <SelectItem value="active">Ativos</SelectItem>
                <SelectItem value="inactive">Sem Contato</SelectItem>
              </SelectContent>
            </Select>

            <Select value={npsFilter} onValueChange={setNpsFilter}>
              <SelectTrigger className="w-full md:w-[180px]">
                <SelectValue placeholder="NPS" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos NPS</SelectItem>
                <SelectItem value="promoter">Promotores (9-10)</SelectItem>
                <SelectItem value="passive">Neutros (7-8)</SelectItem>
                <SelectItem value="detractor">Detratores (0-6)</SelectItem>
                <SelectItem value="no-nps">Sem NPS</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {filteredCompanies && filteredCompanies.length > 0 && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Filter className="h-4 w-4" />
              <span>
                Mostrando {filteredCompanies.length} de {companies?.length || 0} empresas
              </span>
            </div>
          )}

          {/* Lista de Empresas */}
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mb-4" />
              <p className="text-muted-foreground">Carregando empresas...</p>
            </div>
          ) : filteredCompanies && filteredCompanies.length > 0 ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {filteredCompanies.map((company) => (
                <CompanyCard
                  key={company.company_id}
                  company={company}
                  onContactAdded={refetch}
                  onNPSAdded={refetch}
                />
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <div className="p-4 rounded-full bg-muted/50 mb-4">
                <Search className="h-8 w-8 text-muted-foreground" />
              </div>
              <h3 className="font-semibold text-lg mb-2">Nenhuma empresa encontrada</h3>
              <p className="text-muted-foreground max-w-md">
                {searchTerm || statusFilter !== "all" || npsFilter !== "all"
                  ? "Tente ajustar os filtros para encontrar o que procura"
                  : "Nenhuma empresa cadastrada no sistema"}
              </p>
            </div>
          )}
          </div>
        </main>
      </div>
    </div>
  );
}
