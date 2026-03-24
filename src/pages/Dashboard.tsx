import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { addDays, format, isThisWeek, isToday, isTomorrow, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Briefcase, BriefcaseBusiness, CalendarDays, ChevronRight, DollarSign, Megaphone, Plus, ShieldCheck, Target, TrendingUp, Users, Video } from "lucide-react";
import { supabase } from "../integrations/supabase/client";
import { DashboardSidebar } from "../components/DashboardSidebar";
import { Header } from "../components/Header";
import { MobileBottomNav } from "../components/MobileBottomNav";
import { DashboardCalendar } from "../components/dashboard/DashboardCalendar";
import { DashboardEventForm } from "../components/dashboard/DashboardEventForm";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Skeleton } from "../components/ui/skeleton";

interface CompanyEvent {
  id: string;
  title: string;
  description: string | null;
  event_date: string;
  event_time: string | null;
  end_date: string | null;
  end_time: string | null;
  event_type: string;
  color: string | null;
}

const moduleCards = [
  {
    title: "CRM",
    description: "Leads, pipeline e agenda comercial",
    icon: BriefcaseBusiness,
    path: "/crm",
    iconBg: "bg-indigo-50 text-indigo-600 dark:bg-indigo-500/20 dark:text-indigo-300"
  },
  {
    title: "CISC",
    description: "Customer Success Center",
    icon: Users,
    path: "/cisc",
    iconBg: "bg-blue-50 text-blue-600 dark:bg-blue-500/20 dark:text-blue-300"
  },
  {
    title: "CIC",
    description: "Inteligencia Comercial",
    icon: Briefcase,
    path: "/cic",
    iconBg: "bg-violet-50 text-violet-600 dark:bg-violet-500/20 dark:text-violet-300"
  },
  {
    title: "Receita",
    description: "Gestao de Faturamento",
    icon: DollarSign,
    path: "/receita",
    iconBg: "bg-orange-50 text-orange-600 dark:bg-orange-500/20 dark:text-orange-300",
    adminOnly: true
  },
  {
    title: "Marketing",
    description: "Campanhas e NutriÃƒÂ§ÃƒÂ£o de Funil",
    icon: Megaphone,
    path: "/marketing",
    iconBg: "bg-pink-50 text-pink-600 dark:bg-pink-500/20 dark:text-pink-300"
  },
  {
    title: "PDI",
    description: "Gestao de Metas",
    icon: Target,
    path: "/pdi",
    iconBg: "bg-blue-50 text-blue-600 dark:bg-blue-500/20 dark:text-blue-300"
  },
  {
    title: "Qualidade",
    description: "Indicadores e GestÃƒÂ£o da Qualidade",
    icon: ShieldCheck,
    path: "/qualidade",
    iconBg: "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-300"
  }
];

const goalTarget = 150000;

const getEventDateLabel = (dateValue: string) => {
  const date = parseISO(dateValue);
  if (isToday(date)) return "Hoje";
  if (isTomorrow(date)) return "Amanha";
  if (isThisWeek(date)) return format(date, "EEEE", { locale: ptBR });
  return format(date, "dd/MM");
};

const getEventTypeLabel = (type: string) => {
  const labels: Record<string, string> = {
    general: "Geral",
    meeting: "Reuniao",
    deadline: "Prazo",
    celebration: "Celebracao",
    training: "Treinamento"
  };
  return labels[type] || type;
};

const getEventTypeColor = (type: string) => {
  const colors: Record<string, string> = {
    general: "bg-blue-500",
    meeting: "bg-violet-500",
    deadline: "bg-rose-500",
    celebration: "bg-blue-500",
    training: "bg-orange-500"
  };
  return colors[type] || "bg-blue-500";
};

