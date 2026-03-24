import { type ComponentType, useEffect, useState } from "react";
import { BarChart3, Briefcase, BriefcaseBusiness, CreditCard, DollarSign, Home, Megaphone, Menu, MoreHorizontal, Settings, ShieldCheck, Target, Users, X } from "lucide-react";
import { NavLink, useLocation } from "react-router-dom";
import { supabase } from "../integrations/supabase/client";
import { cn } from "../lib/utils";
import logoGleebemIconWhite from "../assets/logo-gleebem-icon-white.png";

type SidebarItem = {
  title: string;
  icon: ComponentType<{ className?: string }>;
  path: string;
  adminOnly?: boolean;
};

const mainItems: SidebarItem[] = [
  { title: "Inicio", icon: Home, path: "/" },
  { title: "CRM", icon: BriefcaseBusiness, path: "/crm" },
  { title: "CISC", icon: Users, path: "/cisc" },
  { title: "Vendas (CIC)", icon: Briefcase, path: "/cic" },
  { title: "Marketing", icon: Megaphone, path: "/marketing" },
  { title: "Financeiro", icon: DollarSign, path: "/receita", adminOnly: true },
  { title: "PDI", icon: Target, path: "/pdi" },
  { title: "Qualidade", icon: ShieldCheck, path: "/qualidade" },
  { title: "Relatorios", icon: BarChart3, path: "/relatorio-saude" },
  { title: "Assinaturas", icon: CreditCard, path: "/assinatura/b2c" }
];

const systemItems: SidebarItem[] = [{ title: "Gestao", icon: Settings, path: "/admin" }];

const isPathActive = (pathname: string, itemPath: string) => {
  if (itemPath === "/") return pathname === "/";
  return pathname === itemPath || pathname.startsWith(`${itemPath}/`);
};

const SidebarRailItem = ({ item, pathname }: { item: SidebarItem; pathname: string }) => {
  const isActive = isPathActive(pathname, item.path);

  return (
    <NavLink
      to={item.path}
      className={cn(
        "group relative flex h-10 w-10 items-center justify-center rounded-md transition-colors",
        isActive ? "bg-white/12 text-white" : "text-slate-300/80 hover:bg-white/10 hover:text-white"
      )}
      title={item.title}
    >
      <item.icon className="h-4 w-4" />
    </NavLink>
  );
};

export function DashboardSidebar() {
  const location = useLocation();
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    setIsMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const loadRole = async () => {
      const {
        data: { session }
      } = await supabase.auth.getSession();

      if (!session) {
        setIsAdmin(false);
        return;
      }

      const { data } = await supabase.from("user_roles").select("role").eq("user_id", session.user.id);
      setIsAdmin(Boolean(data?.some((entry) => entry.role === "admin")));
    };

    void loadRole();
  }, []);

  const visibleMainItems = mainItems.filter((item) => !item.adminOnly || isAdmin);
  const visibleSystemItems = systemItems.filter((item) => !item.adminOnly || isAdmin);

  return (
    <>
      <div className="hidden w-16 shrink-0 md:block" />

      <button
        type="button"
        className="fixed left-4 top-3 z-50 rounded-md border border-slate-300 bg-white p-2 text-slate-600 shadow-sm md:hidden"
        onClick={() => setIsMobileOpen((value) => !value)}
        aria-label="Abrir menu lateral"
      >
        {isMobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
      </button>

      {isMobileOpen && (
        <button
          type="button"
          className="fixed inset-0 z-40 bg-black/50 md:hidden"
          onClick={() => setIsMobileOpen(false)}
          aria-label="Fechar menu lateral"
        />
      )}

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 flex flex-col border-r border-slate-700/80 bg-[#252846] text-slate-200 transition-transform duration-300",
          "w-16 md:w-16",
          isMobileOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
        )}
      >
        <div className="flex h-14 items-center justify-center border-b border-slate-700/70 px-2">
          <img
            src={logoGleebemIconWhite}
            alt="Icone Gleebem"
            className="h-8 w-8 object-contain"
            loading="eager"
          />
        </div>

        <nav className="flex flex-1 flex-col items-center gap-2 py-4">
          <div className="flex w-full flex-col items-center gap-2">
            {visibleMainItems.map((item) => (
              <SidebarRailItem key={item.path} item={item} pathname={location.pathname} />
            ))}
          </div>

          <div className="mt-2 h-px w-8 bg-slate-600/60" />

          <div className="flex w-full flex-col items-center gap-2">
            {visibleSystemItems.map((item) => (
              <SidebarRailItem key={item.path} item={item} pathname={location.pathname} />
            ))}
          </div>

          <div className="mt-auto mb-3">
            <button
              type="button"
              className="flex h-10 w-10 items-center justify-center rounded-md text-slate-300/80 transition hover:bg-white/10 hover:text-white"
              aria-label="Mais opcoes"
            >
              <MoreHorizontal className="h-4 w-4" />
            </button>
          </div>
        </nav>
      </aside>

      {isMobileOpen && (
        <aside className="fixed left-16 top-0 z-40 h-full w-64 border-r border-slate-200 bg-white p-4 md:hidden">
          <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-slate-400">Navegacao</h2>
          <div className="space-y-2">
            {[...visibleMainItems, ...visibleSystemItems].map((item) => {
              const isActive = isPathActive(location.pathname, item.path);
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  className={cn(
                    "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                    isActive ? "bg-slate-900 text-white" : "text-slate-700 hover:bg-slate-100"
                  )}
                >
                  <item.icon className="h-4 w-4" />
                  {item.title}
                </NavLink>
              );
            })}
          </div>
        </aside>
      )}
    </>
  );
}
