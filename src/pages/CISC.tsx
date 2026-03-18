import { useState, useEffect } from "react";
import { useRegistrationNotifications } from "@/hooks/useRegistrationNotifications";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { getIdealSinistralidade, getSinistralityStatus, formatSinistralidade, getEffectiveSinistralidade } from "@/lib/sinistralidade-ideal";
import { DashboardSidebar } from "@/components/DashboardSidebar";
import { Header } from "@/components/Header";
import { Input } from "@/components/ui/input";
import {
  Search,
  BarChart3,
  List,
  Filter,
  Clock,
  Users,
  Activity,
  Link2,
  FileCheck,
  Handshake,
  Settings,
  Phone,
  Plus,
  CheckCircle2,
  AlertTriangle,
  PauseCircle,
  Star,
  MoreHorizontal
} from "lucide-react";
import { AgentMetricsDashboard } from "@/components/cisc/AgentMetricsDashboard";
import { NPSInput } from "@/components/cisc/NPSInput";
import { SLAConfigPanel } from "@/components/cisc/SLAConfigPanel";
import { CISCDashboard } from "@/components/cisc/CISCDashboard";
import { RFMSAnalysis } from "@/components/cisc/RFMSAnalysis";
import { ContactHistory } from "@/components/cisc/ContactHistory";
import { BulkContactDialog } from "@/components/cisc/BulkContactDialog";
import { ContactDialog } from "@/components/cisc/ContactDialog";
import { V3Panel } from "@/components/cisc/V3Panel";
import { VidaFormsManager } from "@/components/admin/VidaFormsManager";
import { VidaRegistrationsPanel } from "@/components/cisc/VidaRegistrationsPanel";
import { PartnersManager } from "@/components/admin/PartnersManager";
import { ChurnDialog } from "@/components/cisc/ChurnDialog";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

type CompanySummary = {
  company_id: string;
  company_name: string;
  cnpj: string | null;
  email: string | null;
  phone: string | null;
  last_contact_date: string | null;
  contacts_this_month: number;
  last_nps: number | null;
  last_nps_date: string | null;
  last_contact_by: string | null;
  vidas_ativas: number | null;
  sinistralidade: number | null;
};

type CompanyStage = "attention" | "active" | "waiting";

const CadastroVidasSubTabs = () => {
  const [subTab, setSubTab] = useState("v3");
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2 border-b pb-3">
        {[
          { value: "v3", label: "Painel V3", icon: Activity },
          { value: "forms", label: "Formularios", icon: Link2 },
          { value: "cadastros", label: "Cadastros", icon: FileCheck },
          { value: "parceiros", label: "Parceiros", icon: Handshake },
          { value: "metricas", label: "Metricas", icon: BarChart3 },
          { value: "config", label: "Configuracoes", icon: Settings }
        ].map((tab) => (
          <Button
            key={tab.value}
            variant={subTab === tab.value ? "default" : "outline"}
            size="sm"
            className="gap-2"
            onClick={() => setSubTab(tab.value)}
          >
            <tab.icon className="h-4 w-4" />
            {tab.label}
          </Button>
        ))}
      </div>
      {subTab === "v3" && <V3Panel />}
      {subTab === "forms" && <VidaFormsManager />}
      {subTab === "cadastros" && <VidaRegistrationsPanel />}
      {subTab === "parceiros" && <PartnersManager />}
      {subTab === "metricas" && <AgentMetricsDashboard />}
      {subTab === "config" && <SLAConfigPanel />}
    </div>
  );
};

const getDaysSinceContact = (company: CompanySummary) =>
  company.last_contact_date
    ? Math.floor((Date.now() - new Date(company.last_contact_date).getTime()) / (1000 * 60 * 60 * 24))
    : null;

const getCompanyStage = (company: CompanySummary): CompanyStage => {
  // Contacted this month → active
  if (company.contacts_this_month > 0) return "active";

  // Has a previous contact but not this month
  if (company.last_contact_date) {
    const lastContact = new Date(company.last_contact_date);
    const now = new Date();
    const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const thisMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    // Last contact was last month → waiting
    if (lastContact >= lastMonthStart && lastContact < thisMonthStart) {
      return "waiting";
    }

    // More than 1 month without contact → needs attention
    return "attention";
  }

  // Never contacted → waiting
  return "waiting";
};

