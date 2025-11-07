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
      let query = supabase.from("cs_company_summary").select("*");

      if (searchTerm) {
        query = query.or(
          `company_name.ilike.%${searchTerm}%,cnpj.ilike.%${searchTerm}%`
        );
      }

      const { data, error } = await query.order("company_name");

      if (error) throw error;
      return data;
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
