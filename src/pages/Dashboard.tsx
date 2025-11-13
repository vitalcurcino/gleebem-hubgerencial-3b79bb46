import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Header } from "@/components/Header";
import { TutorialVideos } from "@/components/TutorialVideos";
import { FileText, Building2, Package, Shield, BarChart3, Target } from "lucide-react";
import { toast } from "sonner";

const Dashboard = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [company, setCompany] = useState<any>(null);
  const [services, setServices] = useState<any[]>([]);

  useEffect(() => {
    checkAuthAndLoadData();
  }, []);

  const checkAuthAndLoadData = async () => {
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session) {
        navigate("/auth");
        return;
      }

      // Verificar se é admin
      const { data: roles } = await supabase.from("user_roles").select("role").eq("user_id", session.user.id);

      const hasAdminRole = roles?.some((r) => r.role === "admin");
      setIsAdmin(hasAdminRole || false);

      // Carregar dados da empresa
      const { data: companyData } = await supabase
        .from("companies")
        .select("*")
        .eq("user_id", session.user.id)
        .single();

      setCompany(companyData);

      // Carregar serviços contratados
      if (companyData) {
        const { data: contractedServices } = await supabase
          .from("company_services")
          .select(
            `
            id,
            contracted_at,
            service:services (
              id,
              name,
              description
            )
          `,
          )
          .eq("company_id", companyData.id);

        setServices(contractedServices || []);
      }
    } catch (error: any) {
      console.error("Erro ao carregar dados:", error);
      toast.error("Erro ao carregar dados");
    } finally {
      setLoading(false);
    }
  };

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

      <main className="container mx-auto px-4 py-8 sm:py-12 max-w-7xl">
        {/* Hero Header */}
        <div className="mb-12 text-center space-y-3">
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold bg-gradient-to-r from-primary via-primary/80 to-primary/60 bg-clip-text text-transparent">
            Bem-vindo ao hub gerencial da Gleebem
          </h1>
          <p className="text-muted-foreground text-base sm:text-lg max-w-2xl mx-auto">
            Selecione uma opção para continuar
          </p>
        </div>

        {/* Vídeos Tutoriais */}
        <div className="mb-16">
          <TutorialVideos companyId={company?.id} />
        </div>

        {/* Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8 max-w-6xl mx-auto">
          {/* Formulário de Cadastro */}
          <Card
            className="group hover:shadow-xl transition-all duration-300 cursor-pointer border-2 hover:border-primary/50 hover:-translate-y-1 bg-card/50 backdrop-blur"
            onClick={() => navigate("/register")}
          >
            <CardHeader className="pb-3">
              <div className="flex flex-col items-center text-center gap-4">
                <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-primary/10 flex items-center justify-center group-hover:scale-110 group-hover:bg-primary/15 transition-all duration-300">
                  <FileText className="w-8 h-8 sm:w-10 sm:h-10 text-primary" />
                </div>
                <div>
                  <CardTitle className="text-lg sm:text-xl mb-1.5">Formulário de Cadastro</CardTitle>
                  <CardDescription className="text-sm sm:text-base">Preencher novo cadastro de usuário</CardDescription>
                </div>
              </div>
            </CardHeader>
          </Card>

          {/* Informações da Empresa */}
          <Card className="group hover:shadow-xl transition-all duration-300 border-2 hover:border-primary/50 hover:-translate-y-1 bg-card/50 backdrop-blur">
            <CardHeader className="pb-3">
              <div className="flex flex-col items-center text-center gap-4">
                <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-primary/10 flex items-center justify-center group-hover:scale-110 group-hover:bg-primary/15 transition-all duration-300">
                  <Building2 className="w-8 h-8 sm:w-10 sm:h-10 text-primary" />
                </div>
                <div>
                  <CardTitle className="text-lg sm:text-xl mb-1.5">Minha Empresa</CardTitle>
                  <CardDescription className="text-sm sm:text-base">Informações cadastrais da empresa</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {company ? (
                <div className="space-y-2 text-sm">
                  <p>
                    <strong>Nome:</strong> {company.name}
                  </p>
                  <p>
                    <strong>CNPJ:</strong> {company.cnpj || "Não informado"}
                  </p>
                  <p>
                    <strong>Email:</strong> {company.email || "Não informado"}
                  </p>
                  <p>
                    <strong>Telefone:</strong> {company.phone || "Não informado"}
                  </p>
                </div>
              ) : (
                <p className="text-muted-foreground text-sm">Nenhuma empresa cadastrada</p>
              )}
            </CardContent>
          </Card>

          {/* Serviços Contratados */}
          <Card className="group hover:shadow-xl transition-all duration-300 border-2 hover:border-primary/50 hover:-translate-y-1 bg-card/50 backdrop-blur">
            <CardHeader className="pb-3">
              <div className="flex flex-col items-center text-center gap-4">
                <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-primary/10 flex items-center justify-center group-hover:scale-110 group-hover:bg-primary/15 transition-all duration-300">
                  <Package className="w-8 h-8 sm:w-10 sm:h-10 text-primary" />
                </div>
                <div>
                  <CardTitle className="text-lg sm:text-xl mb-1.5">Serviços Contratados</CardTitle>
                  <CardDescription className="text-sm sm:text-base">Planos e serviços ativos</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {services.length > 0 ? (
                <ul className="space-y-2">
                  {services.map((item: any) => (
                    <li key={item.id} className="text-sm">
                      <strong>{item.service.name}</strong>
                      <p className="text-muted-foreground text-xs">{item.service.description}</p>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-muted-foreground text-sm">Nenhum serviço contratado</p>
              )}
            </CardContent>
          </Card>

          {/* Painel Administrativo - Apenas para Admin */}
          {isAdmin && (
            <Card
              className="group hover:shadow-xl transition-all duration-300 cursor-pointer border-2 hover:border-destructive/50 hover:-translate-y-1 bg-card/50 backdrop-blur"
              onClick={() => navigate("/admin")}
            >
              <CardHeader className="pb-3">
                <div className="flex flex-col items-center text-center gap-4">
                  <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-destructive/10 flex items-center justify-center group-hover:scale-110 group-hover:bg-destructive/15 transition-all duration-300">
                    <Shield className="w-8 h-8 sm:w-10 sm:h-10 text-destructive" />
                  </div>
                  <div>
                    <CardTitle className="text-lg sm:text-xl mb-1.5">Painel Administrativo</CardTitle>
                    <CardDescription className="text-sm sm:text-base">Gerenciar usuários, empresas e serviços</CardDescription>
                  </div>
                </div>
              </CardHeader>
            </Card>
          )}

          {/* CISC - Apenas para Admin */}
          {isAdmin && (
            <Card
              className="group hover:shadow-xl transition-all duration-300 cursor-pointer border-2 hover:border-primary/50 hover:-translate-y-1 bg-card/50 backdrop-blur"
              onClick={() => navigate("/cisc")}
            >
              <CardHeader className="pb-3">
                <div className="flex flex-col items-center text-center gap-4">
                  <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-primary/10 flex items-center justify-center group-hover:scale-110 group-hover:bg-primary/15 transition-all duration-300">
                    <Target className="w-8 h-8 sm:w-10 sm:h-10 text-primary" />
                  </div>
                  <div>
                    <CardTitle className="text-lg sm:text-xl mb-1.5">CISC</CardTitle>
                    <CardDescription className="text-sm sm:text-base">Centro de Inteligência de Sucesso do Cliente</CardDescription>
                  </div>
                </div>
              </CardHeader>
            </Card>
          )}

          {/* Análise RFMS - Apenas para Admin */}
          {isAdmin && (
            <Card
              className="group hover:shadow-xl transition-all duration-300 cursor-pointer border-2 hover:border-primary/50 hover:-translate-y-1 bg-card/50 backdrop-blur"
              onClick={() => navigate("/admin/rfms")}
            >
              <CardHeader className="pb-3">
                <div className="flex flex-col items-center text-center gap-4">
                  <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-primary/10 flex items-center justify-center group-hover:scale-110 group-hover:bg-primary/15 transition-all duration-300">
                    <BarChart3 className="w-8 h-8 sm:w-10 sm:h-10 text-primary" />
                  </div>
                  <div>
                    <CardTitle className="text-lg sm:text-xl mb-1.5">Análise RFMS</CardTitle>
                    <CardDescription className="text-sm sm:text-base">Visualize métricas e segmentações de clientes</CardDescription>
                  </div>
                </div>
              </CardHeader>
            </Card>
          )}
        </div>
      </main>
    </div>
  );
};

export default Dashboard;
