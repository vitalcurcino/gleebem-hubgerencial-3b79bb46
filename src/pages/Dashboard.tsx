import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Header } from "@/components/Header";
import { TutorialVideos } from "@/components/TutorialVideos";
import { DashboardSidebar } from "@/components/DashboardSidebar";
import { MobileBottomNav } from "@/components/MobileBottomNav";
import { FileText, Building2, Package, Shield, BarChart3, Target, DollarSign } from "lucide-react";
import { toast } from "sonner";

interface ContractedService {
  name: string;
  active: boolean;
}

const Dashboard = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [company, setCompany] = useState<any>(null);
  const [contractedServices, setContractedServices] = useState<ContractedService[]>([]);
  const [userName, setUserName] = useState<string>("");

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

      // Verificar se é admin ou colaborador
      const { data: roles } = await supabase.from("user_roles").select("role").eq("user_id", session.user.id);

      const hasAdminOrColabRole = roles?.some((r) => r.role === "admin" || r.role === "colaborador");
      setIsAdmin(hasAdminOrColabRole || false);

      // Carregar nome do usuário do profile
      const { data: profile } = await supabase
        .from("profiles")
        .select("name")
        .eq("id", session.user.id)
        .single();

      if (profile?.name) {
        const firstName = profile.name.split(' ')[0];
        setUserName(firstName);
      }

      // Carregar dados da empresa
      const { data: companyData } = await supabase
        .from("companies")
        .select("*")
        .eq("user_id", session.user.id)
        .single();

      setCompany(companyData);

      // Mapear serviços contratados baseados nas colunas booleanas
      if (companyData) {
        const services: ContractedService[] = [
          { name: "Telemedicina Básica", active: companyData.services_telemedicina_basica || false },
          { name: "Telemedicina Intermediária", active: companyData.services_telemedicina_intermediaria || false },
          { name: "Telemedicina Premium", active: companyData.services_telemedicina_premium || false },
          { name: "Rede Saúde Familiar", active: companyData.services_rede_saude_familiar || false },
          { name: "Seguro AP", active: companyData.services_seguro_ap || false },
          { name: "Seguro Plano Funeral", active: companyData.services_seguro_plano_funeral || false },
          { name: "Plano Odontológico", active: companyData.services_plano_odontologico || false },
          { name: "Checkup Médico Anual", active: companyData.services_checkup_medico_anual || false },
        ];

        setContractedServices(services);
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
    <div className="min-h-screen bg-background flex w-full">
      <DashboardSidebar />
      
      <div className="flex-1 flex flex-col min-w-0">
        <Header />

        <main className="container mx-auto px-4 py-6 sm:py-8 max-w-7xl pb-24 md:pb-8">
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
              {(() => {
                const hour = new Date().getHours();
                const greeting = hour < 12 ? 'Bom dia' : hour < 18 ? 'Boa tarde' : 'Boa noite';
                return `${greeting}, ${userName || 'Usuário'}! 👋`;
              })()}
            </h1>
            <p className="text-muted-foreground text-base sm:text-lg max-w-2xl">
              Gerencie seus cadastros e acompanhe as informações da sua empresa.
            </p>
          </CardContent>
        </Card>

        {/* Quick Access Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-8">
          {/* Formulário de Cadastro - Destaque */}
          <Card
            className="group relative overflow-hidden border-border/50 bg-card/50 backdrop-blur-sm hover:border-primary/50 hover:shadow-glow transition-all duration-300 cursor-pointer col-span-1 sm:col-span-2 md:col-span-1"
            onClick={() => navigate("/register")}
          >
            <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
            <CardContent className="relative p-8">
              <div className="flex items-start gap-6">
                <div className="p-5 rounded-2xl bg-primary/10 group-hover:bg-primary/20 transition-colors shrink-0">
                  <FileText className="w-10 h-10 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-2xl font-bold text-foreground mb-2 group-hover:text-primary transition-colors">
                    Formulário de Cadastro
                  </h3>
                  <p className="text-base text-muted-foreground">
                    Preencha e gerencie cadastros de novos usuários
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Serviços - Info */}
          <Card className="border-border/50 bg-card/50 backdrop-blur-sm hover:border-primary/30 transition-all">
            <CardContent className="p-8">
              <div className="flex items-start gap-6">
                <div className="p-5 rounded-2xl bg-success/10 shrink-0">
                  <Package className="w-10 h-10 text-success" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="text-2xl font-bold text-foreground">
                      {contractedServices.filter(s => s.active).length}
                    </h3>
                    <span className="text-sm text-success font-medium px-3 py-1 rounded-full bg-success/10 border border-success/20">
                      Ativos
                    </span>
                  </div>
                  <p className="text-base text-muted-foreground">
                    Serviços contratados
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Tutorial Videos */}
        <div className="mb-8">
          <TutorialVideos companyId={company?.id} />
        </div>

        {/* Company Info & Services Section */}
        <div className="mb-6">
          <h2 className="text-2xl font-bold text-foreground mb-2">Informações da conta</h2>
          <p className="text-muted-foreground mb-6">Dados cadastrais e serviços</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">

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
              {contractedServices.filter(s => s.active).length > 0 ? (
                <div className="space-y-2">
                  {contractedServices.filter(s => s.active).map((service, idx) => (
                    <div key={service.name} className="flex items-center gap-3 p-3 rounded-lg bg-secondary/50 border border-border/30">
                      <div className="w-2 h-2 rounded-full bg-success shrink-0"></div>
                      <p className="text-sm font-medium text-foreground">{service.name}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-muted-foreground text-sm">Nenhum serviço contratado</p>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Admin Section - Only for Admins */}
        {isAdmin && (
          <>
            <div className="mb-6 mt-12">
              <h2 className="text-2xl font-bold text-foreground mb-2">Painéis Administrativos</h2>
              <p className="text-muted-foreground mb-6">Ferramentas de gestão e análise</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              {/* Painel Administrativo */}
              <Card
                className="group relative overflow-hidden border-border/50 bg-card/50 backdrop-blur-sm hover:border-destructive/50 hover:shadow-glow transition-all duration-300 cursor-pointer"
                onClick={() => navigate("/admin")}
              >
                <div className="absolute inset-0 bg-gradient-to-br from-destructive/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
                <CardContent className="relative p-6">
                  <div className="flex flex-col items-center text-center gap-4">
                    <div className="p-4 rounded-2xl bg-destructive/10 group-hover:bg-destructive/20 transition-colors">
                      <Shield className="w-8 h-8 text-destructive" />
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-foreground mb-2 group-hover:text-destructive transition-colors">
                        Painel Admin
                      </h3>
                      <p className="text-sm text-muted-foreground">
                        Gerenciar usuários e empresas
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* CISC */}
              <Card
                className="group relative overflow-hidden border-border/50 bg-card/50 backdrop-blur-sm hover:border-primary/50 hover:shadow-glow transition-all duration-300 cursor-pointer"
                onClick={() => navigate("/cisc")}
              >
                <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
                <CardContent className="relative p-6">
                  <div className="flex flex-col items-center text-center gap-4">
                    <div className="p-4 rounded-2xl bg-primary/10 group-hover:bg-primary/20 transition-colors">
                      <Target className="w-8 h-8 text-primary" />
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-foreground mb-2 group-hover:text-primary transition-colors">
                        CISC
                      </h3>
                      <p className="text-sm text-muted-foreground">
                        Inteligência de Sucesso do Cliente
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Análise RFMS */}
              <Card
                className="group relative overflow-hidden border-border/50 bg-card/50 backdrop-blur-sm hover:border-primary/50 hover:shadow-glow transition-all duration-300 cursor-pointer"
                onClick={() => navigate("/admin/rfms")}
              >
                <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
                <CardContent className="relative p-6">
                  <div className="flex flex-col items-center text-center gap-4">
                    <div className="p-4 rounded-2xl bg-primary/10 group-hover:bg-primary/20 transition-colors">
                      <BarChart3 className="w-8 h-8 text-primary" />
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-foreground mb-2 group-hover:text-primary transition-colors">
                        Análise RFMS
                      </h3>
                      <p className="text-sm text-muted-foreground">
                        Métricas e segmentações
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Receita */}
              <Card
                className="group relative overflow-hidden border-border/50 bg-card/50 backdrop-blur-sm hover:border-success/50 hover:shadow-glow transition-all duration-300 cursor-pointer"
                onClick={() => navigate("/receita")}
              >
                <div className="absolute inset-0 bg-gradient-to-br from-success/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
                <CardContent className="relative p-6">
                  <div className="flex flex-col items-center text-center gap-4">
                    <div className="p-4 rounded-2xl bg-success/10 group-hover:bg-success/20 transition-colors">
                      <DollarSign className="w-8 h-8 text-success" />
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-foreground mb-2 group-hover:text-success transition-colors">
                        Receita
                      </h3>
                      <p className="text-sm text-muted-foreground">
                        Gestão de faturamento
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </>
        )}
        </main>
      </div>
      
      <MobileBottomNav />
    </div>
  );
};

export default Dashboard;