const formatContactInfo = (company: CompanySummary) => {
  const days = getDaysSinceContact(company);
  if (days === null) return "Nenhum contato registrado";
  if (days === 0) return "Ultimo: hoje";
  if (days === 1) return "Ultimo: 1 dia atras";
  return `Ultimo: ${days} dias atras`;
};

const getStatusLabel = (company: CompanySummary) => {
  const stage = getCompanyStage(company);
  if (stage === "active") return "Ativo";
  if (stage === "attention") return "Precisa Atencao";
  return "Sem Contato";
};

const getStatusClass = (company: CompanySummary) => {
  const stage = getCompanyStage(company);
  if (stage === "active") return "bg-blue-50 text-blue-700 border-blue-100";
  if (stage === "attention") return "bg-rose-50 text-rose-700 border-rose-100";
  return "bg-slate-100 text-slate-600 border-slate-200";
};

const boardColumns = [
  {
    key: "attention" as CompanyStage,
    title: "Precisam de Atencao",
    lineClass: "bg-rose-500",
    badgeClass: "bg-rose-100 text-rose-700"
  },
  {
    key: "waiting" as CompanyStage,
    title: "Em Espera",
    lineClass: "bg-slate-300",
    badgeClass: "bg-slate-200 text-slate-700"
  },
  {
    key: "active" as CompanyStage,
    title: "Ativos",
    lineClass: "bg-blue-500",
    badgeClass: "bg-blue-100 text-blue-700"
  }
];

