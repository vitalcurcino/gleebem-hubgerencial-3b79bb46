import { Home, Users, MessageSquare, Settings, BarChart3, FileText, Activity, Target } from "lucide-react";
import { NavLink } from "react-router-dom";
import { BrandLogo } from "./BrandLogo";

const menuItems = [
  { title: "Dashboard", icon: Home, path: "/dashboard" },
  { title: "Clientes", icon: Users, path: "/companies" },
  { title: "CISC", icon: Target, path: "/cisc" },
  { title: "Contatos", icon: MessageSquare, path: "/contatos" },
  { title: "Gestão", icon: Settings, path: "/admin" },
  { title: "Relatório", icon: FileText, path: "/relatorio" },
  { title: "Análise RFV", icon: Activity, path: "/analise-rfv" },
  { title: "Configurações", icon: Settings, path: "/configuracoes" },
];

export function DashboardSidebar() {
  return (
    <aside className="w-64 bg-white border-r border-zinc-200 h-screen sticky top-0 flex flex-col">
      <div className="p-6 border-b border-zinc-200">
        <BrandLogo />
      </div>
      
      <nav className="flex-1 px-4 py-6 space-y-1">
        {menuItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) =>
              `flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-colors ${
                isActive
                  ? "bg-primary/10 text-primary"
                  : "text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900"
              }`
            }
          >
            <item.icon className="h-5 w-5" />
            <span>{item.title}</span>
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}
