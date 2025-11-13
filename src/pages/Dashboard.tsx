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

      <main className="container mx-auto px-4 py-12">
        <div className="mb-8 text-center">
          <h1 className="text-4xl font-bold text-foreground mb-2">Bem-vindo ao hub gerencial da Gleebem</h1>
          <p className="text-muted-foreground text-lg">Selecione uma opção para continuar</p>
        </div>

        {/* Vídeos Tutoriais */}
        <div className="mb-12 max-w-6xl mx-auto">
          <TutorialVideos companyId={company?.id} />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-8 max-w-5xl mx-auto">
          {/* Formulário de Cadastro */}
          <Card
            className="group hover:shadow-elevated transition-all duration-300 cursor-pointer border-2 hover:border-primary/50 hover:scale-105"
            onClick={() => navigate("/register")}
          >
            <CardHeader className="pb-4">
              <div className="flex flex-col items-center text-center gap-4">
                <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center group-hover:scale-110 transition-transform">
                  <FileText className="w-10 h-10 text-primary" />
                </div>
                <div>
                  <CardTitle className="text-xl mb-2">Formulário de Cadastro</CardTitle>
                  <CardDescription className="text-base">Preencher novo cadastro de usuário</CardDescription>
                </div>
              </div>
            </CardHeader>
          </Card>

          {/* Informações da Empresa */}
          <Card className="group hover:shadow-elevated transition-all duration-300 border-2 hover:border-primary/50">
            <CardHeader className="pb-4">
              <div className="flex flex-col items-center text-center gap-4">
                <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center group-hover:scale-110 transition-transform">
                  <Building2 className="w-10 h-10 text-primary" />
                </div>
                <div>
                  <CardTitle className="text-xl mb-2">Minha Empresa</CardTitle>
                  <CardDescription className="text-base">Informações cadastrais da empresa</CardDescription>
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
          <Card className="group hover:shadow-elevated transition-all duration-300 border-2 hover:border-primary/50">
            <CardHeader className="pb-4">
              <div className="flex flex-col items-center text-center gap-4">
                <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center group-hover:scale-110 transition-transform">
                  <Package className="w-10 h-10 text-primary" />
                </div>
                <div>
                  <CardTitle className="text-xl mb-2">Serviços Contratados</CardTitle>
                  <CardDescription className="text-base">Planos e serviços ativos</CardDescription>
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
              className="group hover:shadow-elevated transition-all duration-300 cursor-pointer border-2 hover:border-destructive/50 hover:scale-105"
              onClick={() => navigate("/admin")}
            >
              <CardHeader className="pb-4">
                <div className="flex flex-col items-center text-center gap-4">
                  <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-destructive/20 to-destructive/5 flex items-center justify-center group-hover:scale-110 transition-transform">
                    <Shield className="w-10 h-10 text-destructive" />
                  </div>
                  <div>
                    <CardTitle className="text-xl mb-2">Painel Administrativo</CardTitle>
                    <CardDescription className="text-base">Gerenciar usuários, empresas e serviços</CardDescription>
                  </div>
                </div>
              </CardHeader>
            </Card>
          )}

          {/* CISC - Apenas para Admin */}
          {isAdmin && (
            <Card
              className="group hover:shadow-elevated transition-all duration-300 cursor-pointer border-2 hover:border-primary/50 hover:scale-105"
              onClick={() => navigate("/cisc")}
            >
              <CardHeader className="pb-4">
                <div className="flex flex-col items-center text-center gap-4">
                  <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center group-hover:scale-110 transition-transform">
                    <Target className="w-10 h-10 text-primary" />
                  </div>
                  <div>
                    <CardTitle className="text-xl mb-2">CISC</CardTitle>
                    <CardDescription className="text-base">Centro de Inteligência de Sucesso do Cliente</CardDescription>
                  </div>
                </div>
              </CardHeader>
            </Card>
          )}

          {/* Análise RFMS - Apenas para Admin */}
          {isAdmin && (
            <Card
              className="group hover:shadow-elevated transition-all duration-300 cursor-pointer border-2 hover:border-primary/50 hover:scale-105"
              onClick={() => navigate("/admin/rfms")}
            >
              <CardHeader className="pb-4">
                <div className="flex flex-col items-center text-center gap-4">
                  <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center group-hover:scale-110 transition-transform">
                    <BarChart3 className="w-10 h-10 text-primary" />
                  </div>
                  <div>
                    <CardTitle className="text-xl mb-2">Análise RFMS</CardTitle>
                    <CardDescription className="text-base">Visualize métricas e segmentações de clientes</CardDescription>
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
