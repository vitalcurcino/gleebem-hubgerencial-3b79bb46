import { useState, useEffect } from "react";
import { Home, Users, List, BarChart3, Filter, Settings, Briefcase, DollarSign, ChevronLeft, ChevronRight, Menu, X, Target } from "lucide-react";
import { NavLink, useLocation } from "react-router-dom";
import { BrandLogo } from "./BrandLogo";
import { Button } from "./ui/button";
import { cn } from "@/lib/utils";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "./ui/tooltip";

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
  { title: "PDI", icon: Target, path: "/pdi" },
  { title: "Gestão", icon: Settings, path: "/admin" },
];

export function DashboardSidebar() {
  const [isCollapsed, setIsCollapsed] = useState(true);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const location = useLocation();

  // Close mobile menu on route change
  useEffect(() => {
    setIsMobileOpen(false);
  }, [location.pathname]);

  // Check if CISC section should be expanded
  const isCISCActive = location.pathname.startsWith("/cisc");

  return (
    <TooltipProvider delayDuration={0}>
      {/* Mobile Menu Toggle Button */}
      <Button
        variant="ghost"
        size="icon"
        className="fixed top-3 left-3 z-50 md:hidden"
        onClick={() => setIsMobileOpen(!isMobileOpen)}
      >
        {isMobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
      </Button>

      {/* Mobile Overlay */}
      {isMobileOpen && (
        <div 
          className="fixed inset-0 bg-background/80 backdrop-blur-sm z-40 md:hidden"
          onClick={() => setIsMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside 
        className={cn(
          "bg-card border-r border-border h-screen flex flex-col transition-all duration-300 shrink-0",
          // Desktop: collapsed or expanded, relative positioning
          isCollapsed ? "w-16" : "w-64",
          // Mobile: fixed and slide in/out
          "fixed md:sticky md:top-0 z-40",
          isMobileOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
        )}
      >
        {/* Header with Logo */}
        <div className={cn(
          "border-b border-border flex items-center",
          isCollapsed ? "p-3 justify-center" : "p-4"
        )}>
          {isCollapsed ? (
            <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
              <span className="text-primary font-bold text-lg">G</span>
            </div>
          ) : (
            <BrandLogo />
          )}
        </div>

        {/* Toggle Button - Desktop only */}
        <Button
          variant="ghost"
          size="icon"
          className="hidden md:flex absolute -right-3 top-20 h-6 w-6 rounded-full border border-border bg-card shadow-sm hover:bg-muted"
          onClick={() => setIsCollapsed(!isCollapsed)}
        >
          {isCollapsed ? (
            <ChevronRight className="h-3 w-3" />
          ) : (
            <ChevronLeft className="h-3 w-3" />
          )}
        </Button>
        
        <nav className={cn(
          "flex-1 py-4 space-y-1 overflow-y-auto",
          isCollapsed ? "px-2" : "px-3"
        )}>
          {menuItems.map((item) => (
            <div key={item.path}>
              {isCollapsed ? (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <NavLink
                      to={item.path}
                      end={!item.subItems}
                      className={({ isActive }) =>
                        cn(
                          "flex items-center justify-center p-3 rounded-xl transition-colors",
                          isActive
                            ? "bg-primary/10 text-primary"
                            : "text-muted-foreground hover:bg-muted hover:text-foreground"
                        )
                      }
                    >
                      <item.icon className="h-5 w-5" />
                    </NavLink>
                  </TooltipTrigger>
                  <TooltipContent side="right" className="font-medium">
                    {item.title}
                  </TooltipContent>
                </Tooltip>
              ) : (
                <>
                  <NavLink
                    to={item.path}
                    end={!item.subItems}
                    className={({ isActive }) =>
                      cn(
                        "flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors",
                        isActive
                          ? "bg-primary/10 text-primary"
                          : "text-muted-foreground hover:bg-muted hover:text-foreground"
                      )
                    }
                  >
                    <item.icon className="h-5 w-5 shrink-0" />
                    <span className="truncate">{item.title}</span>
                  </NavLink>
                  
                  {item.subItems && isCISCActive && (
                    <div className="ml-3 mt-1 space-y-0.5">
                      {item.subItems.map((subItem) => (
                        <NavLink
                          key={subItem.path}
                          to={subItem.path}
                          className={({ isActive }) =>
                            cn(
                              "flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors",
                              isActive
                                ? "bg-primary/10 text-primary font-medium"
                                : "text-muted-foreground hover:bg-muted hover:text-foreground"
                            )
                          }
                        >
                          <subItem.icon className="h-4 w-4 shrink-0" />
                          <span className="truncate">{subItem.title}</span>
                        </NavLink>
                      ))}
                    </div>
                  )}
                </>
              )}
              
              {/* Collapsed state: show sub-items as separate icons */}
              {isCollapsed && item.subItems && isCISCActive && (
                <div className="mt-1 space-y-1">
                  {item.subItems.map((subItem) => (
                    <Tooltip key={subItem.path}>
                      <TooltipTrigger asChild>
                        <NavLink
                          to={subItem.path}
                          className={({ isActive }) =>
                            cn(
                              "flex items-center justify-center p-2 rounded-lg transition-colors",
                              isActive
                                ? "bg-primary/10 text-primary"
                                : "text-muted-foreground hover:bg-muted hover:text-foreground"
                            )
                          }
                        >
                          <subItem.icon className="h-4 w-4" />
                        </NavLink>
                      </TooltipTrigger>
                      <TooltipContent side="right" className="font-medium">
                        {subItem.title}
                      </TooltipContent>
                    </Tooltip>
                  ))}
                </div>
              )}
            </div>
          ))}
        </nav>

        {/* Expand button at bottom for collapsed state */}
        {isCollapsed && (
          <div className="hidden md:block p-2 border-t border-border">
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="w-full h-10"
                  onClick={() => setIsCollapsed(false)}
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="right">Expandir menu</TooltipContent>
            </Tooltip>
          </div>
        )}
      </aside>
    </TooltipProvider>
  );
}
