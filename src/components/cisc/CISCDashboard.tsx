import { useQuery } from "@tanstack/react-query";
import { supabase } from "../../integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import {
  Users,
  Phone,
  TrendingUp,
  Calendar,
  Target,
  AlertTriangle,
} from "lucide-react";

export function CISCDashboard() {
  const { data: stats } = useQuery({
    queryKey: ["cisc-dashboard-stats"],
    queryFn: async () => {
      const now = new Date();
      const monthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;

      // Total de empresas
      const { count: totalCompanies } = await supabase
        .from("companies")
        .select("*", { count: "exact", head: true });

      // Total de contatos no mÃƒÂªs
      const { count: monthlyContacts } = await supabase
        .from("cs_contact_logs")
        .select("*", { count: "exact", head: true })
        .eq("month_key", monthKey);

      // NPS mÃƒÂ©dio do mÃƒÂªs
      const { data: npsData } = await supabase
        .from("cs_nps_logs")
        .select("nps_score")
        .gte(
          "happened_at",
          new Date(now.getFullYear(), now.getMonth(), 1).toISOString()
        );

      const avgNPS =
        npsData && npsData.length > 0
          ? (
              npsData.reduce((sum, item) => sum + item.nps_score, 0) /
              npsData.length
            ).toFixed(1)
          : "N/A";

      // Empresas sem contato hÃƒÂ¡ mais de 30 dias
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      const { data: companiesWithContact } = await supabase
        .from("cs_contact_logs")
        .select("company_id")
        .gte("happened_at", thirtyDaysAgo.toISOString());

      const companiesWithContactIds = new Set(
        companiesWithContact?.map((c) => c.company_id) || []
      );

      const companiesWithoutContact =
        (totalCompanies || 0) - companiesWithContactIds.size;

      // Contatos hoje
      const todayStart = new Date();
      todayStart.setHours(0, 0, 0, 0);

      const { count: todayContacts } = await supabase
        .from("cs_contact_logs")
        .select("*", { count: "exact", head: true })
        .gte("happened_at", todayStart.toISOString());

      // DistribuiÃƒÂ§ÃƒÂ£o NPS
      const promoters = npsData?.filter((n) => n.nps_score >= 9).length || 0;
      const detractors = npsData?.filter((n) => n.nps_score <= 6).length || 0;
      const passives = (npsData?.length || 0) - promoters - detractors;

      return {
        totalCompanies: totalCompanies || 0,
        monthlyContacts: monthlyContacts || 0,
        avgNPS,
        companiesWithoutContact,
        todayContacts: todayContacts || 0,
        npsDistribution: {
          promoters,
          passives,
          detractors,
        },
      };
    },
    refetchInterval: 30000, // Atualiza a cada 30 segundos
  });

  const statCards = [
    {
      title: "Total de Empresas",
      value: stats?.totalCompanies || 0,
      icon: Users,
      description: "Empresas na base",
      color: "text-blue-600",
    },
    {
      title: "Contatos no MÃƒÂªs",
      value: stats?.monthlyContacts || 0,
      icon: Phone,
      description: "Contatos realizados este mÃƒÂªs",
      color: "text-blue-600",
    },
    {
      title: "NPS MÃƒÂ©dio",
      value: stats?.avgNPS || "N/A",
      icon: TrendingUp,
      description: "MÃƒÂ©dia de NPS do mÃƒÂªs",
      color: "text-purple-600",
    },
    {
      title: "Contatos Hoje",
      value: stats?.todayContacts || 0,
      icon: Calendar,
      description: "Contatos realizados hoje",
      color: "text-orange-600",
    },
    {
      title: "Sem Contato Recente",
      value: stats?.companiesWithoutContact || 0,
      icon: AlertTriangle,
      description: "Empresas sem contato hÃƒÂ¡ +30 dias",
      color: "text-red-600",
    },
    {
      title: "DistribuiÃƒÂ§ÃƒÂ£o NPS",
      value: `${stats?.npsDistribution.promoters || 0}/${stats?.npsDistribution.passives || 0}/${stats?.npsDistribution.detractors || 0}`,
      icon: Target,
      description: "Promotores/Neutros/Detratores",
      color: "text-indigo-600",
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
      {statCards.map((stat, index) => (
        <Card key={index}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{stat.title}</CardTitle>
            <stat.icon className={`h-4 w-4 ${stat.color}`} />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stat.value}</div>
            <p className="text-xs text-muted-foreground">{stat.description}</p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
