import { Home, Users, BriefcaseBusiness, Briefcase, DollarSign, Target } from "lucide-react";
import { NavLink } from "react-router-dom";
import { cn } from "../lib/utils";

const navItems = [
  { title: "Home", icon: Home, path: "/" },
  { title: "CRM", icon: BriefcaseBusiness, path: "/crm" },
  { title: "CISC", icon: Users, path: "/cisc" },
  { title: "CIC", icon: Briefcase, path: "/cic" },
  { title: "PDI", icon: Target, path: "/pdi" },
  { title: "Receita", icon: DollarSign, path: "/receita" },
];

export function MobileBottomNav() {
  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 md:hidden bg-card border-t border-border safe-area-bottom">
      <div className="flex items-center justify-around h-16 px-2">
        {navItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) =>
              cn(
                "flex flex-col items-center justify-center gap-1 px-3 py-2 rounded-lg transition-colors min-w-[60px]",
                isActive
                  ? "text-primary bg-primary/10"
                  : "text-muted-foreground hover:text-foreground"
              )
            }
          >
            <item.icon className="h-5 w-5" />
            <span className="text-[10px] font-medium">{item.title}</span>
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
