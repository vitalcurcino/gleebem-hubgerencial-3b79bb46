import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { DashboardSidebar } from "@/components/DashboardSidebar";
import { Input } from "@/components/ui/input";
import { Search, BarChart3, List } from "lucide-react";
import { CompanyCard } from "@/components/cisc/CompanyCard";
import { CISCDashboard } from "@/components/cisc/CISCDashboard";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default function CISC() {
  const [searchTerm, setSearchTerm] = useState("");
  const [isAdmin, setIsAdmin] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();

  // Verificar se é admin
  useEffect(() => {
    const checkAdmin = async () => {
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

      const hasAdminRole = roles?.some((r) => r.role === "admin");

      if (!hasAdminRole) {
        toast({
          title: "Acesso negado",
          description: "Apenas administradores podem acessar o CISC.",
          variant: "destructive",
        });
        navigate("/");
        return;
      }

      setIsAdmin(true);
    };

    checkAdmin();
  }, [navigate, toast]);

  const {
    data: companies,
    isLoading,
    refetch,
  } = useQuery({
    queryKey: ["cisc-companies", searchTerm],
    queryFn: async () => {
      // Buscar empresas únicas da análise RFMS mais recente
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

      // Buscar dados complementares do CS
      const companyIds = rfmsData?.map(c => c.customer_id).filter(Boolean) || [];
      
      const { data: csData } = await supabase
        .from("cs_company_summary")
        .select("*")
        .in("company_id", companyIds);

      // Mesclar dados RFMS com dados CS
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
    enabled: isAdmin,
  });

  if (!isAdmin) {
    return null;
  }

  return (
    <div className="flex min-h-screen bg-background">
      <DashboardSidebar />

      <main className="flex-1 p-8">
        <div className="max-w-7xl mx-auto">
          <div className="mb-8">
            <h1 className="text-3xl font-bold mb-2">
              Centro de Inteligência de Sucesso do Cliente
            </h1>
            <p className="text-muted-foreground">
              Gerencie contatos e acompanhe o NPS das suas empresas
            </p>
          </div>

          <Tabs defaultValue="dashboard" className="space-y-6">
            <TabsList>
              <TabsTrigger value="dashboard" className="gap-2">
                <BarChart3 className="h-4 w-4" />
                Dashboard
              </TabsTrigger>
              <TabsTrigger value="companies" className="gap-2">
                <List className="h-4 w-4" />
                Empresas
              </TabsTrigger>
            </TabsList>

            <TabsContent value="dashboard" className="space-y-6">
              <CISCDashboard />
            </TabsContent>

            <TabsContent value="companies" className="space-y-6">
              {/* Barra de Busca */}
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Buscar por nome ou CNPJ..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>

              {/* Lista de Empresas */}
              {isLoading ? (
                <div className="text-center py-8 text-muted-foreground">
                  Carregando empresas...
                </div>
              ) : companies && companies.length > 0 ? (
                <div className="grid grid-cols-1 gap-4">
                  {companies.map((company) => (
                    <CompanyCard
                      key={company.company_id}
                      company={company}
                      onContactAdded={refetch}
                      onNPSAdded={refetch}
                    />
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  {searchTerm
                    ? "Nenhuma empresa encontrada com esse critério"
                    : "Nenhuma empresa cadastrada"}
                </div>
              )}
            </TabsContent>
          </Tabs>
        </div>
      </main>
    </div>
  );
}
