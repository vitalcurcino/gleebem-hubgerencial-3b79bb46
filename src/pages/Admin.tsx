import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { toast } from 'sonner';
import { Header } from '@/components/Header';
import { Users, Building2, Plus, Edit, Video, ShoppingCart, CreditCard, Building, Ticket, AlertTriangle, Construction, ArrowLeft, ChevronRight, ShieldPlus, PlaySquare } from 'lucide-react';
import { CreateUserForm } from '@/components/admin/CreateUserForm';
import { CreateCompanyDialog } from '@/components/admin/CreateCompanyDialog';
import { EditUserDialog } from '@/components/admin/EditUserDialog';
import { EditCompanyDialog } from '@/components/admin/EditCompanyDialog';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { ServicesManager } from '@/components/admin/ServicesManager';
import { TutorialVideosManager } from '@/components/admin/TutorialVideosManager';
import { PartnersManager } from '@/components/admin/PartnersManager';

const sections = [
  { key: 'users', title: 'Usuários', description: 'Gerencie o cadastro e permissões dos usuários do sistema.', icon: Users, iconBg: 'bg-blue-100 dark:bg-blue-950', iconColor: 'text-blue-600 dark:text-blue-400' },
  { key: 'companies', title: 'Empresas', description: 'Administre as empresas parceiras e seus dados cadastrais.', icon: Building2, iconBg: 'bg-purple-100 dark:bg-purple-950', iconColor: 'text-purple-600 dark:text-purple-400' },
  { key: 'services', title: 'Serviços', description: 'Configure os serviços de telemedicina e benefícios disponíveis.', icon: ShieldPlus, iconBg: 'bg-orange-100 dark:bg-orange-950', iconColor: 'text-orange-600 dark:text-orange-400' },
  { key: 'videos', title: 'Vídeos', description: 'Acesse a biblioteca de vídeos tutoriais e treinamentos.', icon: PlaySquare, iconBg: 'bg-red-100 dark:bg-red-950', iconColor: 'text-red-600 dark:text-red-400' },
  { key: 'vendas', title: 'Vendas', description: 'Acompanhe o relatório de vendas e conversões de assinaturas.', icon: ShoppingCart, iconBg: 'bg-green-100 dark:bg-green-950', iconColor: 'text-emerald-600 dark:text-emerald-400' },
  { key: 'assinantes', title: 'Assinantes', description: 'Gestão completa da base de assinantes B2C.', icon: CreditCard, iconBg: 'bg-sky-100 dark:bg-sky-950', iconColor: 'text-sky-600 dark:text-sky-400' },
  { key: 'empresas-b2b', title: 'Empresas B2B', description: 'Relatórios específicos para faturamento e gestão B2B.', icon: Building, iconBg: 'bg-indigo-100 dark:bg-indigo-950', iconColor: 'text-indigo-600 dark:text-indigo-400' },
  { key: 'cupons', title: 'Cupons', description: 'Crie e gerencie campanhas de desconto e cupons promocionais.', icon: Ticket, iconBg: 'bg-yellow-100 dark:bg-yellow-950', iconColor: 'text-yellow-600 dark:text-yellow-400' },
  { key: 'inadimplencia', title: 'Inadimplência', description: 'Monitore pagamentos em atraso e gerencie cobranças.', icon: AlertTriangle, iconBg: 'bg-rose-100 dark:bg-rose-950', iconColor: 'text-rose-600 dark:text-rose-400' },
];

