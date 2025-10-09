import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { BrandLogo } from '@/components/BrandLogo';
import { LogOut, FileText, Building2, Package, Shield } from 'lucide-react';
import { toast } from 'sonner';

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
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        navigate('/auth');
        return;
      }

      // Verificar se é admin
      const { data: roles } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', session.user.id);

      const hasAdminRole = roles?.some(r => r.role === 'admin');
      setIsAdmin(hasAdminRole || false);

      // Carregar dados da empresa
      const { data: companyData } = await supabase
        .from('companies')
        .select('*')
        .eq('user_id', session.user.id)
        .single();

      setCompany(companyData);

      // Carregar serviços contratados
      if (companyData) {
        const { data: contractedServices } = await supabase
          .from('company_services')
          .select(`
            id,
            contracted_at,
            service:services (
              id,
              name,
              description
            )
          `)
          .eq('company_id', companyData.id);

        setServices(contractedServices || []);
      }
    } catch (error: any) {
      console.error('Erro ao carregar dados:', error);
      toast.error('Erro ao carregar dados');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await supabase.auth.signOut();
      window.location.replace('/auth');
    } catch (error) {
      console.error('Erro ao fazer logout:', error);
      toast.error('Erro ao sair');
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
      <header className="border-b bg-card/50 backdrop-blur supports-[backdrop-filter]:bg-card/50">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <BrandLogo variant="light" />
            <h1 className="text-2xl font-bold">Dashboard</h1>
          </div>
          <Button variant="outline" onClick={handleLogout}>
            <LogOut className="w-4 h-4 mr-2" />
            Sair
          </Button>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {/* Formulário de Cadastro */}
          <Card className="hover:shadow-elevated transition-shadow cursor-pointer" onClick={() => navigate('/register')}>
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center">
                  <FileText className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <CardTitle>Formulário de Cadastro</CardTitle>
                  <CardDescription>Preencher novo cadastro</CardDescription>
                </div>
              </div>
            </CardHeader>
          </Card>

          {/* Informações da Empresa */}
          <Card className="hover:shadow-elevated transition-shadow">
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center">
                  <Building2 className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <CardTitle>Minha Empresa</CardTitle>
                  <CardDescription>Informações cadastrais</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {company ? (
                <div className="space-y-2 text-sm">
                  <p><strong>Nome:</strong> {company.name}</p>
                  <p><strong>CNPJ:</strong> {company.cnpj || 'Não informado'}</p>
                  <p><strong>Email:</strong> {company.email || 'Não informado'}</p>
                  <p><strong>Telefone:</strong> {company.phone || 'Não informado'}</p>
                </div>
              ) : (
                <p className="text-muted-foreground text-sm">Nenhuma empresa cadastrada</p>
              )}
            </CardContent>
          </Card>

          {/* Serviços Contratados */}
          <Card className="hover:shadow-elevated transition-shadow">
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center">
                  <Package className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <CardTitle>Serviços Contratados</CardTitle>
                  <CardDescription>Planos e serviços ativos</CardDescription>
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
            <Card className="hover:shadow-elevated transition-shadow cursor-pointer" onClick={() => navigate('/admin')}>
              <CardHeader>
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-lg bg-destructive/10 flex items-center justify-center">
                    <Shield className="w-6 h-6 text-destructive" />
                  </div>
                  <div>
                    <CardTitle>Painel Administrativo</CardTitle>
                    <CardDescription>Gerenciar usuários e empresas</CardDescription>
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
