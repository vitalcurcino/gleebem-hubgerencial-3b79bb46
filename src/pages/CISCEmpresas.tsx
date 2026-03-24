import { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "../integrations/supabase/client";
import { getEffectiveSinistralidade } from "../lib/sinistralidade-ideal";
import { DashboardSidebar } from "../components/DashboardSidebar";
import { Header } from "../components/Header";
import { Input } from "../components/ui/input";
import { Search, AlertCircle, CheckCircle2, Clock, Filter, Eye, EyeOff } from "lucide-react";
import { CompanyKanbanCard, type KanbanCompany, type CompanyStatus } from "../components/cisc/CompanyKanbanCard";
import { useToast } from "../hooks/use-toast";
import { Switch } from "../components/ui/switch";
import { Label } from "../components/ui/label";
import { Badge } from "../components/ui/badge";

function getCompanyStatus(
  lastContactDate: string | null,
  contactsThisMonth: number
): CompanyStatus {
  // Contacted this month Ã¢â€ â€™ active
  if (contactsThisMonth > 0) return "active";

  // Has a previous contact but not this month
  if (lastContactDate) {
    const lastContact = new Date(lastContactDate);
    const now = new Date();

    // Check if last contact was last month (1 month without contact)
    const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const thisMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    if (lastContact >= lastMonth && lastContact < thisMonth) {
      return "waiting"; // Last contact was last month
    }

    // More than 1 month without contact
    return "needs-attention";
  }

  // Never contacted
  return "waiting";
}

function getDaysSince(date: string | null): number | null {
  if (!date) return null;
  return Math.floor((Date.now() - new Date(date).getTime()) / (1000 * 60 * 60 * 24));
}

const COLUMN_CONFIG = [
  {
    key: "needs-attention" as CompanyStatus,
    label: "Precisam de AtenÃƒÂ§ÃƒÂ£o",
    icon: AlertCircle,
    color: "text-destructive",
    barColor: "bg-destructive",
  },
  {
    key: "waiting" as CompanyStatus,
    label: "Em Espera",
    icon: Clock,
    color: "text-orange-500",
    barColor: "bg-orange-400",
  },
  {
    key: "active" as CompanyStatus,
    label: "Ativos",
    icon: CheckCircle2,
    color: "text-blue-600",
    barColor: "bg-blue-500",
  },
];

export default function CISCEmpresas() {
  const [searchTerm, setSearchTerm] = useState("");
  const [showChurned, setShowChurned] = useState(false);
  const [hasAccess, setHasAccess] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    const checkAccess = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        toast({ title: "Acesso negado", description: "VocÃƒÂª precisa estar autenticado.", variant: "destructive" });
        navigate("/auth");
        return;
      }
      const { data: roles } = await supabase.from("user_roles").select("role").eq("user_id", session.user.id);
      const userHasAccess = roles?.some((r) => r.role === "admin" || r.role === "colaborador");
      if (!userHasAccess) {
        toast({ title: "Acesso negado", description: "VocÃƒÂª nÃƒÂ£o tem permissÃƒÂ£o para acessar o CISC.", variant: "destructive" });
        navigate("/");
        return;
      }
      setHasAccess(true);
    };
    checkAccess();
  }, [navigate, toast]);

  // Fetch churned company IDs
  const { data: churnedIds } = useQuery({
    queryKey: ["company-churns-ids"],
    queryFn: async () => {
      const { data } = await supabase.from("company_churns").select("customer_id");
      return new Set(data?.map((c) => c.customer_id) || []);
    },
    enabled: hasAccess,
  });

  const { data: companies, isLoading, refetch } = useQuery({
    queryKey: ["cisc-companies", searchTerm],
    queryFn: async () => {
      const { data: latestBatch } = await supabase
        .from("rfms_analyses")
        .select("generated_at")
        .order("generated_at", { ascending: false })
        .limit(1)
        .single();

      if (!latestBatch) return [];

      let query = supabase
        .from("rfms_analyses")
        .select("customer_id, empresa, vidas_ativas, sinistralidade")
        .eq("generated_at", latestBatch.generated_at);

      if (searchTerm) {
        query = query.or(`empresa.ilike.%${searchTerm}%,customer_id.ilike.%${searchTerm}%`);
      }

      const { data: rfmsData, error } = await query;
      if (error) throw error;

      const companyIds = rfmsData?.map((c) => c.customer_id).filter(Boolean) || [];

      const { data: csData } = await supabase
        .from("cs_company_summary")
        .select("*")
        .in("company_id", companyIds);

      const companiesMap = new Map(csData?.map((c) => [c.company_id, c]) || []);

      return (
        rfmsData
          ?.map((rfms) => {
            const csInfo = companiesMap.get(rfms.customer_id);
            const contactsThisMonth = csInfo?.contacts_this_month || 0;
            const lastContactDate = csInfo?.last_contact_date || null;
            const status = getCompanyStatus(lastContactDate, contactsThisMonth);
            const daysSinceContact = getDaysSince(lastContactDate);

            return {
              company_id: rfms.customer_id,
              company_name: rfms.empresa || rfms.customer_id,
              email: csInfo?.email || null,
              phone: csInfo?.phone || null,
              last_contact_date: lastContactDate,
              contacts_this_month: contactsThisMonth,
              last_nps: csInfo?.last_nps || null,
              last_nps_date: csInfo?.last_nps_date || null,
              last_contact_by: csInfo?.last_contact_by || null,
              status,
              daysSinceContact,
              vidas_ativas: rfms.vidas_ativas ?? null,
              sinistralidade: getEffectiveSinistralidade(rfms.sinistralidade, latestBatch.generated_at),
            } as KanbanCompany;
          })
          .sort((a, b) => a.company_name.localeCompare(b.company_name)) || []
      );
    },
    enabled: hasAccess,
  });

  const filteredCompanies = useMemo(() => {
    if (!companies || !churnedIds) return companies || [];
    if (showChurned) return companies;
    return companies.filter((c) => !churnedIds.has(c.company_id));
  }, [companies, churnedIds, showChurned]);

  const churnedCount = useMemo(() => {
    if (!companies || !churnedIds) return 0;
    return companies.filter((c) => churnedIds.has(c.company_id)).length;
  }, [companies, churnedIds]);

  const grouped = useMemo(() => {
    const result: Record<CompanyStatus, KanbanCompany[]> = {
      "needs-attention": [],
      waiting: [],
      active: [],
    };
    filteredCompanies?.forEach((c) => result[c.status].push(c));
    return result;
  }, [filteredCompanies]);

  if (!hasAccess) return null;

  const total = filteredCompanies?.length || 0;

  return (
    <div className="flex min-h-screen w-full bg-[#f6f7f9] text-slate-800 dark:bg-slate-950 dark:text-slate-100">
      <DashboardSidebar />
      <div className="flex-1 flex min-w-0 flex-col">
        <Header />
        <main className="flex-1 overflow-auto p-4 md:p-8 pb-24 md:pb-8">
          <div className="max-w-7xl mx-auto space-y-6">
            <div className="space-y-2">
              <h1 className="text-3xl font-bold tracking-tight">Empresas</h1>
              <p className="text-muted-foreground">
                Gerencie relacionamentos e acompanhe o sucesso dos clientes
              </p>
            </div>

            {/* Search */}
            <div className="flex flex-col md:flex-row gap-4 p-4 rounded-lg border bg-card/50">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Buscar empresas..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
              <div className="flex items-center gap-2">
                <Switch id="show-churned" checked={showChurned} onCheckedChange={setShowChurned} />
                <Label htmlFor="show-churned" className="text-sm cursor-pointer whitespace-nowrap">
                  Mostrar churns
                </Label>
                {churnedCount > 0 && (
                  <Badge variant="secondary" className="text-xs">{churnedCount}</Badge>
                )}
              </div>
            </div>

            {total > 0 && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Filter className="h-4 w-4" />
                <span>Mostrando {total} de {total} empresas</span>
              </div>
            )}

            {isLoading ? (
              <div className="flex flex-col items-center justify-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mb-4" />
                <p className="text-muted-foreground">Carregando empresas...</p>
              </div>
            ) : (
              /* Kanban Columns */
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {COLUMN_CONFIG.map((col) => {
                  const items = grouped[col.key];
                  const pct = total > 0 ? (items.length / total) * 100 : 0;

                  return (
                    <div key={col.key} className="space-y-4">
                      {/* Column Header */}
                      <div className="space-y-2">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-sm">{col.label}</span>
                          <span className="inline-flex items-center justify-center h-5 min-w-[20px] px-1.5 rounded-full bg-muted text-xs font-semibold">
                            {items.length}
                          </span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-500 ${col.barColor}`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>

                      {/* Cards */}
                      <div className="space-y-3 max-h-[calc(100vh-340px)] overflow-y-auto pr-1">
                        {items.length === 0 ? (
                          <div className="text-center py-8 text-sm text-muted-foreground">
                            Nenhuma empresa
                          </div>
                        ) : (
                          items.map((company) => (
                            <CompanyKanbanCard
                              key={company.company_id}
                              company={company}
                              onContactAdded={refetch}
                              onNPSAdded={refetch}
                            />
                          ))
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
