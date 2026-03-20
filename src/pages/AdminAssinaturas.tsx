import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Header } from '@/components/Header';
import { Card, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { ArrowLeft, ChevronRight, Construction, LayoutDashboard, Users, Building, Ticket, AlertTriangle, Settings } from 'lucide-react';
import { cn } from '@/lib/utils';

const tabs = [
  { key: '', label: 'Dashboard', icon: LayoutDashboard },
  { key: 'assinantes', label: 'Assinantes', icon: Users },
  { key: 'empresas', label: 'Empresas', icon: Building },
  { key: 'cupons', label: 'Cupons', icon: Ticket },
  { key: 'inadimplencia', label: 'Inadimplência', icon: AlertTriangle },
  { key: 'config', label: 'Configurações', icon: Settings },
];

const AdminAssinaturas = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [isAdmin, setIsAdmin] = useState(false);

  const basePath = '/admin/assinaturas';
  const currentSuffix = location.pathname.replace(basePath, '').replace(/^\//, '');
  const activeTab = tabs.find(t => t.key === currentSuffix) ? currentSuffix : '';

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) { navigate('/auth'); return; }

    const { data: roles } = await supabase
      .from('user_roles')
      .select('role')
      .eq('user_id', session.user.id);

    const hasAdminRole = roles?.some(r => r.role === 'admin');
    setIsAdmin(hasAdminRole || false);

    if (!hasAdminRole) {
      toast.error('Acesso negado. Apenas administradores podem acessar esta página.');
      navigate('/');
    }
  };

  if (!isAdmin) return null;

  const activeTabData = tabs.find(t => t.key === activeTab);

  const renderContent = () => {
    const info = activeTabData;
    return (
      <Card>
        <CardHeader className="flex flex-col items-center justify-center py-12">
          <Construction className="w-12 h-12 text-muted-foreground mb-4" />
          <CardTitle>{info?.label}</CardTitle>
          <CardDescription>Em construção</CardDescription>
        </CardHeader>
      </Card>
    );
  };

  return (
    <div className="min-h-screen bg-[hsl(var(--background))] text-foreground">
      <Header />
      <main className="container mx-auto px-4 py-8">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-1.5 text-sm text-muted-foreground mb-6">
          <button onClick={() => navigate('/admin')} className="hover:text-foreground transition-colors">Painel Administrativo</button>
          <ChevronRight className="w-3.5 h-3.5" />
          <span className="text-primary font-medium">Assinaturas</span>
        </nav>

        <div className="flex items-center gap-3 mb-6">
          <Button variant="ghost" size="sm" onClick={() => navigate('/admin')} className="gap-1.5">
            <ArrowLeft className="h-4 w-4" />
            Voltar
          </Button>
          <h1 className="text-xl font-semibold text-foreground">Assinaturas</h1>
        </div>

        {/* Horizontal tab bar */}
        <div className="flex items-center gap-1 border-b border-border mb-6 overflow-x-auto">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = tab.key === activeTab;
            return (
              <button
                key={tab.key}
                onClick={() => navigate(tab.key ? `${basePath}/${tab.key}` : basePath)}
                className={cn(
                  'flex items-center gap-2 px-4 py-2.5 text-sm font-medium whitespace-nowrap border-b-2 transition-colors -mb-px',
                  isActive
                    ? 'border-primary text-primary'
                    : 'border-transparent text-muted-foreground hover:text-foreground hover:border-border'
                )}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {renderContent()}
      </main>
    </div>
  );
};

export default AdminAssinaturas;
