import { Bell, CalendarClock, ChevronDown, MessageSquareText, PanelLeft, Settings2, User, Users, BarChart3 } from "lucide-react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { Avatar, AvatarFallback } from "../components/ui/avatar";
import { Button } from "../components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "../components/ui/dropdown-menu";

const navGroups = [
  {
    title: "Principal",
    items: [
      { to: "/crm/pipeline", label: "Pipeline", icon: PanelLeft },
      { to: "/crm/leads", label: "Leads", icon: Users, badge: "3" },
      { to: "/crm/chat", label: "Chat / Follow-ups", icon: MessageSquareText, badge: "5" },
      { to: "/crm/calendar", label: "Calendário", icon: CalendarClock, badge: "hoje 4" },
    ],
  },
  {
    title: "Análise",
    items: [{ to: "/crm/reports", label: "Relatórios", icon: BarChart3 }],
  },
  {
    title: "Sistema",
    items: [{ to: "/crm/settings", label: "Configurações", icon: Settings2 }],
  },
];

const CRMSubsystem = () => {
  const navigate = useNavigate();

  return (
    <div className="h-screen overflow-hidden bg-[#f6f7f9]">
      <header className="flex h-[52px] items-center justify-between border-b border-slate-200 bg-white px-4">
        <div className="flex items-center gap-4">
          <Button variant="ghost" className="h-8 px-2 text-slate-600 hover:text-slate-900" onClick={() => navigate("/")}>
            ← Hub
          </Button>
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#1E6DEB] text-white">
              <User className="h-4 w-4" />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900">Gleebem CRM</p>
              <p className="text-[11px] text-slate-500">Módulo comercial</p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button type="button" className="relative rounded-full border border-slate-200 p-2 text-slate-600 transition hover:bg-slate-50 hover:text-slate-900">
            <Bell className="h-4 w-4" />
            <span className="absolute -right-1 -top-1 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-semibold text-white">
              4
            </span>
          </button>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button type="button" className="flex items-center gap-2 rounded-full border border-slate-200 bg-white px-2 py-1 text-slate-700 transition hover:bg-slate-50">
                <Avatar className="h-7 w-7">
                  <AvatarFallback className="bg-slate-100 text-[11px] font-semibold text-slate-700">VS</AvatarFallback>
                </Avatar>
                <ChevronDown className="h-4 w-4" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-40 border-slate-200 bg-white">
              <DropdownMenuItem>Perfil</DropdownMenuItem>
              <DropdownMenuItem>Sair</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>

      <div className="flex h-[calc(100vh-52px)]">
        <aside className="flex h-full w-[200px] flex-none flex-col border-r border-slate-200 bg-white px-3 py-4">
          <div className="space-y-6">
            {navGroups.map((group) => (
              <div key={group.title}>
                <p className="mb-2 px-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">
                  {group.title}
                </p>
                <div className="space-y-1">
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    return (
                      <NavLink
                        key={item.to}
                        to={item.to}
                        className={({ isActive }) =>
                          `flex items-center justify-between rounded-r-xl border-l-2 px-3 py-2 text-sm transition ${
                            isActive
                              ? "border-l-[#1E6DEB] bg-[#eef4ff] text-[#1E6DEB]"
                              : "border-l-transparent text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                          }`
                        }
                      >
                        <span className="flex items-center gap-2">
                          <Icon className="h-4 w-4" />
                          {item.label}
                        </span>
                        {item.badge && (
                          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                            {item.badge}
                          </span>
                        )}
                      </NavLink>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </aside>

        <main className="min-w-0 flex-1 overflow-y-auto p-5">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default CRMSubsystem;
