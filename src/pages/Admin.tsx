import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { toast } from 'sonner';
import { Header } from '@/components/Header';
import { Users, Building2, Plus, Edit, Video, ShoppingCart, CreditCard, Building, Ticket, AlertTriangle, Settings, Construction } from 'lucide-react';
import { CreateUserForm } from '@/components/admin/CreateUserForm';
import { CreateCompanyDialog } from '@/components/admin/CreateCompanyDialog';
import { EditUserDialog } from '@/components/admin/EditUserDialog';
import { EditCompanyDialog } from '@/components/admin/EditCompanyDialog';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { ServicesManager } from '@/components/admin/ServicesManager';
import { TutorialVideosManager } from '@/components/admin/TutorialVideosManager';
import { PartnersManager } from '@/components/admin/PartnersManager';

const Admin = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [users, setUsers] = useState<any[]>([]);
  const [companies, setCompanies] = useState<any[]>([]);
  const [showCreateCompany, setShowCreateCompany] = useState(false);
  const [editingUser, setEditingUser] = useState<any>(null);
  const [editingCompany, setEditingCompany] = useState<any>(null);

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

      if (error) {
        console.error('Error loading users:', error);
        throw new Error(error.message || 'Falha ao carregar usuários');
      }

      if (data?.error) {
        console.error('API Error:', data.error);
        throw new Error(data.error);
      }

      setUsers(data?.users || []);
    } catch (error: any) {
      console.error('Error in loadUsers:', error);
      toast.error(error.message || 'Erro ao carregar usuários');
    } finally {
      setLoading(false);
    }
  };


  if (!isAdmin) return null;

  return (
    <div className="min-h-screen bg-[#f6f7f9] text-slate-800 dark:bg-slate-950 dark:text-slate-100">
      <Header />

      <main className="container mx-auto px-4 py-8">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-foreground">Painel Administrativo</h1>
          <p className="text-muted-foreground">Gerencie usuários, empresas e serviços</p>
        </div>
        <Tabs defaultValue="users" className="w-full">
          <TabsList className="flex w-full max-w-4xl flex-wrap h-auto gap-1">
            <TabsTrigger value="users">
              <Users className="w-4 h-4 mr-2" />
              Usuários
            </TabsTrigger>
            <TabsTrigger value="companies">
              <Building2 className="w-4 h-4 mr-2" />
              Empresas
            </TabsTrigger>
            <TabsTrigger value="services">
              <Users className="w-4 h-4 mr-2" />
              Serviços
            </TabsTrigger>
            <TabsTrigger value="videos">
              <Video className="w-4 h-4 mr-2" />
              Vídeos
            </TabsTrigger>
            <TabsTrigger value="vendas">
              <ShoppingCart className="w-4 h-4 mr-2" />
              Vendas
            </TabsTrigger>
            <TabsTrigger value="assinantes">
              <CreditCard className="w-4 h-4 mr-2" />
              Assinantes
            </TabsTrigger>
            <TabsTrigger value="empresas-b2b">
              <Building className="w-4 h-4 mr-2" />
              Empresas B2B
            </TabsTrigger>
            <TabsTrigger value="cupons">
              <Ticket className="w-4 h-4 mr-2" />
              Cupons
            </TabsTrigger>
            <TabsTrigger value="inadimplencia">
              <AlertTriangle className="w-4 h-4 mr-2" />
              Inadimplência
            </TabsTrigger>
            <TabsTrigger value="config-assinaturas">
              <Settings className="w-4 h-4 mr-2" />
              Config
            </TabsTrigger>
          </TabsList>

          <TabsContent value="users" className="space-y-6">
            <CreateUserForm 
              companies={companies}
              onUserCreated={loadUsers}
              onCompanyCreated={loadData}
            />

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
                        <TableCell>
                          {user.roles.join(', ') || 'Nenhuma'}
                        </TableCell>
                        <TableCell>
                          {new Date(user.created_at).toLocaleDateString('pt-BR')}
                        </TableCell>
                        <TableCell>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setEditingUser(user)}
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="companies">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>Empresas Cadastradas</CardTitle>
                    <CardDescription>
                      Visualize todas as empresas cadastradas no sistema
                    </CardDescription>
                  </div>
                  <Dialog open={showCreateCompany} onOpenChange={setShowCreateCompany}>
                    <DialogTrigger asChild>
                      <Button>
                        <Plus className="w-4 h-4 mr-2" />
                        Nova Empresa
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                      <DialogHeader>
                        <DialogTitle>Criar Nova Empresa</DialogTitle>
                      </DialogHeader>
                      <CreateCompanyDialog 
                        onCompanyCreated={() => {
                          setShowCreateCompany(false);
                          loadData();
                        }}
                      />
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
                        <TableCell>
                          {new Date(company.created_at).toLocaleDateString('pt-BR')}
                        </TableCell>
                        <TableCell>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setEditingCompany(company)}
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="services">
            <ServicesManager />
          </TabsContent>

          <TabsContent value="videos">
            <TutorialVideosManager />
          </TabsContent>

          <TabsContent value="vendas">
            <Card>
              <CardHeader className="flex flex-col items-center justify-center py-12">
                <Construction className="w-12 h-12 text-muted-foreground mb-4" />
                <CardTitle>Vendas</CardTitle>
                <CardDescription>Em construção — módulo de gestão de vendas de assinaturas.</CardDescription>
              </CardHeader>
            </Card>
          </TabsContent>

          <TabsContent value="assinantes">
            <Card>
              <CardHeader className="flex flex-col items-center justify-center py-12">
                <Construction className="w-12 h-12 text-muted-foreground mb-4" />
                <CardTitle>Assinantes</CardTitle>
                <CardDescription>Em construção — módulo de gestão de assinantes B2C.</CardDescription>
              </CardHeader>
            </Card>
          </TabsContent>

          <TabsContent value="empresas-b2b">
            <Card>
              <CardHeader className="flex flex-col items-center justify-center py-12">
                <Construction className="w-12 h-12 text-muted-foreground mb-4" />
                <CardTitle>Empresas B2B</CardTitle>
                <CardDescription>Em construção — módulo de gestão de empresas self-service.</CardDescription>
              </CardHeader>
            </Card>
          </TabsContent>

          <TabsContent value="cupons">
            <Card>
              <CardHeader className="flex flex-col items-center justify-center py-12">
                <Construction className="w-12 h-12 text-muted-foreground mb-4" />
                <CardTitle>Cupons</CardTitle>
                <CardDescription>Em construção — módulo de gestão de cupons de desconto.</CardDescription>
              </CardHeader>
            </Card>
          </TabsContent>

          <TabsContent value="inadimplencia">
            <Card>
              <CardHeader className="flex flex-col items-center justify-center py-12">
                <Construction className="w-12 h-12 text-muted-foreground mb-4" />
                <CardTitle>Inadimplência</CardTitle>
                <CardDescription>Em construção — módulo de gestão de inadimplência.</CardDescription>
              </CardHeader>
            </Card>
          </TabsContent>

          <TabsContent value="config-assinaturas">
            <Card>
              <CardHeader className="flex flex-col items-center justify-center py-12">
                <Construction className="w-12 h-12 text-muted-foreground mb-4" />
                <CardTitle>Configurações de Assinatura</CardTitle>
                <CardDescription>Em construção — módulo de configurações do sistema de assinaturas.</CardDescription>
              </CardHeader>
            </Card>
          </TabsContent>
        </Tabs>

        {editingUser && (
          <EditUserDialog
            user={editingUser}
            companies={companies}
            open={!!editingUser}
            onOpenChange={(open) => !open && setEditingUser(null)}
            onUserUpdated={() => {
              setEditingUser(null);
              loadUsers();
            }}
          />
        )}

        {editingCompany && (
          <EditCompanyDialog
            company={editingCompany}
            open={!!editingCompany}
            onOpenChange={(open) => !open && setEditingCompany(null)}
            onCompanyUpdated={() => {
              setEditingCompany(null);
              loadData();
            }}
          />
        )}
      </main>
    </div>
  );
};

export default Admin;
