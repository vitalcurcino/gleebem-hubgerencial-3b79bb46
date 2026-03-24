import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { supabase } from '../integrations/supabase/client';
import { Header } from "../components/Header";
import { Card, CardHeader, CardTitle, CardDescription } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { toast } from 'sonner';
import {
  ArrowLeft, ChevronRight, Construction,
  Crown, BarChart3, UserPlus, Building2, Ticket, TrendingDown, Settings,
} from 'lucide-react';
import VendasDashboard from "../components/admin/assinaturas/VendasDashboard";
import AssinantesDashboard from "../components/admin/assinaturas/AssinantesDashboard";
import EmpresasB2BDashboard from "../components/admin/assinaturas/EmpresasB2BDashboard";
import CuponsDashboard from "../components/admin/assinaturas/CuponsDashboard";
import ConfigDashboard from "../components/admin/assinaturas/ConfigDashboard";
import InadimplenciaDashboard from "../components/admin/assinaturas/InadimplenciaDashboard";
import PlanosDashboard from "../components/admin/assinaturas/PlanosDashboard";

const sections = [
  { key: 'planos', title: 'Planos', description: 'Crie e gerencie planos de assinatura e preÃƒÂ§os.', icon: Crown, iconBg: 'bg-purple-100 dark:bg-purple-950', iconColor: 'text-purple-600 dark:text-purple-400' },
  { key: 'vendas', title: 'Vendas e AdesÃƒÂµes', description: 'Acompanhe MRR, adesÃƒÂµes e mÃƒÂ©tricas de receita.', icon: BarChart3, iconBg: 'bg-sky-100 dark:bg-sky-950', iconColor: 'text-sky-600 dark:text-sky-400' },
  { key: 'assinantes', title: 'Assinantes', description: 'GestÃƒÂ£o completa de assinantes PF e dependentes.', icon: UserPlus, iconBg: 'bg-sky-100 dark:bg-sky-950', iconColor: 'text-sky-600 dark:text-sky-400' },
  { key: 'empresas', title: 'Empresas B2B', description: 'Empresas do self-service e seus colaboradores.', icon: Building2, iconBg: 'bg-sky-100 dark:bg-sky-950', iconColor: 'text-sky-600 dark:text-sky-400' },
  { key: 'cupons', title: 'Cupons', description: 'Crie e gerencie campanhas de desconto.', icon: Ticket, iconBg: 'bg-amber-100 dark:bg-amber-950', iconColor: 'text-amber-600 dark:text-amber-400' },
  { key: 'inadimplencia', title: 'InadimplÃƒÂªncia', description: 'Monitore pagamentos em atraso e fluxo de cobranÃƒÂ§a.', icon: TrendingDown, iconBg: 'bg-red-100 dark:bg-red-950', iconColor: 'text-red-600 dark:text-red-400' },
  { key: 'config', title: 'ConfiguraÃƒÂ§ÃƒÂµes', description: 'Regras de inadimplÃƒÂªncia, notificaÃƒÂ§ÃƒÂµes e integraÃƒÂ§ÃƒÂµes.', icon: Settings, iconBg: 'bg-gray-100 dark:bg-gray-900', iconColor: 'text-gray-600 dark:text-gray-400' },
];

const basePath = '/admin/assinaturas';

const AdminAssinaturas = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [isAdmin, setIsAdmin] = useState(false);

  const currentSuffix = location.pathname.replace(basePath, '').replace(/^\//, '');
  const activeSection = sections.find(s => s.key === currentSuffix) || null;
  const isHub = !activeSection;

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
      toast.error('Acesso negado. Apenas administradores podem acessar esta pÃƒÂ¡gina.');
      navigate('/');
    }
  };

  if (!isAdmin) return null;

  return (
    <div className="min-h-screen bg-[hsl(var(--background))] text-foreground">
      <Header />
      <main className="container mx-auto px-4 py-8">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-1.5 text-sm text-muted-foreground mb-6">
          <button onClick={() => navigate('/admin')} className="hover:text-foreground transition-colors">Painel Administrativo</button>
          <ChevronRight className="w-3.5 h-3.5" />
          {isHub ? (
            <span className="text-primary font-medium">Assinaturas</span>
          ) : (
            <>
              <button onClick={() => navigate(basePath)} className="hover:text-foreground transition-colors">Assinaturas</button>
              <ChevronRight className="w-3.5 h-3.5" />
              <span className="text-primary font-medium">{activeSection.title}</span>
            </>
          )}
        </nav>

        {/* Back + Title */}
        <div className="flex items-center gap-3 mb-8">
          <Button variant="ghost" size="sm" onClick={() => navigate(isHub ? '/admin' : basePath)} className="gap-1.5">
            <ArrowLeft className="h-4 w-4" />
            {isHub ? 'Voltar ao painel' : 'Voltar'}
          </Button>
          <h1 className="text-[1.75rem] font-medium text-foreground">
            {isHub ? 'GestÃƒÂ£o de Assinaturas' : activeSection.title}
          </h1>
        </div>

        {isHub ? (
          /* Card grid Ã¢â‚¬â€ same visual as /admin */
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {sections.map((section) => {
              const Icon = section.icon;
              return (
                <button
                  key={section.key}
                  onClick={() => navigate(`${basePath}/${section.key}`)}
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
                      Acessar Ã¢â€ â€™
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        ) : activeSection.key === 'planos' ? (
          <PlanosDashboard />
        ) : activeSection.key === 'vendas' ? (
          <VendasDashboard />
        ) : activeSection.key === 'assinantes' ? (
          <AssinantesDashboard />
        ) : activeSection.key === 'empresas' ? (
          <EmpresasB2BDashboard />
        ) : activeSection.key === 'cupons' ? (
          <CuponsDashboard />
        ) : activeSection.key === 'inadimplencia' ? (
          <InadimplenciaDashboard />
        ) : activeSection.key === 'config' ? (
          <ConfigDashboard />
        ) : (
          /* Sub-page placeholder */
          <Card>
            <CardHeader className="flex flex-col items-center justify-center py-12">
              <Construction className="w-12 h-12 text-muted-foreground mb-4" />
              <CardTitle>{activeSection.title}</CardTitle>
              <CardDescription>Em construÃƒÂ§ÃƒÂ£o</CardDescription>
            </CardHeader>
          </Card>
        )}
      </main>
    </div>
  );
};

export default AdminAssinaturas;