const formatCurrency = (value: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(value);

const Dashboard = () => {
  const navigate = useNavigate();
  const [isAdmin, setIsAdmin] = useState(false);
  const [userName, setUserName] = useState("Usuario");
  const [isLoading, setIsLoading] = useState(true);
  const [showEventForm, setShowEventForm] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<CompanyEvent | null>(null);

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const {
          data: { session }
        } = await supabase.auth.getSession();

        if (!session) {
          navigate("/auth");
          return;
        }

        const { data: roles } = await supabase.from("user_roles").select("role").eq("user_id", session.user.id);
        setIsAdmin(Boolean(roles?.some((r) => r.role === "admin")));

        const { data: profile } = await supabase
          .from("profiles")
          .select("name, email")
          .eq("id", session.user.id)
          .single();

        setUserName(profile?.name || profile?.email?.split("@")[0] || "Usuario");
      } catch (error) {
        console.error("Erro ao carregar dashboard:", error);
      } finally {
        setIsLoading(false);
      }
    };

    void checkAuth();
  }, [navigate]);

  const { data: stats } = useQuery({
    queryKey: ["dashboard-stats"],
    enabled: !isLoading,
    refetchInterval: 60000,
    queryFn: async () => {
      const now = new Date();
      const monthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;

      const { data: revenueData } = await supabase
        .from("revenue_monthly_summary")
        .select("valor_total_geral")
        .eq("mes_referencia", monthKey)
        .single();

      return {
        monthlyRevenue: revenueData?.valor_total_geral || 0
      };
    }
  });

  const { data: events, isLoading: eventsLoading, refetch: refetchEvents } = useQuery({
    queryKey: ["company-events"],
    enabled: !isLoading,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("company_events")
        .select("*")
        .gte("event_date", format(new Date(), "yyyy-MM-dd"))
        .lte("event_date", format(addDays(new Date(), 30), "yyyy-MM-dd"))
        .order("event_date", { ascending: true })
        .limit(10);

      if (error) throw error;
      return data as CompanyEvent[];
    }
  });

  const handleAddEvent = (date?: Date) => {
    setSelectedEvent(null);
    setSelectedDate(date || null);
    setShowEventForm(true);
  };

  const progress = useMemo(() => {
    const value = stats?.monthlyRevenue || 0;
    return Math.min(100, Math.round((value / goalTarget) * 100));
  }, [stats?.monthlyRevenue]);

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950">
        <div className="h-12 w-12 animate-spin rounded-full border-b-2 border-blue-500 border-t-2" />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen w-full bg-[#f6f7f9] text-slate-800 dark:bg-slate-950 dark:text-slate-100">
      <DashboardSidebar />

      <div className="flex min-h-screen flex-1 flex-col">
        <Header />

        <main className="flex-1 overflow-y-auto p-4 pb-24 md:p-6 md:pb-8">
          <div className="mx-auto w-full max-w-7xl space-y-6">
            <section className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
              <div>
                <h2 className="text-4xl font-semibold tracking-tight text-slate-900 dark:text-white">Ola, {userName}</h2>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Panorama da sua operacao em tempo real.</p>
              </div>

              <div className="flex gap-2">
                <Button variant="outline" className="border-slate-300 bg-white text-slate-700 hover:bg-slate-50">
                  Filtros
                </Button>
                {isAdmin && (
                  <Button className="gap-2 bg-blue-600 text-white hover:bg-blue-700" onClick={() => handleAddEvent()}>
                    <Plus className="h-4 w-4" />
                    Novo Evento
                  </Button>
                )}
              </div>
            </section>

            <section className="grid grid-cols-1 gap-6 lg:grid-cols-3">
              <div className="space-y-4 lg:col-span-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Acesso rapido</h3>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {moduleCards
                    .filter((item) => !item.adminOnly || isAdmin)
                    .map((item) => (
                      <button
                        key={item.path}
                        onClick={() => navigate(item.path)}
                        className="group relative rounded-xl border border-slate-200 bg-white p-5 text-left shadow-sm transition-all hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-900"
                      >
                        <ChevronRight className="absolute right-4 top-5 h-4 w-4 text-slate-300 transition group-hover:text-blue-500" />
                        <div className={`mb-4 flex h-10 w-10 items-center justify-center rounded-md ${item.iconBg}`}>
                          <item.icon className="h-5 w-5" />
                        </div>
                        <h4 className="text-xl font-semibold text-slate-900 dark:text-white">{item.title}</h4>
                        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{item.description}</p>
                      </button>
                    ))}
                </div>
              </div>

              <div className="space-y-4">
                <Card className="border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
                  <CardHeader>
                    <CardTitle className="text-lg">Proximos Eventos</CardTitle>
                  </CardHeader>
                  <CardContent>
                    {eventsLoading ? (
                      <div className="space-y-3">
                        {[1, 2, 3].map((index) => (
                          <Skeleton key={index} className="h-16 w-full" />
                        ))}
                      </div>
                    ) : events?.length ? (
                      <div className="space-y-3">
                        {events.slice(0, 4).map((event) => (
                          <div key={event.id} className="flex items-center gap-3 rounded-lg border border-slate-200 p-3 dark:border-slate-700">
                            <div className={`h-10 w-1 rounded-full ${event.color || getEventTypeColor(event.event_type)}`} />
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-semibold">{event.title}</p>
                              <div className="mt-1 flex items-center gap-2">
                                <Badge variant="outline">{getEventDateLabel(event.event_date)}</Badge>
                                {event.event_time && <span className="text-xs text-slate-500">{event.event_time.slice(0, 5)}</span>}
                              </div>
                              <p className="mt-1 text-xs text-slate-500">{getEventTypeLabel(event.event_type)}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="py-6 text-center">
                        <CalendarDays className="mx-auto mb-3 h-8 w-8 text-slate-300" />
                        <p className="text-sm text-slate-500">Nenhum evento cadastrado nos proximos 30 dias.</p>
                      </div>
                    )}
                  </CardContent>
                </Card>

                <Card className="border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
                  <CardHeader>
                    <CardTitle className="text-lg">Central de Ajuda</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="mb-5 text-sm text-slate-500 dark:text-slate-400">Novos tutoriais disponiveis para treinamento operacional da equipe.</p>
                    <Button variant="outline" className="w-full border-slate-300 bg-white text-slate-700 hover:bg-slate-50" onClick={() => navigate("/admin")}>
                      <Video className="mr-2 h-4 w-4" />
                      Acessar Tutoriais
                    </Button>
                  </CardContent>
                </Card>
              </div>
            </section>

            <section className="grid grid-cols-1 gap-6 xl:grid-cols-12">
              <Card className="border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900 xl:col-span-4">
                <CardHeader>
                  <CardTitle className="text-lg">Meta Mensal</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-end justify-between gap-2">
                    <span className="text-2xl font-bold text-slate-900 dark:text-white">{formatCurrency(stats?.monthlyRevenue || 0)}</span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-blue-100 px-2.5 py-1 text-xs font-semibold text-blue-700 dark:bg-blue-900/50 dark:text-blue-300">
                      <TrendingUp className="h-3.5 w-3.5" />
                      {progress}%
                    </span>
                  </div>

                  <div className="h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                    <div className="h-full rounded-full bg-gradient-to-r from-blue-600 to-blue-400" style={{ width: `${progress}%` }} />
                  </div>

                  <div className="grid grid-cols-1 gap-2 text-sm">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500">Objetivo</span>
                      <span className="font-semibold">{formatCurrency(goalTarget)}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500">Realizado</span>
                      <span className="font-semibold text-blue-600 dark:text-blue-300">{formatCurrency(stats?.monthlyRevenue || 0)}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500">Faltante</span>
                      <span className="font-semibold text-rose-600 dark:text-rose-300">{formatCurrency(Math.max(0, goalTarget - (stats?.monthlyRevenue || 0)))}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900 xl:col-span-8">
                <CardHeader className="flex flex-row items-center justify-between">
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <CalendarDays className="h-5 w-5" />
                    Calendario da Empresa
                  </CardTitle>
                  {isAdmin && (
                    <Button size="sm" variant="outline" onClick={() => handleAddEvent()}>
                      <Plus className="mr-1 h-4 w-4" />
                      Novo
                    </Button>
                  )}
                </CardHeader>
                <CardContent>
                  <DashboardCalendar events={events || []} onDateClick={isAdmin ? handleAddEvent : undefined} />
                </CardContent>
              </Card>
            </section>
          </div>
        </main>

        <MobileBottomNav />
      </div>

      {showEventForm && (
        <DashboardEventForm
          open={showEventForm}
          onClose={() => {
            setShowEventForm(false);
            setSelectedDate(null);
            setSelectedEvent(null);
          }}
          onSuccess={() => {
            void refetchEvents();
            setShowEventForm(false);
            setSelectedDate(null);
            setSelectedEvent(null);
          }}
          defaultDate={selectedDate}
          event={selectedEvent}
        />
      )}
    </div>
  );
};

export default Dashboard;