const Admin = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [users, setUsers] = useState<any[]>([]);
  const [companies, setCompanies] = useState<any[]>([]);
  const [showCreateCompany, setShowCreateCompany] = useState(false);
  const [editingUser, setEditingUser] = useState<any>(null);
  const [editingCompany, setEditingCompany] = useState<any>(null);
  const [activeSection, setActiveSection] = useState<string | null>(null);

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      navigate('/auth');
      return;
    }

    const { data: roles } = await supabase
      .from('user_roles')
      .select('role')
      .eq('user_id', session.user.id);

    const hasAdminRole = roles?.some(r => r.role === 'admin');
    setIsAdmin(hasAdminRole || false);

    if (!hasAdminRole) {
      toast.error('Acesso negado. Apenas administradores podem acessar esta página.');
      navigate('/');
    } else {
      loadData();
    }
  };

  const loadData = async () => {
    try {
      const { data: companiesData } = await supabase
        .from('companies')
        .select('*')
        .order('created_at', { ascending: false });

      setCompanies(companiesData || []);
    } catch (error: any) {
      console.error('Error loading data:', error);
    }
  };

  const loadUsers = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('admin-manage-users', {
        body: { action: 'list-users' },
      });

      if (error) throw new Error(error.message || 'Falha ao carregar usuários');
      if (data?.error) throw new Error(data.error);

      setUsers(data?.users || []);
    } catch (error: any) {
      console.error('Error in loadUsers:', error);
      toast.error(error.message || 'Erro ao carregar usuários');
    } finally {
      setLoading(false);
    }
  };

  if (!isAdmin) return null;

  const activeSectionData = sections.find(s => s.key === activeSection);

  const renderSectionContent = () => {
    switch (activeSection) {
      case 'users':
        return (
          <div className="space-y-6">
            <CreateUserForm companies={companies} onUserCreated={loadUsers} onCompanyCreated={loadData} />
            <Card>
              <CardHeader>
                <CardTitle>Lista de Usuários</CardTitle>
                <Button onClick={loadUsers} disabled={loading} variant="outline" size="sm">
                  {loading ? 'Carregando...' : 'Carregar Usuários'}
                </Button>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Nome</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>Permissões</TableHead>
                      <TableHead>Criado em</TableHead>
                      <TableHead>Ações</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {users.map((user) => (
                      <TableRow key={user.id}>
                        <TableCell>{user.name || '-'}</TableCell>
                        <TableCell>{user.email}</TableCell>
                        <TableCell>{user.roles.join(', ') || 'Nenhuma'}</TableCell>
                        <TableCell>{new Date(user.created_at).toLocaleDateString('pt-BR')}</TableCell>
                        <TableCell>
                          <Button variant="ghost" size="sm" onClick={() => setEditingUser(user)}>
                            <Edit className="w-4 h-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </div>
        );

      case 'companies':
        return (
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Empresas Cadastradas</CardTitle>
                  <CardDescription>Visualize todas as empresas cadastradas no sistema</CardDescription>
                </div>
                <Dialog open={showCreateCompany} onOpenChange={setShowCreateCompany}>
                  <DialogTrigger asChild>
                    <Button><Plus className="w-4 h-4 mr-2" />Nova Empresa</Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                    <DialogHeader><DialogTitle>Criar Nova Empresa</DialogTitle></DialogHeader>
                    <CreateCompanyDialog onCompanyCreated={() => { setShowCreateCompany(false); loadData(); }} />
                  </DialogContent>
                </Dialog>
              </div>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Nome</TableHead>
                    <TableHead>CNPJ</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Telefone</TableHead>
                    <TableHead>Criado em</TableHead>
                    <TableHead>Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {companies.map((company) => (
                    <TableRow key={company.id}>
                      <TableCell>{company.name}</TableCell>
                      <TableCell>{company.cnpj || '-'}</TableCell>
                      <TableCell>{company.email || '-'}</TableCell>
                      <TableCell>{company.phone || '-'}</TableCell>
                      <TableCell>{new Date(company.created_at).toLocaleDateString('pt-BR')}</TableCell>
                      <TableCell>
                        <Button variant="ghost" size="sm" onClick={() => setEditingCompany(company)}>
                          <Edit className="w-4 h-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        );

      case 'services':
        return <ServicesManager />;

      case 'videos':
        return <TutorialVideosManager />;

      default: {
        const info = sections.find(s => s.key === activeSection);
        return (
          <Card>
            <CardHeader className="flex flex-col items-center justify-center py-12">
              <Construction className="w-12 h-12 text-muted-foreground mb-4" />
              <CardTitle>{info?.title}</CardTitle>
              <CardDescription>Em construção — {info?.description}</CardDescription>
            </CardHeader>
          </Card>
        );
      }
    }
  };

  return (
    <div className="min-h-screen bg-[hsl(var(--background))] text-foreground">
      <Header />

      <main className="container mx-auto px-4 py-8">
        {activeSection === null ? (
          <>
            {/* Breadcrumb */}
            <nav className="flex items-center gap-1.5 text-sm text-muted-foreground mb-6">
              <span>Gleebem</span>
              <ChevronRight className="w-3.5 h-3.5" />
              <span>Hub Gerencial</span>
              <ChevronRight className="w-3.5 h-3.5" />
              <span className="text-primary font-medium">Painel Administrativo</span>
            </nav>

            <h1 className="text-[1.75rem] font-medium text-foreground mb-8">Painel Administrativo</h1>

            {/* Card Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {sections.map((section) => {
                const Icon = section.icon;
                return (
                  <button
                    key={section.key}
                    onClick={() => setActiveSection(section.key)}
                    className="group flex flex-col gap-5 rounded-xl border border-border/40 bg-card p-6 text-left shadow-[0_4px_24px_rgba(0,0,0,0.04)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_8px_32px_rgba(0,0,0,0.08)] active:scale-[0.98]"
                  >
                    <div className={`flex h-11 w-11 items-center justify-center rounded-full ${section.iconBg}`}>
                      <Icon className={`h-5 w-5 ${section.iconColor}`} />
                    </div>
                    <div className="flex flex-1 flex-col gap-1.5">
                      <span className="text-[15px] font-semibold text-foreground">{section.title}</span>
                      <span className="text-[13px] leading-relaxed text-muted-foreground">{section.description}</span>
                    </div>
                    <div className="flex justify-end">
                      <span className="text-[13px] font-medium text-primary opacity-0 transition-opacity duration-200 group-hover:opacity-100">
                        Acessar →
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </>
        ) : (
          <>
            {/* Section header with back */}
            <div className="mb-6 flex items-center gap-3">
              <Button variant="ghost" size="sm" onClick={() => setActiveSection(null)} className="gap-1.5">
                <ArrowLeft className="h-4 w-4" />
                Voltar
              </Button>
              {activeSectionData && (
                <h1 className="text-xl font-semibold text-foreground">{activeSectionData.title}</h1>
              )}
            </div>

            {renderSectionContent()}
          </>
        )}

        {editingUser && (
          <EditUserDialog
            user={editingUser}
            companies={companies}
            open={!!editingUser}
            onOpenChange={(open) => !open && setEditingUser(null)}
            onUserUpdated={() => { setEditingUser(null); loadUsers(); }}
          />
        )}

        {editingCompany && (
          <EditCompanyDialog
            company={editingCompany}
            open={!!editingCompany}
            onOpenChange={(open) => !open && setEditingCompany(null)}
            onCompanyUpdated={() => { setEditingCompany(null); loadData(); }}
          />
        )}
      </main>
    </div>
  );
};

export default Admin;