export default function CISC() {
  useRegistrationNotifications(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [npsFilter, setNpsFilter] = useState<string>("all");
  const [hasAccess, setHasAccess] = useState(false);
  const [bulkContactOpen, setBulkContactOpen] = useState(false);
  const [directContactCompany, setDirectContactCompany] = useState<CompanySummary | null>(null);
  const [showChurned, setShowChurned] = useState(false);
  const [churnCompany, setChurnCompany] = useState<CompanySummary | null>(null);
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    const checkAccess = async () => {
      const {
        data: { session }
      } = await supabase.auth.getSession();
      if (!session) {
        toast({
          title: "Acesso negado",
          description: "Voce precisa estar autenticado.",
          variant: "destructive"
        });
        navigate("/auth");
        return;
      }
      const { data: roles } = await supabase.from("user_roles").select("role").eq("user_id", session.user.id);
      const userHasAccess = roles?.some((r) => r.role === "admin" || r.role === "colaborador");
      if (!userHasAccess) {
        toast({
          title: "Acesso negado",
          description: "Voce nao tem permissao para acessar o CISC.",
          variant: "destructive"
        });
        navigate("/");
        return;
      }
      setHasAccess(true);
    };
    void checkAccess();
  }, [navigate, toast]);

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
      if (!latestBatch) return [] as CompanySummary[];

      let query = supabase.from("rfms_analyses").select("customer_id, empresa, vidas_ativas, sinistralidade").eq("generated_at", latestBatch.generated_at);
      if (searchTerm) {
        query = query.or(`empresa.ilike.%${searchTerm}%,customer_id.ilike.%${searchTerm}%`);
      }

      const { data: rfmsData, error } = await query;
      if (error) throw error;

      const companyIds = rfmsData?.map((c) => c.customer_id).filter(Boolean) || [];
      const { data: csData } = await supabase.from("cs_company_summary").select("*").in("company_id", companyIds);

      const companiesMap = new Map(csData?.map((c) => [c.company_id, c]) || []);
      return (
        rfmsData?.map((rfms) => {
          const csInfo = companiesMap.get(rfms.customer_id);
          return {
            company_id: rfms.customer_id,
            company_name: rfms.empresa || rfms.customer_id,
            cnpj: null,
            email: csInfo?.email || null,
            phone: csInfo?.phone || null,
            last_contact_date: csInfo?.last_contact_date || null,
            contacts_this_month: csInfo?.contacts_this_month || 0,
            last_nps: csInfo?.last_nps || null,
            last_nps_date: csInfo?.last_nps_date || null,
            last_contact_by: csInfo?.last_contact_by || null,
            vidas_ativas: rfms.vidas_ativas ?? null,
            sinistralidade: getEffectiveSinistralidade(rfms.sinistralidade, latestBatch.generated_at),
          };
        }) || []
      ).sort((a, b) => a.company_name.localeCompare(b.company_name));
    },
    enabled: hasAccess
  });

  if (!hasAccess) return null;

  const filteredCompanies = (companies || []).filter((company) => {
    // Filter churned companies unless toggle is on
    if (!showChurned && churnedIds?.has(company.company_id)) return false;

    if (statusFilter !== "all") {
      const daysSinceContact = getDaysSinceContact(company) ?? 999;
      if (statusFilter === "needs-attention" && daysSinceContact <= 30) return false;
      if (statusFilter === "active" && (daysSinceContact > 30 || !company.last_contact_date)) return false;
      if (statusFilter === "inactive" && company.last_contact_date) return false;
    }

    if (npsFilter !== "all") {
      if (npsFilter === "promoter" && (company.last_nps === null || company.last_nps < 9)) return false;
      if (npsFilter === "passive" && (company.last_nps === null || company.last_nps < 7 || company.last_nps >= 9)) return false;
      if (npsFilter === "detractor" && (company.last_nps === null || company.last_nps >= 7)) return false;
      if (npsFilter === "no-nps" && company.last_nps !== null) return false;
    }

    return true;
  });

  const churnedCount = (companies || []).filter((c) => churnedIds?.has(c.company_id)).length;

  const columnsData = boardColumns.map((column) => ({
    ...column,
    companies: filteredCompanies.filter((company) => getCompanyStage(company) === column.key)
  }));

  return (
    <div className="flex min-h-screen w-full bg-[#f6f7f9] text-slate-800 dark:bg-slate-950 dark:text-slate-100">
      <DashboardSidebar />
      <div className="flex-1 flex min-w-0 flex-col">
        <Header />
        <main className="flex-1 overflow-auto p-4 md:p-8 pb-24 md:pb-8">
          <div className="max-w-7xl mx-auto space-y-6">
            <div className="space-y-2">
              <h1 className="text-3xl font-bold tracking-tight">CISC - Centro de Inteligencia de Sucesso do Cliente</h1>
              <p className="text-muted-foreground">Gerencie relacionamentos e acompanhe o sucesso dos clientes</p>
            </div>

            <Tabs defaultValue="companies" className="space-y-6">
              <TabsList className="flex w-full max-w-4xl flex-wrap h-auto gap-1">
                <TabsTrigger value="companies" className="gap-2">
                  <List className="h-4 w-4" />
                  Empresas
                </TabsTrigger>
                <TabsTrigger value="contacts" className="gap-2">
                  <Clock className="h-4 w-4" />
                  Historico
                </TabsTrigger>
                <TabsTrigger value="dashboard" className="gap-2">
                  <BarChart3 className="h-4 w-4" />
                  Dashboard
                </TabsTrigger>
                <TabsTrigger value="rfms" className="gap-2">
                  <Filter className="h-4 w-4" />
                  RFMS
                </TabsTrigger>
                <TabsTrigger value="cadastro-vidas" className="gap-2">
                  <Users className="h-4 w-4" />
                  Cadastro de Vidas
                </TabsTrigger>
              </TabsList>

              <TabsContent value="companies" className="space-y-6">
                <div className="flex flex-col gap-4 rounded-lg border border-slate-200 bg-white p-4">
                  <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                    <div className="flex items-center gap-2 rounded-md bg-slate-100 p-1">
                      <button className="inline-flex items-center gap-1 rounded bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-sm">
                        <List className="h-3.5 w-3.5" />
                        Pipeline
                      </button>
                      <button className="inline-flex items-center gap-1 rounded px-3 py-1.5 text-xs font-medium text-slate-500 hover:bg-slate-200">
                        <BarChart3 className="h-3.5 w-3.5" />
                        Lista
                      </button>
                    </div>
                    <Button className="gap-2 bg-blue-600 text-white hover:bg-blue-700">
                      <Plus className="h-4 w-4" />
                      Novo Contato
                    </Button>
                  </div>

                  <div className="flex flex-col md:flex-row gap-3">
                    <div className="flex-1 relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        placeholder="Buscar empresas..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="pl-10"
                      />
                    </div>

                    <Select value={statusFilter} onValueChange={setStatusFilter}>
                      <SelectTrigger className="w-full md:w-[190px]">
                        <SelectValue placeholder="Todos Responsaveis" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Todos Responsaveis</SelectItem>
                        <SelectItem value="needs-attention">Precisa Atencao</SelectItem>
                        <SelectItem value="active">Ativos</SelectItem>
                        <SelectItem value="inactive">Sem Contato</SelectItem>
                      </SelectContent>
                    </Select>

                    <Select value={npsFilter} onValueChange={setNpsFilter}>
                      <SelectTrigger className="w-full md:w-[160px]">
                        <SelectValue placeholder="Todos NPS" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Todos NPS</SelectItem>
                        <SelectItem value="promoter">Promotores (9-10)</SelectItem>
                        <SelectItem value="passive">Neutros (7-8)</SelectItem>
                        <SelectItem value="detractor">Detratores (0-6)</SelectItem>
                        <SelectItem value="no-nps">Sem NPS</SelectItem>
                      </SelectContent>
                    </Select>

                    <Button
                      variant="outline"
                      className="gap-2 whitespace-nowrap"
                      onClick={() => setBulkContactOpen(true)}
                      disabled={filteredCompanies.length === 0}
                    >
                      <Users className="h-4 w-4" />
                      Contato em Massa
                    </Button>

                    <div className="flex items-center gap-2">
                      <Switch id="show-churned-cisc" checked={showChurned} onCheckedChange={setShowChurned} />
                      <Label htmlFor="show-churned-cisc" className="text-sm cursor-pointer whitespace-nowrap">
                        Mostrar churns
                      </Label>
                      {churnedCount > 0 && (
                        <Badge variant="secondary" className="text-xs">{churnedCount}</Badge>
                      )}
                    </div>
                  </div>
                </div>

                {filteredCompanies.length > 0 && (
                  <div className="flex items-center gap-2 text-sm text-muted-foreground px-1">
                    <Filter className="h-4 w-4" />
                    <span>
                      Mostrando {filteredCompanies.length} de {companies?.length || 0} empresas
                    </span>
                  </div>
                )}

                {isLoading ? (
                  <div className="flex flex-col items-center justify-center py-12">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mb-4" />
                    <p className="text-muted-foreground">Carregando empresas...</p>
                  </div>
                ) : filteredCompanies.length > 0 ? (
                  <div className="overflow-x-auto pb-2">
                    <div className="flex min-w-[1050px] items-start gap-4">
                      {columnsData.map((column) => (
                        <div key={column.key} className="w-[330px] shrink-0">
                          <div className="mb-3 flex items-center gap-2 px-1">
                            <span className="text-sm font-semibold text-slate-700">{column.title}</span>
                            <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${column.badgeClass}`}>
                              {column.companies.length}
                            </span>
                            <div className={`ml-auto h-1 w-24 rounded-full ${column.lineClass}`} />
                          </div>

                          <div className="space-y-3">
                            {column.companies.map((company) => (
                              <div
                                key={company.company_id}
                                className={`rounded-lg border bg-white p-3 shadow-sm ${column.key === "attention" ? "border-l-4 border-l-rose-500" : "border-slate-200"}`}
                              >
                                <div className="mb-2 flex items-start justify-between gap-2">
                                  <h4 className="line-clamp-1 text-sm font-semibold text-slate-900">{company.company_name}</h4>
                                  <Tooltip>
                                    <TooltipTrigger asChild>
                                      <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon"
                                        className="h-7 w-7 shrink-0 text-muted-foreground hover:text-foreground"
                                        onClick={(e) => {
                                          e.preventDefault();
                                          e.stopPropagation();
                                          setDirectContactCompany(null);
                                          setChurnCompany(company);
                                        }}
                                      >
                                        <MoreHorizontal className="h-4 w-4" />
                                      </Button>
                                    </TooltipTrigger>
                                    <TooltipContent>Registrar churn</TooltipContent>
                                  </Tooltip>
                                </div>

                                <div className="mb-3 flex items-center gap-1.5 flex-wrap">
                                  <span className={`rounded border px-1.5 py-0.5 text-[10px] font-medium ${getStatusClass(company)}`}>
                                    {getStatusLabel(company)}
                                  </span>
                                  {company.contacts_this_month > 0 && (
                                    <span className="text-[10px] text-slate-500">
                                      {company.contacts_this_month} contato{company.contacts_this_month > 1 ? "s" : ""}/mes
                                    </span>
                                  )}
                                  {company.last_nps !== null && (
                                    <span className="rounded bg-blue-100 px-1.5 py-0.5 text-[10px] font-medium text-blue-700">
                                      NPS {company.last_nps}
                                    </span>
                                  )}
                                </div>

                                {/* Sinistralidade */}
                                {company.vidas_ativas != null && company.vidas_ativas >= 10 && (
                                  (() => {
                                    const status = getSinistralityStatus(company.vidas_ativas, company.sinistralidade);
                                    const ideal = getIdealSinistralidade(company.vidas_ativas!);
                                    const statusColor = status === "below" ? "text-rose-600 bg-rose-50" : status === "ok" ? "text-emerald-600 bg-emerald-50" : "text-slate-500 bg-slate-50";
                                    return (
                                      <div className={`mb-3 rounded px-2 py-1.5 text-[11px] ${statusColor}`}>
                                        <span className="font-medium">Uso: {formatSinistralidade(company.sinistralidade)}</span>
                                        {ideal != null && <span className="ml-1 opacity-70">· Ideal: ≥{ideal}%</span>}
                                        <span className="ml-1 opacity-60">({company.vidas_ativas} vidas)</span>
                                      </div>
                                    );
                                  })()
                                )}

                                <div className="mb-3 rounded bg-slate-100 px-2 py-2 text-xs text-slate-600">
                                  <div className="flex items-center gap-1.5">
                                    {column.key === "active" ? (
                                      <CheckCircle2 className="h-3.5 w-3.5 text-blue-500" />
                                    ) : column.key === "attention" ? (
                                      <AlertTriangle className="h-3.5 w-3.5 text-orange-500" />
                                    ) : (
                                      <PauseCircle className="h-3.5 w-3.5 text-slate-400" />
                                    )}
                                    {formatContactInfo(company)}
                                  </div>
                                </div>

                                <div className="flex items-center justify-between border-t border-slate-200 pt-2" onClick={(e) => e.stopPropagation()}>
                                  <NPSInput
                                    companyId={company.company_id}
                                    companyName={company.company_name}
                                    onSuccess={refetch}
                                  />
                                  <button
                                    className={`inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium ${column.key === "attention" ? "bg-blue-600 text-white hover:bg-blue-700" : "border border-slate-300 text-slate-700 hover:bg-slate-50"}`}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setChurnCompany(null);
                                      setDirectContactCompany(company);
                                    }}
                                  >
                                    <Phone className="h-3.5 w-3.5" />
                                    Contato
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}

                      <div className="pt-10">
                        <button className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-200 text-slate-500 hover:bg-slate-300">
                          <Plus className="h-5 w-5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center py-12 text-center">
                    <div className="p-4 rounded-full bg-muted/50 mb-4">
                      <Search className="h-8 w-8 text-muted-foreground" />
                    </div>
                    <h3 className="font-semibold text-lg mb-2">Nenhuma empresa encontrada</h3>
                    <p className="text-muted-foreground max-w-md">
                      {searchTerm || statusFilter !== "all" || npsFilter !== "all"
                        ? "Tente ajustar os filtros para encontrar o que procura"
                        : "Nenhuma empresa cadastrada no sistema"}
                    </p>
                  </div>
                )}
              </TabsContent>

              <TabsContent value="contacts" className="space-y-6">
                <ContactHistory />
              </TabsContent>

              <TabsContent value="dashboard" className="space-y-6">
                <CISCDashboard />
              </TabsContent>

              <TabsContent value="rfms" className="space-y-6">
                <RFMSAnalysis />
              </TabsContent>

              <TabsContent value="cadastro-vidas" className="space-y-6">
                <CadastroVidasSubTabs />
              </TabsContent>
            </Tabs>

            <BulkContactDialog
              open={bulkContactOpen}
              onOpenChange={setBulkContactOpen}
              companies={companies?.map((c) => ({ company_id: c.company_id, company_name: c.company_name })) || []}
              onSuccess={refetch}
            />
            <ContactDialog
              open={!!directContactCompany}
              onOpenChange={(open) => {
                if (!open) setDirectContactCompany(null);
              }}
              companyId={directContactCompany?.company_id || ""}
              companyName={directContactCompany?.company_name || ""}
              onSuccess={refetch}
            />
            <ChurnDialog
              open={!!churnCompany}
              onOpenChange={(open) => {
                if (!open) setChurnCompany(null);
              }}
              companyId={churnCompany?.company_id || ""}
              companyName={churnCompany?.company_name || ""}
              vidasAtivas={churnCompany?.vidas_ativas ?? null}
              onSuccess={refetch}
            />
          </div>
        </main>
      </div>
    </div>
  );
}
