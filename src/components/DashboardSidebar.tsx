import { Home, Users, List, BarChart3, Filter, Settings, Briefcase, DollarSign } from "lucide-react";
import { NavLink } from "react-router-dom";
import { BrandLogo } from "./BrandLogo";

const menuItems = [
  { title: "Dashboard", icon: Home, path: "/dashboard" },
  { 
    title: "CISC", 
    icon: Users, 
    path: "/cisc",
    subItems: [
      { title: "Empresas", icon: List, path: "/cisc/empresas" },
      { title: "Dashboard", icon: BarChart3, path: "/cisc/dashboard" },
      { title: "RFMS", icon: Filter, path: "/cisc/rfms" },
    ]
  },
  { title: "CIC", icon: Briefcase, path: "/cic" },
  { title: "Receita", icon: DollarSign, path: "/receita", adminOnly: true },
  { title: "Gestão", icon: Settings, path: "/admin" },
];

export function DashboardSidebar() {
  return (
    <aside className="w-64 bg-card border-r border-border h-screen sticky top-0 flex flex-col">
      <div className="p-6 border-b border-border">
        <BrandLogo />
      </div>
      
      <nav className="flex-1 px-4 py-6 space-y-1">
        {menuItems.map((item) => (
          <div key={item.path}>
            <NavLink
              to={item.path}
              end={!item.subItems}
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-primary/10 text-primary"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                }`
              }
            >
              <item.icon className="h-5 w-5" />
              <span>{item.title}</span>
            </NavLink>
            
            {item.subItems && (
              <div className="ml-4 mt-1 space-y-1">
                {item.subItems.map((subItem) => (
                  <NavLink
                    key={subItem.path}
                    to={subItem.path}
                    className={({ isActive }) =>
                      `flex items-center gap-3 px-4 py-2 rounded-lg text-sm transition-colors ${
                        isActive
                          ? "bg-primary/10 text-primary font-medium"
                          : "text-muted-foreground hover:bg-muted hover:text-foreground"
                      }`
                    }
                  >
                    <subItem.icon className="h-4 w-4" />
                    <span>{subItem.title}</span>
                  </NavLink>
                ))}
              </div>
            )}
          </div>
        ))}
      </nav>
    </aside>
  );
}
