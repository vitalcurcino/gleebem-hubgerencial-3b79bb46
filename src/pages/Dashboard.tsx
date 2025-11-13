import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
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
    <div className="min-h-screen bg-background">
      <Header />

      <main className="container mx-auto px-4 py-6 sm:py-8 max-w-7xl">
        {/* Hero Welcome Card */}
        <Card className="mb-8 overflow-hidden border-primary/20 shadow-glow" 
          style={{ background: 'var(--gradient-hero)' }}>
          <CardContent className="p-6 sm:p-8">
            <div className="flex items-start gap-3 mb-4">
              <div className="px-3 py-1 rounded-full bg-primary/20 border border-primary/30">
                <span className="text-xs font-medium text-primary uppercase tracking-wider">Bem-vindo de volta</span>
              </div>
            </div>
            <h1 className="text-3xl sm:text-4xl font-bold text-foreground mb-3">
              Boa tarde, {company?.name?.split(' ')[0] || 'Usuário'}! 👋
            </h1>
            <p className="text-muted-foreground text-base sm:text-lg mb-6 max-w-2xl">
              Continue sua jornada de crescimento. Explore novas soluções e desenvolva seu negócio.
            </p>
            <Button 
              onClick={() => navigate("/register")}
              className="bg-primary hover:bg-primary-hover text-primary-foreground font-semibold shadow-lg hover:shadow-glow transition-all"
            >
              Explorar Soluções →
            </Button>
          </CardContent>
        </Card>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6 mb-8">
          {/* Services Active */}
          <Card className="border-border/50 bg-card/50 backdrop-blur-sm hover:border-primary/30 transition-all">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="p-3 rounded-xl bg-primary/10">
                  <Package className="w-6 h-6 text-primary" />
                </div>
                <span className="text-sm text-primary font-medium">100%</span>
              </div>
              <div className="space-y-2">
                <h3 className="text-3xl font-bold text-foreground">{services.length}</h3>
                <p className="text-sm text-muted-foreground">Serviços ativos na plataforma</p>
              </div>
              <div className="mt-4 w-full h-1.5 bg-secondary rounded-full overflow-hidden">
                <div className="h-full bg-primary rounded-full" style={{ width: '100%' }}></div>
              </div>
            </CardContent>
          </Card>

          {/* Company Info */}
          <Card className="border-border/50 bg-card/50 backdrop-blur-sm hover:border-primary/30 transition-all">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="p-3 rounded-xl bg-primary/10">
                  <Building2 className="w-6 h-6 text-primary" />
                </div>
                <span className="text-sm text-success font-medium">Ativo</span>
              </div>
              <div className="space-y-2">
                <h3 className="text-3xl font-bold text-foreground">1</h3>
                <p className="text-sm text-muted-foreground">Empresa cadastrada e ativa</p>
              </div>
              <div className="mt-4 w-full h-1.5 bg-secondary rounded-full overflow-hidden">
                <div className="h-full bg-success rounded-full" style={{ width: '100%' }}></div>
              </div>
            </CardContent>
          </Card>

          {/* Actions Available */}
          <Card className="border-border/50 bg-card/50 backdrop-blur-sm hover:border-primary/30 transition-all">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="p-3 rounded-xl bg-primary/10">
                  <FileText className="w-6 h-6 text-primary" />
                </div>
                <span className="text-sm text-primary font-medium">Disponível</span>
              </div>
              <div className="space-y-2">
                <h3 className="text-3xl font-bold text-foreground">{isAdmin ? 4 : 2}</h3>
                <p className="text-sm text-muted-foreground">Ações disponíveis no sistema</p>
              </div>
              <div className="mt-4 w-full h-1.5 bg-secondary rounded-full overflow-hidden">
                <div className="h-full bg-primary rounded-full transition-all" style={{ width: '75%' }}></div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Tutorial Videos */}
        <div className="mb-8">
          <TutorialVideos companyId={company?.id} />
        </div>

        {/* Main Actions Section */}
        <div className="mb-6">
          <h2 className="text-2xl font-bold text-foreground mb-2">Ações principais</h2>
          <p className="text-muted-foreground mb-6">Acesse as funcionalidades da plataforma</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          {/* Formulário de Cadastro */}
          <Card
            className="group relative overflow-hidden border-border/50 bg-card/50 backdrop-blur-sm hover:border-primary/50 hover:shadow-glow transition-all duration-300 cursor-pointer"
            onClick={() => navigate("/register")}
          >
            <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
            <CardContent className="relative p-6">
              <div className="flex items-start gap-4 mb-4">
                <div className="p-4 rounded-2xl bg-primary/10 group-hover:bg-primary/20 transition-colors">
                  <FileText className="w-8 h-8 text-primary" />
                </div>
                <div className="flex-1">
                  <h3 className="text-xl font-bold text-foreground mb-2 group-hover:text-primary transition-colors">
                    Formulário de Cadastro
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    Preencher novo cadastro de usuário
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Minha Empresa */}
          <Card className="border-border/50 bg-card/50 backdrop-blur-sm hover:border-primary/50 transition-all">
            <CardContent className="p-6">
              <div className="flex items-start gap-4 mb-4">
                <div className="p-4 rounded-2xl bg-primary/10">
                  <Building2 className="w-8 h-8 text-primary" />
                </div>
                <div className="flex-1">
                  <h3 className="text-xl font-bold text-foreground mb-2">
                    Minha Empresa
                  </h3>
                  <p className="text-sm text-muted-foreground mb-4">
                    Informações cadastrais da empresa
                  </p>
                </div>
              </div>
              {company ? (
                <div className="space-y-3">
                  <div className="flex items-center justify-between py-2 border-b border-border/30">
                    <span className="text-sm text-muted-foreground">Nome</span>
                    <span className="text-sm font-medium text-foreground">{company.name}</span>
                  </div>
                  <div className="flex items-center justify-between py-2 border-b border-border/30">
                    <span className="text-sm text-muted-foreground">CNPJ</span>
                    <span className="text-sm font-medium text-foreground">{company.cnpj || "Não informado"}</span>
                  </div>
                  <div className="flex items-center justify-between py-2 border-b border-border/30">
                    <span className="text-sm text-muted-foreground">Email</span>
                    <span className="text-sm font-medium text-foreground truncate ml-2">{company.email || "Não informado"}</span>
                  </div>
                  <div className="flex items-center justify-between py-2">
                    <span className="text-sm text-muted-foreground">Telefone</span>
                    <span className="text-sm font-medium text-foreground">{company.phone || "Não informado"}</span>
                  </div>
                </div>
              ) : (
                <p className="text-muted-foreground text-sm">Nenhuma empresa cadastrada</p>
              )}
            </CardContent>
          </Card>

          {/* Serviços Contratados */}
          <Card className="border-border/50 bg-card/50 backdrop-blur-sm hover:border-primary/50 transition-all">
            <CardContent className="p-6">
              <div className="flex items-start gap-4 mb-4">
                <div className="p-4 rounded-2xl bg-success/10">
                  <Package className="w-8 h-8 text-success" />
                </div>
                <div className="flex-1">
                  <h3 className="text-xl font-bold text-foreground mb-2">
                    Serviços Contratados
                  </h3>
                  <p className="text-sm text-muted-foreground mb-4">
                    Planos e serviços ativos
                  </p>
                </div>
              </div>
              {services.length > 0 ? (
                <div className="space-y-3">
                  {services.map((item: any, idx: number) => (
                    <div key={item.id} className="flex items-start gap-3 p-3 rounded-lg bg-secondary/50 border border-border/30">
                      <div className="px-2 py-1 rounded bg-success/20 border border-success/30">
                        <span className="text-xs font-medium text-success">#{idx + 1}</span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-foreground">{item.service.name}</p>
                        <p className="text-xs text-muted-foreground line-clamp-1">{item.service.description}</p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-muted-foreground text-sm">Nenhum serviço contratado</p>
              )}
            </CardContent>
          </Card>

          {/* Painel Administrativo - Apenas para Admin */}
          {isAdmin && (
            <Card
              className="group relative overflow-hidden border-border/50 bg-card/50 backdrop-blur-sm hover:border-destructive/50 hover:shadow-glow transition-all duration-300 cursor-pointer"
              onClick={() => navigate("/admin")}
            >
              <div className="absolute inset-0 bg-gradient-to-br from-destructive/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
              <CardContent className="relative p-6">
                <div className="flex items-start gap-4">
                  <div className="p-4 rounded-2xl bg-destructive/10 group-hover:bg-destructive/20 transition-colors">
                    <Shield className="w-8 h-8 text-destructive" />
                  </div>
                  <div className="flex-1">
                    <h3 className="text-xl font-bold text-foreground mb-2 group-hover:text-destructive transition-colors">
                      Painel Administrativo
                    </h3>
                    <p className="text-sm text-muted-foreground">
                      Gerenciar usuários, empresas e serviços
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* CISC - Apenas para Admin */}
          {isAdmin && (
            <Card
              className="group relative overflow-hidden border-border/50 bg-card/50 backdrop-blur-sm hover:border-primary/50 hover:shadow-glow transition-all duration-300 cursor-pointer"
              onClick={() => navigate("/cisc")}
            >
              <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
              <CardContent className="relative p-6">
                <div className="flex items-start gap-4">
                  <div className="p-4 rounded-2xl bg-primary/10 group-hover:bg-primary/20 transition-colors">
                    <Target className="w-8 h-8 text-primary" />
                  </div>
                  <div className="flex-1">
                    <h3 className="text-xl font-bold text-foreground mb-2 group-hover:text-primary transition-colors">
                      CISC
                    </h3>
                    <p className="text-sm text-muted-foreground">
                      Centro de Inteligência de Sucesso do Cliente
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Análise RFMS - Apenas para Admin */}
          {isAdmin && (
            <Card
              className="group relative overflow-hidden border-border/50 bg-card/50 backdrop-blur-sm hover:border-primary/50 hover:shadow-glow transition-all duration-300 cursor-pointer"
              onClick={() => navigate("/admin/rfms")}
            >
              <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
              <CardContent className="relative p-6">
                <div className="flex items-start gap-4">
                  <div className="p-4 rounded-2xl bg-primary/10 group-hover:bg-primary/20 transition-colors">
                    <BarChart3 className="w-8 h-8 text-primary" />
                  </div>
                  <div className="flex-1">
                    <h3 className="text-xl font-bold text-foreground mb-2 group-hover:text-primary transition-colors">
                      Análise RFMS
                    </h3>
                    <p className="text-sm text-muted-foreground">
                      Visualize métricas e segmentações de clientes
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </main>
    </div>
  );
};

export default Dashboard;
