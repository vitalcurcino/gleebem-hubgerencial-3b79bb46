import { useEffect } from "react";
import { DashboardSidebar } from "@/components/DashboardSidebar";
import { Header } from "@/components/Header";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate, useLocation, Outlet } from "react-router-dom";
import { ShieldCheck, BarChart3, ListChecks, ClipboardList, FileSearch, LineChart, AlertOctagon, Target, ClipboardCheck, Settings } from "lucide-react";
import { cn } from "@/lib/utils";

const subNavItems = [
  { label: "Visão Geral", path: "/qualidade", icon: BarChart3 },
  { label: "Indicadores", path: "/qualidade/indicadores", icon: ListChecks },
  { label: "Gráficos", path: "/qualidade/graficos", icon: LineChart },
  { label: "Detalhes", path: "/qualidade/detalhes", icon: FileSearch },
  { label: "Lançamentos", path: "/qualidade/lancamentos", icon: ClipboardList },
  { label: "NCs", path: "/qualidade/nao-conformidades", icon: AlertOctagon },
  { label: "Planos de Ação", path: "/qualidade/planos-de-acao", icon: Target },
  { label: "Auditorias", path: "/qualidade/auditorias", icon: ClipboardCheck },
  { label: "Configurações", path: "/qualidade/configuracoes", icon: Settings },
];

export default function QualidadeLayout() {
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session) navigate("/auth");
    });
  }, [navigate]);

  return (
    <div className="flex min-h-screen bg-[#f6f7f9] dark:bg-slate-950">
      <DashboardSidebar />
      <div className="flex-1 flex flex-col">
        <Header />
        <main className="flex-1 overflow-y-auto p-3 md:p-6 space-y-4 md:space-y-5 pb-20 md:pb-6">
          {/* Page header */}
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 md:h-10 md:w-10 rounded-lg bg-emerald-50 dark:bg-emerald-500/20 flex items-center justify-center shrink-0">
              <ShieldCheck className="h-4 w-4 md:h-5 md:w-5 text-emerald-600 dark:text-emerald-400" />
            </div>
            <div>
              <h1 className="text-xl md:text-2xl font-bold text-foreground">Qualidade</h1>
              <p className="text-muted-foreground text-xs md:text-sm hidden sm:block">Gestão de indicadores e resultados da qualidade</p>
            </div>
          </div>

          {/* Sub-navigation — scrollable on mobile */}
          <nav className="overflow-x-auto -mx-3 px-3 md:mx-0 md:px-0 scrollbar-none">
            <div className="flex gap-1 rounded-lg bg-muted p-1 w-max md:w-fit">
              {subNavItems.map(item => {
                const isActive = location.pathname === item.path;
                return (
                  <button
                    key={item.path}
                    onClick={() => navigate(item.path)}
                    className={cn(
                      "flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs md:text-sm font-medium transition-all whitespace-nowrap",
                      isActive
                        ? "bg-background text-foreground shadow-sm"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    <item.icon className="h-3.5 w-3.5 md:h-4 md:w-4" />
                    <span className="hidden sm:inline">{item.label}</span>
                    <span className="sm:hidden">{item.label.length > 6 ? item.label.substring(0, 6) + "." : item.label}</span>
                  </button>
                );
              })}
            </div>
          </nav>

          {/* Sub-route content */}
          <Outlet />
        </main>
      </div>
    </div>
  );
}
