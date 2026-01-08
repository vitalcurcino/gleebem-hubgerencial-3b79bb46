import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { DashboardSidebar } from "@/components/DashboardSidebar";
import { Header } from "@/components/Header";
import { MobileBottomNav } from "@/components/MobileBottomNav";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Users, Phone, TrendingUp, DollarSign, Target, Calendar, ChevronRight, Plus, BarChart3, Briefcase, FileText, Clock, CalendarDays, Video } from "lucide-react";
import { format, isToday, isTomorrow, isThisWeek, addDays, parseISO, startOfMonth, endOfMonth } from "date-fns";
import { ptBR } from "date-fns/locale";
import { toast } from "sonner";
import { DashboardCalendar } from "@/components/dashboard/DashboardCalendar";
import { DashboardEventForm } from "@/components/dashboard/DashboardEventForm";

interface CompanyEvent {
  id: string;
  title: string;
  description: string | null;
  event_date: string;
  event_time: string | null;
  end_date: string | null;
  event_type: string;
  color: string | null;
}

const Dashboard = () => {
  const navigate = useNavigate();
  const [isAdmin, setIsAdmin] = useState(false);
  const [userName, setUserName] = useState<string>("");
  const [isLoading, setIsLoading] = useState(true);
  const [showEventForm, setShowEventForm] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) { navigate("/auth"); return; }
        const { data: roles } = await supabase.from("user_roles").select("role").eq("user_id", session.user.id);
        setIsAdmin(roles?.some(r => r.role === "admin") || false);
        const { data: profile } = await supabase.from("profiles").select("name, email").eq("id", session.user.id).single();
        setUserName(profile?.name || profile?.email?.split("@")[0] || "Usuário");
        setIsLoading(false);
      } catch (error) { console.error("Error:", error); setIsLoading(false); }
    };
    checkAuth();
  }, [navigate]);

  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ["dashboard-stats"],
    queryFn: async () => {
      const now = new Date();
      const monthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
      const { count: totalCompanies } = await supabase.from("companies").select("*", { count: "exact", head: true });
      const { count: monthlyContacts } = await supabase.from("cs_contact_logs").select("*", { count: "exact", head: true }).eq("month_key", monthKey);
      const { data: npsData } = await supabase.from("cs_nps_logs").select("nps_score").gte("happened_at", startOfMonth(now).toISOString()).lte("happened_at", endOfMonth(now).toISOString());
      const avgNPS = npsData?.length ? (npsData.reduce((s, i) => s + i.nps_score, 0) / npsData.length).toFixed(1) : "N/A";
      const { data: revenueData } = await supabase.from("revenue_monthly_summary").select("valor_total_geral").eq("mes_referencia", monthKey).single();
      const { data: goalsData } = await supabase.from("pdi_goals").select("status").eq("period_reference", monthKey);
      return { totalCompanies: totalCompanies || 0, monthlyContacts: monthlyContacts || 0, avgNPS, monthlyRevenue: revenueData?.valor_total_geral || 0, activeGoals: goalsData?.filter(g => g.status === "em_andamento").length || 0, goalsCompleted: goalsData?.filter(g => g.status === "concluida").length || 0 };
    },
    enabled: !isLoading,
    refetchInterval: 60000,
  });

  const { data: events, isLoading: eventsLoading, refetch: refetchEvents } = useQuery({
    queryKey: ["company-events"],
    queryFn: async () => {
      const { data, error } = await supabase.from("company_events").select("*").gte("event_date", format(new Date(), "yyyy-MM-dd")).lte("event_date", format(addDays(new Date(), 30), "yyyy-MM-dd")).order("event_date", { ascending: true }).limit(10);
      if (error) throw error;
      return data as CompanyEvent[];
    },
    enabled: !isLoading,
  });

  const formatCurrency = (v: number) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(v);
  const getEventDateLabel = (d: string) => { const date = parseISO(d); if (isToday(date)) return "Hoje"; if (isTomorrow(date)) return "Amanhã"; if (isThisWeek(date)) return format(date, "EEEE", { locale: ptBR }); return format(date, "dd/MM"); };
  const getEventTypeColor = (t: string) => ({ general: "bg-blue-500", meeting: "bg-purple-500", deadline: "bg-red-500", celebration: "bg-green-500", training: "bg-orange-500" }[t] || "bg-primary");
  const getEventTypeLabel = (t: string) => ({ general: "Geral", meeting: "Reunião", deadline: "Prazo", celebration: "Celebração", training: "Treinamento" }[t] || t);
  const moduleCards = [
    { title: "CISC", description: "Customer Success", icon: Users, path: "/cisc", color: "text-blue-600", bgColor: "bg-blue-50 dark:bg-blue-950/30" },
    { title: "CIC", description: "Inteligência Comercial", icon: Briefcase, path: "/cic", color: "text-purple-600", bgColor: "bg-purple-50 dark:bg-purple-950/30" },
    { title: "PDI", description: "Desenvolvimento", icon: Target, path: "/pdi", color: "text-green-600", bgColor: "bg-green-50 dark:bg-green-950/30" },
    { title: "Receita", description: "Faturamento", icon: DollarSign, path: "/receita", color: "text-orange-600", bgColor: "bg-orange-50 dark:bg-orange-950/30", adminOnly: true },
    { title: "Análise RFV", description: "Segmentação", icon: BarChart3, path: "/analise-rfv", color: "text-indigo-600", bgColor: "bg-indigo-50 dark:bg-indigo-950/30" },
    { title: "Relatórios", description: "Saúde", icon: FileText, path: "/relatorio-saude", color: "text-teal-600", bgColor: "bg-teal-50 dark:bg-teal-950/30" },
  ];
  const handleAddEvent = (date?: Date) => { setSelectedDate(date || null); setShowEventForm(true); };

  if (isLoading) return <div className="min-h-screen flex items-center justify-center bg-background"><div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div></div>;

  return (
    <div className="min-h-screen flex w-full bg-background">
      <DashboardSidebar />
      <div className="flex-1 flex flex-col min-h-screen">
        <Header />
        <main className="flex-1 p-4 md:p-6 pb-24 md:pb-6 overflow-auto">
          <div className="mb-6"><h1 className="text-2xl md:text-3xl font-bold">Olá, {userName}! 👋</h1><p className="text-muted-foreground mt-1">Bem-vindo ao painel da Gleebem.</p></div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 mb-6">
            {[{ icon: Users, label: "Empresas", value: stats?.totalCompanies, color: "blue" }, { icon: Phone, label: "Contatos", value: stats?.monthlyContacts, color: "green" }, { icon: TrendingUp, label: "NPS Médio", value: stats?.avgNPS, color: "purple" }].map((s, i) => (
              <Card key={i}><CardContent className="p-4"><div className="flex items-center gap-2"><div className={`p-2 rounded-lg bg-${s.color}-50 dark:bg-${s.color}-950/30`}><s.icon className={`h-4 w-4 text-${s.color}-600`} /></div><div className="min-w-0 flex-1"><p className="text-xs text-muted-foreground truncate">{s.label}</p>{statsLoading ? <Skeleton className="h-6 w-12" /> : <p className="text-lg font-bold">{s.value || 0}</p>}</div></div></CardContent></Card>
            ))}
            {isAdmin && <Card><CardContent className="p-4"><div className="flex items-center gap-2"><div className="p-2 rounded-lg bg-orange-50 dark:bg-orange-950/30"><DollarSign className="h-4 w-4 text-orange-600" /></div><div className="min-w-0 flex-1"><p className="text-xs text-muted-foreground truncate">Receita</p>{statsLoading ? <Skeleton className="h-6 w-16" /> : <p className="text-lg font-bold">{stats?.monthlyRevenue ? formatCurrency(stats.monthlyRevenue).replace("R$", "") : "0"}</p>}</div></div></CardContent></Card>}
            <Card><CardContent className="p-4"><div className="flex items-center gap-2"><div className="p-2 rounded-lg bg-amber-50 dark:bg-amber-950/30"><Target className="h-4 w-4 text-amber-600" /></div><div className="min-w-0 flex-1"><p className="text-xs text-muted-foreground truncate">Metas Ativas</p>{statsLoading ? <Skeleton className="h-6 w-12" /> : <p className="text-lg font-bold">{stats?.activeGoals || 0}</p>}</div></div></CardContent></Card>
            <Card><CardContent className="p-4"><div className="flex items-center gap-2"><div className="p-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/30"><Target className="h-4 w-4 text-emerald-600" /></div><div className="min-w-0 flex-1"><p className="text-xs text-muted-foreground truncate">Concluídas</p>{statsLoading ? <Skeleton className="h-6 w-12" /> : <p className="text-lg font-bold">{stats?.goalsCompleted || 0}</p>}</div></div></CardContent></Card>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2">
              <Card><CardHeader className="pb-3"><CardTitle className="text-lg">Acesso Rápido</CardTitle><CardDescription>Navegue pelos módulos</CardDescription></CardHeader><CardContent><div className="grid grid-cols-2 md:grid-cols-3 gap-3">{moduleCards.filter(c => !c.adminOnly || isAdmin).map((c) => (<button key={c.path} onClick={() => navigate(c.path)} className={`p-4 rounded-xl ${c.bgColor} hover:scale-[1.02] transition-all text-left group`}><c.icon className={`h-6 w-6 ${c.color} mb-2`} /><p className="font-semibold">{c.title}</p><p className="text-xs text-muted-foreground">{c.description}</p><ChevronRight className="h-4 w-4 text-muted-foreground mt-2 group-hover:translate-x-1 transition-transform" /></button>))}</div></CardContent></Card>
              <Card className="mt-6"><CardHeader className="pb-3 flex flex-row items-center justify-between"><div><CardTitle className="text-lg flex items-center gap-2"><CalendarDays className="h-5 w-5" />Calendário</CardTitle><CardDescription>Eventos da empresa</CardDescription></div>{isAdmin && <Button size="sm" onClick={() => handleAddEvent()}><Plus className="h-4 w-4 mr-1" />Novo</Button>}</CardHeader><CardContent><DashboardCalendar events={events || []} onDateClick={isAdmin ? handleAddEvent : undefined} /></CardContent></Card>
            </div>
            <div className="lg:col-span-1 space-y-6">
              <Card><CardHeader className="pb-3"><CardTitle className="text-lg flex items-center gap-2"><Clock className="h-5 w-5" />Próximos Eventos</CardTitle></CardHeader><CardContent>{eventsLoading ? <div className="space-y-3">{[1,2,3].map(i => <Skeleton key={i} className="h-16 w-full" />)}</div> : events?.length ? <div className="space-y-3">{events.slice(0,5).map(e => (<div key={e.id} className="flex items-start gap-3 p-3 rounded-lg bg-muted/50"><div className={`w-1 h-full min-h-[40px] rounded-full ${e.color || getEventTypeColor(e.event_type)}`} /><div className="flex-1 min-w-0"><p className="font-medium text-sm truncate">{e.title}</p><div className="flex items-center gap-2 mt-1"><Badge variant="outline" className="text-xs">{getEventDateLabel(e.event_date)}</Badge>{e.event_time && <span className="text-xs text-muted-foreground">{e.event_time.slice(0,5)}</span>}</div><Badge variant="secondary" className="mt-1 text-xs">{getEventTypeLabel(e.event_type)}</Badge></div></div>))}</div> : <div className="text-center py-8 text-muted-foreground"><Calendar className="h-12 w-12 mx-auto mb-3 opacity-50" /><p className="text-sm">Nenhum evento</p>{isAdmin && <Button variant="link" size="sm" onClick={() => handleAddEvent()} className="mt-2">Criar evento</Button>}</div>}</CardContent></Card>
              <Card><CardHeader className="pb-3"><CardTitle className="text-lg flex items-center gap-2"><Video className="h-5 w-5" />Tutoriais</CardTitle></CardHeader><CardContent><p className="text-sm text-muted-foreground mb-3">Aprenda a usar a plataforma</p><Button variant="outline" className="w-full" onClick={() => navigate("/admin")}>Ver Tutoriais<ChevronRight className="h-4 w-4 ml-2" /></Button></CardContent></Card>
            </div>
          </div>
        </main>
        <MobileBottomNav />
      </div>
      {showEventForm && <DashboardEventForm open={showEventForm} onClose={() => { setShowEventForm(false); setSelectedDate(null); }} onSuccess={() => { refetchEvents(); setShowEventForm(false); setSelectedDate(null); toast.success("Evento criado!"); }} defaultDate={selectedDate} />}
    </div>
  );
};

export default Dashboard;
