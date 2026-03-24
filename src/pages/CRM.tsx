import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  Activity,
  BarChart3,
  BriefcaseBusiness,
  Building2,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Columns3,
  GripVertical,
  Info,
  ListFilter,
  LayoutDashboard,
  MessageSquareText,
  Phone,
  Plus,
  Search,
  SlidersHorizontal,
  Trash2,
  Users
} from "lucide-react";
import { supabase } from "../integrations/supabase/client";
import { DashboardSidebar } from "../components/DashboardSidebar";
import { Header } from "../components/Header";
import { MobileBottomNav } from "../components/MobileBottomNav";
import { Avatar, AvatarFallback } from "../components/ui/avatar";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "../components/ui/dialog";
import { Input } from "../components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "../components/ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../components/ui/tabs";
import { Textarea } from "../components/ui/textarea";
import {
  crmActivities,
  crmDeals,
  crmInsightCards,
  crmLeadMessages,
  crmOrganizations,
  crmPeople,
  type CRMDeal
} from "../data/crmMockData";
import { useCrmOwners } from "../hooks/useCrmOwners";
import { DEFAULT_PIPELINE_CONFIG, useCrmPipelineConfig, type CrmPipelineStageConfig } from "../hooks/useCrmPipelineConfig";

const currency = (value: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 }).format(value);

const statusMeta = {
  quente: "bg-rose-50 text-rose-700",
  morno: "bg-amber-50 text-amber-700",
  frio: "bg-slate-100 text-slate-600"
};

const leadStatusMeta = {
  novo: "bg-sky-50 text-sky-700",
  em_atendimento: "bg-violet-50 text-violet-700",
  qualificado: "bg-emerald-50 text-emerald-700"
};

const channelMeta = {
  site: "Site",
  whatsapp: "WhatsApp",
  instagram: "Instagram"
};

const activityMeta = {
  call: { label: "Ligacao", icon: Phone, tone: "bg-sky-50 text-sky-700" },
  meeting: { label: "Reuniao", icon: CalendarClock, tone: "bg-violet-50 text-violet-700" },
  task: { label: "Tarefa", icon: CheckCircle2, tone: "bg-emerald-50 text-emerald-700" }
};

type DealStatus = "open" | "won" | "lost";

type CRMBoardDeal = CRMDeal & {
  status: DealStatus;
  history: string[];
  notes: string;
  labels: string[];
  closeDate: string;
  sequence: string;
  sourceDetails: string;
};

export default function CRM() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { pipelineConfig, setPipelineConfig, crmStageLabels } = useCrmPipelineConfig();
  const { owners: crmOwners } = useCrmOwners();
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [activeTab, setActiveTab] = useState(searchParams.get("tab") ?? "visao-geral");
  const [pipelineView, setPipelineView] = useState<"pipeline" | "forecast">("pipeline");
  const [isEditingPipeline, setIsEditingPipeline] = useState(false);
  const [showReorderNotice, setShowReorderNotice] = useState(false);
  const [pipelineName, setPipelineName] = useState("Pipeline");
  const [boardDeals, setBoardDeals] = useState<CRMBoardDeal[]>(
    crmDeals.map((deal) => ({
      ...deal,
      status: "open",
      history: [`Negocio criado em ${crmStageLabels[deal.stage]}`],
      notes: deal.nextStep,
      labels: [],
      closeDate: "2025-11-02",
      sequence: "",
      sourceDetails: "Website form, outbound SDR e indicaÃƒÂ§ÃƒÂ£o interna."
    }))
  );
  const [selectedDealId, setSelectedDealId] = useState<string | null>(null);
  const [detailDealId, setDetailDealId] = useState<string | null>(null);
  const [draggedDealId, setDraggedDealId] = useState<string | null>(null);
  const [isNewDealOpen, setIsNewDealOpen] = useState(false);
  const [isAddLabelOpen, setIsAddLabelOpen] = useState(false);
  const [labelDraft, setLabelDraft] = useState("");
  const [isAddSequenceOpen, setIsAddSequenceOpen] = useState(false);
  const [detailSections, setDetailSections] = useState<Record<string, boolean>>({
    details: true,
    source: true,
    person: true,
    organization: true,
    products: true,
    overview: true
  });
  const [newDeal, setNewDeal] = useState({
    title: "",
    company: "",
    contact: "",
    value: "",
    owner: "",
    stage: "qualificado" as CRMDeal["stage"]
  });
  const [draftPipelineConfig, setDraftPipelineConfig] = useState<CrmPipelineStageConfig[]>(DEFAULT_PIPELINE_CONFIG);
  const [draftPipelineName, setDraftPipelineName] = useState(pipelineName);

  useEffect(() => {
    const checkAuth = async () => {
      const {
        data: { session }
      } = await supabase.auth.getSession();

      if (!session) {
        navigate("/auth");
        return;
      }

      setLoading(false);
    };

    void checkAuth();
  }, [navigate]);

  useEffect(() => {
    const requestedTab = searchParams.get("tab");
    if (requestedTab && requestedTab !== activeTab) {
      setActiveTab(requestedTab);
    }
  }, [activeTab, searchParams]);

  const handleTabChange = (nextTab: string) => {
    setActiveTab(nextTab);
    setSearchParams((current) => {
      const next = new URLSearchParams(current);
      next.set("tab", nextTab);
      return next;
    });
  };

  useEffect(() => {
    setDraftPipelineConfig(pipelineConfig);
  }, [pipelineConfig]);

  const filteredPeople = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    if (!term) return crmPeople;
    return crmPeople.filter((person) =>
      [person.name, person.company, person.email, person.phone].some((value) => value.toLowerCase().includes(term))
    );
  }, [searchTerm]);

  const selectedDeal = boardDeals.find((deal) => deal.id === selectedDealId) ?? null;
  const detailDeal = boardDeals.find((deal) => deal.id === detailDealId) ?? null;

  const visibleStages = isEditingPipeline ? draftPipelineConfig : pipelineConfig;
  const openDeals = boardDeals.filter((deal) => deal.status === "open");
  const forecastBuckets = useMemo(() => {
    const formatter = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric" });
    const dates = openDeals.map((deal) => new Date(deal.closeDate || "2025-11-02"));
    const baseDate = dates.length > 0 ? new Date(Math.min(...dates.map((date) => date.getTime()))) : new Date();
    const buckets = Array.from({ length: 4 }, (_, index) => {
      const date = new Date(baseDate.getFullYear(), baseDate.getMonth() + index, 1);
      return {
        key: `${date.getFullYear()}-${date.getMonth()}`,
        label: formatter.format(date),
        deals: openDeals.filter((deal) => {
          const dealDate = new Date(deal.closeDate || baseDate);
          return dealDate.getFullYear() === date.getFullYear() && dealDate.getMonth() === date.getMonth();
        }),
      };
    });

    return buckets;
  }, [openDeals]);

  const workspaceMeta = {
    "visao-geral": {
      title: "Visão geral",
      description: "Panorama comercial com saúde do funil, contatos e operação ativa."
    },
    contatos: {
      title: "Contatos e empresas",
      description: "Pessoas, empresas e relacionamento comercial em um único workspace."
    },
    pipeline: {
      title: "Negócios",
      description: "Funil comercial com edição de etapas, cartões e previsão no mesmo fluxo."
    },
    inbox: {
      title: "Inbox",
      description: "Conversas, atendimento e historico consolidado dos leads comerciais."
    },
    agenda: {
      title: "Atividades",
      description: "Agenda do time, próximas ações e operação comercial diária."
    }
  } as const;

  const activeWorkspace = workspaceMeta[activeTab as keyof typeof workspaceMeta] ?? workspaceMeta["visao-geral"];

  const handleStartPipelineEdit = () => {
    setDraftPipelineConfig(pipelineConfig);
    setDraftPipelineName(pipelineName);
    setShowReorderNotice(false);
    setIsEditingPipeline(true);
  };

  const handleCancelPipelineEdit = () => {
    setDraftPipelineConfig(pipelineConfig);
    setDraftPipelineName(pipelineName);
    setShowReorderNotice(false);
    setIsEditingPipeline(false);
  };

  const handleSavePipelineEdit = () => {
    setPipelineConfig(draftPipelineConfig);
    setPipelineName(draftPipelineName);
    setShowReorderNotice(false);
    setIsEditingPipeline(false);
  };

  const updateDraftStage = (stageId: string, field: keyof CrmPipelineStageConfig, value: string | number | boolean | null) => {
    setDraftPipelineConfig((current) =>
      current.map((stage) => (stage.id === stageId ? { ...stage, [field]: value } : stage))
    );
  };

  const moveDraftStage = (index: number, direction: -1 | 1) => {
    setDraftPipelineConfig((current) => {
      const nextIndex = index + direction;
      if (nextIndex < 0 || nextIndex >= current.length) return current;
      const next = [...current];
      const [item] = next.splice(index, 1);
      next.splice(nextIndex, 0, item);
      return next;
    });
    setShowReorderNotice(true);
  };

  const addDraftStage = (index?: number) => {
    const newStage: CrmPipelineStageConfig = {
      id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: "New stage",
      probability: 100,
      rotting: false,
      dealStage: null
    };

    setDraftPipelineConfig((current) => {
      if (index === undefined) return [...current, newStage];
      const next = [...current];
      next.splice(index, 0, newStage);
      return next;
    });
  };

  const deleteDraftStage = (stageId: string) => {
    setDraftPipelineConfig((current) => current.filter((stage) => stage.id !== stageId));
  };

  const updateDealStatus = (dealId: string, status: DealStatus) => {
    setBoardDeals((current) =>
      current.map((deal) =>
        deal.id === dealId
          ? {
              ...deal,
              status,
              history: [`Status alterado para ${status.toUpperCase()}`, ...deal.history]
            }
          : deal
      )
    );
    setSelectedDealId(null);
    if (detailDealId === dealId) {
      setDetailDealId(dealId);
    }
  };

  const moveDealToStage = (dealId: string, stage: CRMDeal["stage"]) => {
    setBoardDeals((current) =>
      current.map((deal) =>
        deal.id === dealId
          ? {
              ...deal,
              stage,
              history: [`Negocio movido para ${crmStageLabels[stage]}`, ...deal.history]
            }
          : deal
      )
    );
    setDraggedDealId(null);
  };

  const updateDealField = <K extends keyof CRMBoardDeal>(dealId: string, field: K, value: CRMBoardDeal[K]) => {
    setBoardDeals((current) => current.map((deal) => (deal.id === dealId ? { ...deal, [field]: value } : deal)));
  };

  const createDeal = () => {
    if (!newDeal.title || !newDeal.company || !newDeal.contact || !newDeal.value || !newDeal.owner) return;

    const deal: CRMBoardDeal = {
      id: `deal-${Date.now()}`,
      title: newDeal.title,
      company: newDeal.company,
      contact: newDeal.contact,
      value: Number(newDeal.value),
      owner: newDeal.owner,
      stage: newDeal.stage,
      priority: "media",
      nextStep: "Novo negocio criado",
      products: ["Produto comercial"],
      status: "open",
      history: [`Negocio criado em ${crmStageLabels[newDeal.stage]}`],
      notes: "",
      labels: [],
      closeDate: new Date().toISOString().slice(0, 10),
      sequence: "",
      sourceDetails: "Origem comercial a detalhar"
    };

    setBoardDeals((current) => [deal, ...current]);
    setIsNewDealOpen(false);
    setNewDeal({
      title: "",
      company: "",
      contact: "",
      value: "",
      owner: "",
      stage: "qualificado"
    });
  };

  const toggleDetailSection = (section: string) => {
    setDetailSections((current) => ({ ...current, [section]: !current[section] }));
  };

  const addDealLabel = () => {
    if (!detailDealId || !labelDraft.trim()) return;
    setBoardDeals((current) =>
      current.map((deal) =>
        deal.id === detailDealId ? { ...deal, labels: [...deal.labels, labelDraft.trim()] } : deal
      )
    );
    setLabelDraft("");
    setIsAddLabelOpen(false);
  };

  const removeDealLabel = (label: string) => {
    if (!detailDealId) return;
    setBoardDeals((current) =>
      current.map((deal) =>
        deal.id === detailDealId ? { ...deal, labels: deal.labels.filter((item) => item !== label) } : deal
      )
    );
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950">
        <div className="h-12 w-12 animate-spin rounded-full border-b-2 border-blue-500 border-t-2" />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen w-full bg-[#f6f7f9] text-slate-800">
      <DashboardSidebar />

      <div className="flex min-h-screen flex-1 flex-col">
        <Header />

        <main className="flex-1 overflow-y-auto p-4 pb-24 md:p-6 md:pb-8">
          <div className="mx-auto w-full max-w-[1500px] space-y-4">
            <Tabs value={activeTab} onValueChange={handleTabChange} className="space-y-6">
              <section className="overflow-hidden rounded-[26px] border border-slate-200 bg-white shadow-sm">
                <div className="flex flex-col gap-4 border-b border-slate-200 px-4 py-4 lg:flex-row lg:items-center lg:justify-between lg:px-5">
                  <div className="min-w-0 space-y-3">
                    <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
                      <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#133c95] text-white">
                        <BriefcaseBusiness className="h-3.5 w-3.5" />
                      </div>
                      Gleebem CRM
                    </div>
                    <div className="space-y-1">
                      <h2 className="text-2xl font-semibold tracking-tight text-slate-950">{activeWorkspace.title}</h2>
                      <p className="max-w-2xl text-sm text-slate-500">{activeWorkspace.description}</p>
                    </div>
                  </div>

                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-end">
                    <div className="relative min-w-[260px]">
                      <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
                      <Input
                        value={searchTerm}
                        onChange={(event) => setSearchTerm(event.target.value)}
                        placeholder="Buscar negócios, pessoas ou empresas"
                        className="h-10 rounded-full border-slate-200 bg-white pl-9 pr-4 text-slate-700"
                      />
                    </div>
                    {activeTab === "pipeline" && (
                      <Button className="h-10 bg-[#2fa24f] text-white hover:bg-[#258440]" onClick={() => setIsNewDealOpen(true)}>
                        <Plus className="mr-2 h-4 w-4" />
                        Adicionar negócio
                      </Button>
                    )}
                    <Button
                      variant="outline"
                      className="h-10 border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-900"
                      onClick={() => navigate("/crm/settings/fields")}
                    >
                      <SlidersHorizontal className="mr-2 h-4 w-4" />
                      Configurar campos
                    </Button>
                  </div>
                </div>

                <div className="flex flex-col gap-3 px-4 py-3 lg:flex-row lg:items-center lg:justify-between lg:px-5">
                  <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
                    <TabsList className="flex h-auto flex-wrap gap-2 rounded-none border-0 bg-transparent p-0 shadow-none">
                    <TabsTrigger
                      value="visao-geral"
                      className="rounded-md border border-transparent px-3 py-1.5 text-sm text-slate-500 data-[state=active]:border-slate-200 data-[state=active]:bg-slate-50 data-[state=active]:text-slate-950 data-[state=active]:shadow-none"
                    >
                      <LayoutDashboard className="mr-2 h-4 w-4" />
                      Visão geral
                    </TabsTrigger>
                    <TabsTrigger
                      value="contatos"
                      className="rounded-md border border-transparent px-3 py-1.5 text-sm text-slate-500 data-[state=active]:border-slate-200 data-[state=active]:bg-slate-50 data-[state=active]:text-slate-950 data-[state=active]:shadow-none"
                    >
                      <Users className="mr-2 h-4 w-4" />
                      Contatos
                    </TabsTrigger>
                    <TabsTrigger
                      value="pipeline"
                      className="rounded-md border border-transparent px-3 py-1.5 text-sm text-slate-500 data-[state=active]:border-slate-200 data-[state=active]:bg-slate-50 data-[state=active]:text-slate-950 data-[state=active]:shadow-none"
                    >
                      <BriefcaseBusiness className="mr-2 h-4 w-4" />
                      Negócios
                    </TabsTrigger>
                    <TabsTrigger
                      value="inbox"
                      className="rounded-md border border-transparent px-3 py-1.5 text-sm text-slate-500 data-[state=active]:border-slate-200 data-[state=active]:bg-slate-50 data-[state=active]:text-slate-950 data-[state=active]:shadow-none"
                    >
                      <MessageSquareText className="mr-2 h-4 w-4" />
                      Inbox
                    </TabsTrigger>
                    <TabsTrigger
                      value="agenda"
                      className="rounded-md border border-transparent px-3 py-1.5 text-sm text-slate-500 data-[state=active]:border-slate-200 data-[state=active]:bg-slate-50 data-[state=active]:text-slate-950 data-[state=active]:shadow-none"
                    >
                      <CalendarClock className="mr-2 h-4 w-4" />
                      Atividades
                    </TabsTrigger>
                    </TabsList>

                    {activeTab === "pipeline" && (
                      <div className="inline-flex h-10 items-center rounded-xl border border-slate-200 bg-slate-50 p-1">
                        <button
                          type="button"
                          onClick={() => setPipelineView("pipeline")}
                          className={`rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                            pipelineView === "pipeline" ? "bg-white text-slate-950 shadow-sm" : "text-slate-500 hover:text-slate-800"
                          }`}
                        >
                          Funil
                        </button>
                        <button
                          type="button"
                          onClick={() => setPipelineView("forecast")}
                          className={`rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                            pipelineView === "forecast" ? "bg-white text-slate-950 shadow-sm" : "text-slate-500 hover:text-slate-800"
                          }`}
                        >
                          Previsão
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="outline" className="rounded-full border-slate-200 bg-white px-3 py-1 text-slate-700">
                      {openDeals.length} open deals
                    </Badge>
                    {activeTab === "pipeline" && (
                      <Badge variant="outline" className="rounded-full border-emerald-200 bg-emerald-50 px-3 py-1 text-emerald-700">
                        {pipelineName}
                      </Badge>
                    )}
                    <Button variant="outline" className="h-9 border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-900">
                      <ListFilter className="mr-2 h-4 w-4" />
                      Filter
                    </Button>
                  </div>
                </div>
              </section>

              <TabsContent value="visao-geral" className="space-y-6">
                <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                  {crmInsightCards.map((item) => (
                    <Card key={item.label} className="border-slate-200 bg-white shadow-sm">
                      <CardContent className="space-y-3 p-5">
                        <p className="text-sm text-slate-500">{item.label}</p>
                        <div className="flex items-end justify-between gap-3">
                          <span className="text-3xl font-semibold text-slate-900">{item.value}</span>
                          <Badge variant="outline" className="rounded-full border-emerald-200 bg-emerald-50 text-emerald-700">
                            {item.delta}
                          </Badge>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </section>

                <Card className="border-slate-200 bg-white shadow-sm">
                  <CardHeader>
                    <CardTitle className="text-slate-900">Saude do pipeline</CardTitle>
                    <p className="mt-1 text-sm text-slate-500">Distribuicao das negociacoes por etapa.</p>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {pipelineConfig.map((stage) => {
                      const deals = stage.dealStage ? crmDeals.filter((deal) => deal.stage === stage.dealStage) : [];
                      const total = deals.reduce((sum, deal) => sum + deal.value, 0);
                      return (
                        <div key={stage.id} className="space-y-2">
                          <div className="flex items-center justify-between text-sm">
                            <span className="font-medium text-slate-700">{stage.name}</span>
                            <span className="text-slate-500">{currency(total)}</span>
                          </div>
                          <div className="h-2 rounded-full bg-slate-100">
                            <div
                              className="h-2 rounded-full bg-gradient-to-r from-[#2f6bff] to-[#8caeff]"
                              style={{ width: `${Math.max(10, (deals.length / Math.max(1, crmDeals.length)) * 100)}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="contatos" className="space-y-6">
                <section className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
                  <Card className="border-slate-200 bg-white shadow-sm">
                    <CardHeader className="flex flex-row items-center justify-between">
                      <div>
                        <CardTitle className="text-slate-900">Pessoas</CardTitle>
                        <p className="mt-1 text-sm text-slate-500">Lista de contatos com owner, status e valor potencial.</p>
                      </div>
                      <Button className="bg-[#2f6bff] hover:bg-[#2555cf]">
                        <Plus className="mr-2 h-4 w-4" />
                        Nova pessoa
                      </Button>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      {filteredPeople.map((person) => (
                        <div key={person.id} className="grid gap-4 rounded-2xl border border-slate-200 p-4 lg:grid-cols-[1.2fr_0.8fr_0.6fr_0.6fr]">
                          <div className="flex items-center gap-3">
                            <Avatar className="h-11 w-11 border border-slate-200">
                              <AvatarFallback className="bg-slate-100 text-slate-700">
                                {person.name
                                  .split(" ")
                                  .map((part) => part[0])
                                  .slice(0, 2)
                                  .join("")}
                              </AvatarFallback>
                            </Avatar>
                            <div>
                              <p className="font-medium text-slate-900">{person.name}</p>
                              <p className="text-sm text-slate-500">{person.role}</p>
                            </div>
                          </div>
                          <div>
                            <p className="font-medium text-slate-800">{person.company}</p>
                            <p className="text-sm text-slate-500">{person.email}</p>
                            <p className="text-sm text-slate-500">{person.phone}</p>
                          </div>
                          <div className="space-y-2">
                            <Badge className={["rounded-full", statusMeta[person.status]].join(" ")}>
                              {person.status}
                            </Badge>
                            <p className="text-sm text-slate-500">Owner: {person.owner}</p>
                          </div>
                          <div className="text-left lg:text-right">
                            <p className="text-lg font-semibold text-slate-900">{currency(person.value)}</p>
                            <p className="text-sm text-slate-500">Valor potencial</p>
                          </div>
                        </div>
                      ))}
                    </CardContent>
                  </Card>

                  <Card className="border-slate-200 bg-white shadow-sm">
                    <CardHeader>
                      <CardTitle className="text-slate-900">Organizacoes</CardTitle>
                      <p className="mt-1 text-sm text-slate-500">Painel resumido de contas e saude comercial.</p>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      {crmOrganizations.map((organization) => (
                        <div key={organization.id} className="rounded-2xl border border-slate-200 p-4">
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex items-center gap-3">
                              <div className="rounded-2xl bg-slate-100 p-2.5 text-slate-600">
                                <Building2 className="h-4 w-4" />
                              </div>
                              <div>
                                <p className="font-medium text-slate-900">{organization.name}</p>
                                <p className="text-sm text-slate-500">
                                  {organization.segment} . {organization.city}
                                </p>
                              </div>
                            </div>
                            <Badge variant="outline" className="rounded-full border-slate-200 bg-white text-slate-700">
                              {organization.openDeals} negocios
                            </Badge>
                          </div>
                          <div className="mt-4 grid grid-cols-3 gap-3 text-sm">
                            <div>
                              <p className="text-slate-500">Colaboradores</p>
                              <p className="mt-1 font-medium text-slate-800">{organization.employees}</p>
                            </div>
                            <div>
                              <p className="text-slate-500">Owner</p>
                              <p className="mt-1 font-medium text-slate-800">{organization.owner}</p>
                            </div>
                            <div>
                              <p className="text-slate-500">Saude</p>
                              <p className="mt-1 font-medium text-slate-800">{organization.health}%</p>
                            </div>
                          </div>
                          <div className="mt-3 h-2 rounded-full bg-slate-100">
                            <div className="h-2 rounded-full bg-gradient-to-r from-[#2f6bff] to-[#7ec8ff]" style={{ width: `${organization.health}%` }} />
                          </div>
                        </div>
                      ))}
                    </CardContent>
                  </Card>
                </section>
              </TabsContent>

              <TabsContent value="pipeline" className="space-y-4">
                <section className="overflow-hidden rounded-[26px] border border-slate-200 bg-white shadow-sm">
                  <div className="space-y-4 p-4 lg:p-5">
                    {isEditingPipeline && showReorderNotice && (
                      <div className="flex items-start gap-3 rounded-2xl border border-blue-100 bg-blue-50 px-4 py-3 text-sm text-blue-900">
                        <Info className="mt-0.5 h-4 w-4 shrink-0" />
                        <div>
                          <p className="font-medium">Reordering stages might have unwanted effects</p>
                          <p className="mt-1 text-blue-800/80">
                            Se voce depende de estatisticas historicas, reordenar etapas pode alterar leituras antigas.
                          </p>
                        </div>
                      </div>
                    )}

                    {isEditingPipeline && (
                      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3">
                        <div className="flex items-center gap-3">
                          <label className="text-sm font-medium text-slate-700">Pipeline name</label>
                          <Input
                            value={draftPipelineName}
                            onChange={(event) => setDraftPipelineName(event.target.value)}
                            className="h-10 w-40 border-slate-200 bg-white"
                          />
                        </div>
                        <label className="ml-auto flex items-center gap-2 text-sm text-slate-600">
                          <input type="checkbox" className="h-4 w-4 rounded border-slate-300" />
                          Deal probability
                        </label>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-[#fafbfc] px-3 py-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <div className="inline-flex h-9 items-center rounded-xl border border-slate-200 bg-white p-1">
                          <button
                            type="button"
                            onClick={() => setPipelineView("pipeline")}
                            className={`inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                              pipelineView === "pipeline" ? "bg-slate-900 text-white shadow-sm" : "text-slate-600 hover:text-slate-900"
                            }`}
                          >
                            <Columns3 className="h-4 w-4" />
                            Pipeline
                          </button>
                          <button
                            type="button"
                            onClick={() => setPipelineView("forecast")}
                            className={`inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                              pipelineView === "forecast" ? "bg-slate-900 text-white shadow-sm" : "text-slate-600 hover:text-slate-900"
                            }`}
                          >
                            <CalendarClock className="h-4 w-4" />
                            Forecast
                          </button>
                        </div>
                        <Button variant="outline" size="icon" className="h-9 w-9 border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-900">
                          <BarChart3 className="h-4 w-4" />
                        </Button>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <div className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-700">
                          {pipelineName}
                        </div>
                        {isEditingPipeline ? (
                          <>
                            <Button variant="outline" className="h-9 border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-900" onClick={handleCancelPipelineEdit}>
                              Cancel
                            </Button>
                            <Button className="h-9 bg-[#2fa24f] text-white hover:bg-[#258440]" onClick={handleSavePipelineEdit}>
                              Save changes
                            </Button>
                          </>
                        ) : (
                          <Button variant="outline" className="h-9 border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-900" onClick={handleStartPipelineEdit}>
                            Edit layout
                          </Button>
                        )}
                        <Button variant="outline" className="h-9 border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-900">
                          <ListFilter className="mr-2 h-4 w-4" />
                          Filter
                        </Button>
                      </div>
                    </div>

                    {pipelineView === "pipeline" ? (
                      <div className="grid gap-2 xl:grid-cols-5">
                        {visibleStages.map((stage, index) => {
                        const deals = stage.dealStage
                          ? boardDeals.filter((deal) => deal.stage === stage.dealStage && deal.status === "open")
                          : [];
                        return (
                          <div key={stage.id} className="relative">
                            {isEditingPipeline && index > 0 && (
                              <button
                                type="button"
                                onClick={() => addDraftStage(index)}
                                    className="absolute -left-5 top-3 z-10 flex h-6 w-6 items-center justify-center rounded-full border border-slate-300 bg-white text-slate-600 shadow-sm transition hover:border-slate-400 hover:bg-slate-50 hover:text-slate-900"
                                  >
                                <Plus className="h-3.5 w-3.5" />
                              </button>
                            )}

                            <div
                              className="min-h-[520px] rounded-xl border border-slate-200 bg-[#f7f7f8]"
                              onDragOver={(event) => {
                                if (!isEditingPipeline && stage.dealStage) {
                                  event.preventDefault();
                                }
                              }}
                              onDrop={() => {
                                if (!isEditingPipeline && draggedDealId && stage.dealStage) {
                                  moveDealToStage(draggedDealId, stage.dealStage);
                                }
                              }}
                            >
                              <div className="border-b border-slate-200 bg-[#f3f3f4] px-3 py-3">
                                <div className="flex items-start justify-between gap-2">
                                  <div>
                                    <p className="text-[13px] font-semibold text-slate-900">{stage.name}</p>
                                    <p className="text-[11px] text-slate-500">
                                      {isEditingPipeline ? `${stage.probability}% . ` : ""}
                                      {deals.length} deal . {currency(deals.reduce((sum, deal) => sum + deal.value, 0))}
                                    </p>
                                  </div>
                                  {isEditingPipeline && <GripVertical className="h-4 w-4 text-slate-400" />}
                                </div>
                              </div>

                              {isEditingPipeline ? (
                                <div className="space-y-4 p-3">
                                  <div className="space-y-2">
                                    <label className="text-sm font-medium text-slate-700">Name</label>
                                    <Input
                                      value={stage.name}
                                      onChange={(event) => updateDraftStage(stage.id, "name", event.target.value)}
                                    className="border-slate-200 bg-white text-slate-900"
                                  />
                                </div>
                                  <div className="space-y-2">
                                    <label className="text-sm font-medium text-slate-700">Probability</label>
                                    <Input
                                      type="number"
                                      value={stage.probability}
                                      onChange={(event) => updateDraftStage(stage.id, "probability", Number(event.target.value))}
                                    className="border-slate-200 bg-white text-slate-900"
                                  />
                                </div>
                                  <label className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700">
                                    <span>Rotting in days</span>
                                    <input
                                      type="checkbox"
                                      checked={stage.rotting}
                                      onChange={(event) => updateDraftStage(stage.id, "rotting", event.target.checked)}
                                    className="h-4 w-4 rounded border-slate-300 text-blue-600"
                                  />
                                </label>
                                <div className="flex items-center gap-2 pt-2">
                                  <Button
                                    variant="outline"
                                    size="icon"
                                    className="h-9 w-9 border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-900"
                                    onClick={() => moveDraftStage(index, -1)}
                                    disabled={index === 0}
                                  >
                                      <ChevronLeft className="h-4 w-4" />
                                    </Button>
                                  <Button
                                    variant="outline"
                                    size="icon"
                                    className="h-9 w-9 border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-900"
                                    onClick={() => moveDraftStage(index, 1)}
                                    disabled={index === visibleStages.length - 1}
                                  >
                                      <ChevronRight className="h-4 w-4" />
                                    </Button>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => deleteDraftStage(stage.id)}
                                    className="mt-24 flex items-center gap-2 text-sm font-medium text-slate-500 transition hover:text-rose-600"
                                  >
                                    <Trash2 className="h-4 w-4" />
                                    Delete Stage
                                  </button>
                                </div>
                              ) : (
                                <div className="space-y-2 p-2">
                                  {deals.map((deal) => (
                                    <button
                                      type="button"
                                      key={deal.id}
                                      draggable={!isEditingPipeline}
                                      onDragStart={() => setDraggedDealId(deal.id)}
                                      onDragEnd={() => setDraggedDealId(null)}
                                      onClick={() => {
                                        setSelectedDealId(deal.id);
                                        navigate(`/deals/${deal.id}`);
                                      }}
                                      className={`w-full rounded-2xl border bg-white p-3 text-left shadow-sm transition ${
                                        selectedDealId === deal.id ? "border-blue-500 ring-2 ring-blue-100" : "border-slate-200 hover:border-slate-300"
                                      }`}
                                    >
                                      <div className="flex items-start justify-between gap-2">
                                        <div>
                                          <p className="line-clamp-2 text-[13px] font-semibold leading-5 text-slate-900">{deal.title}</p>
                                          <p className="mt-0.5 line-clamp-1 text-xs text-slate-500">{deal.company}</p>
                                        </div>
                                        <div className="mt-1 h-2 w-2 rounded-full bg-amber-400" />
                                      </div>
                                      <div className="mt-1 text-xs text-slate-500">{deal.contact}</div>
                                      <div className="mt-2 flex items-center gap-2 text-xs text-slate-700">
                                        <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-slate-100 text-[10px]">$</span>
                                        <span className="font-medium">{currency(deal.value)}</span>
                                      </div>
                                      <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500">
                                        <span>{deal.owner}</span>
                                        <span>{deal.products[0]}</span>
                                      </div>
                                    </button>
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>
                        );
                        })}
                      </div>
                    ) : (
                      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                        <div className="grid grid-cols-4 border-b border-slate-200 bg-[#f7f7f8]">
                          {forecastBuckets.map((bucket) => (
                            <div key={bucket.key} className="min-h-[86px] border-r border-slate-200 px-3 py-2 last:border-r-0">
                              <div className="flex items-start justify-between gap-3">
                                <div>
                                  <p className="text-[13px] font-semibold text-slate-900">{bucket.label}</p>
                                  <p className="mt-1 text-[11px] text-slate-500">
                                    {bucket.deals.length} deals
                                  </p>
                                </div>
                                <div className="text-right text-[11px] text-slate-500">
                                  <p>{currency(bucket.deals.reduce((sum, deal) => sum + deal.value, 0))}</p>
                                  <p className="text-emerald-600">+{currency(Math.round(bucket.deals.reduce((sum, deal) => sum + deal.value, 0) * 0.08))}</p>
                                </div>
                              </div>

                              <div className="mt-3 space-y-2">
                                {bucket.deals.map((deal) => (
                                  <button
                                    key={deal.id}
                                    type="button"
                                    onClick={() => navigate(`/deals/${deal.id}`)}
                                    className="w-full rounded border border-slate-200 bg-white p-2 text-left shadow-sm transition hover:border-slate-300"
                                  >
                                    <p className="line-clamp-2 text-[13px] font-semibold text-slate-900">{deal.title}</p>
                                    <p className="mt-0.5 line-clamp-1 text-xs text-slate-500">{deal.company}, {deal.contact}</p>
                                    <div className="mt-2 h-[3px] rounded-full bg-emerald-500/70" />
                                    <div className="mt-2 flex items-center gap-2 text-xs text-slate-700">
                                      <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-slate-100 text-[10px]">$</span>
                                      <span className="font-medium">{currency(deal.value)}</span>
                                    </div>
                                  </button>
                                ))}
                              </div>
                            </div>
                          ))}
                        </div>
                        <div className="min-h-[420px] bg-[#fbfbfc]" />
                      </div>
                    )}

                    {isEditingPipeline && (
                      <div className="flex justify-end">
                        <Button variant="outline" className="border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-900" onClick={() => addDraftStage()}>
                          <Plus className="mr-2 h-4 w-4" />
                          New stage
                        </Button>
                      </div>
                    )}
                  </div>
                </section>

                {selectedDeal && !isEditingPipeline && (
                  <div className="sticky bottom-20 z-20 rounded-2xl border border-slate-200 bg-white p-3 shadow-xl md:bottom-6">
                    <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                      <div className="min-w-0">
                        <p className="truncate font-medium text-slate-900">{selectedDeal.title}</p>
                        <p className="text-sm text-slate-500">{selectedDeal.company}</p>
                      </div>
                  <div className="flex flex-wrap gap-2">
                        <Button variant="outline" className="border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-900" onClick={() => setSelectedDealId(null)}>
                          Fechar
                        </Button>
                        <Button variant="outline" className="border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-900" onClick={() => navigate(`/deals/${selectedDeal.id}`)}>
                          Detalhar
                        </Button>
                        <Select value={selectedDeal.stage} onValueChange={(value) => moveDealToStage(selectedDeal.id, value as CRMDeal["stage"])}>
                          <SelectTrigger className="w-[210px] border-slate-200 bg-white text-slate-700">
                            <SelectValue placeholder="Mover etapa" />
                          </SelectTrigger>
                          <SelectContent>
                            {Object.entries(crmStageLabels).map(([key, label]) => (
                              <SelectItem key={key} value={key}>
                                {label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <Button variant="outline" className="border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100" onClick={() => updateDealStatus(selectedDeal.id, "lost")}>
                          Lost
                        </Button>
                        <Button className="bg-[#2fa24f] text-white hover:bg-[#258440]" onClick={() => updateDealStatus(selectedDeal.id, "won")}>
                          Won
                        </Button>
                      </div>
                    </div>
                  </div>
                )}
              </TabsContent>

              <TabsContent value="inbox" className="space-y-6">
                <section className="grid gap-6 xl:grid-cols-[0.8fr_1.2fr_0.7fr]">
                  <Card className="border-slate-200 bg-white shadow-sm">
                    <CardHeader>
                      <CardTitle className="text-slate-900">Caixa de entrada</CardTitle>
                      <p className="mt-1 text-sm text-slate-500">Leads em tempo real vindos do site e canais sociais.</p>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      {crmLeadMessages.map((lead) => (
                        <div key={lead.id} className="rounded-2xl border border-slate-200 p-4">
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <p className="font-medium text-slate-900">{lead.lead}</p>
                              <p className="text-sm text-slate-500">{lead.company}</p>
                            </div>
                            <Badge className={["rounded-full", leadStatusMeta[lead.status]].join(" ")}>
                              {lead.status.replace("_", " ")}
                            </Badge>
                          </div>
                          <div className="mt-3 flex items-center gap-2 text-xs text-slate-500">
                            <Badge variant="outline" className="rounded-full border-slate-200 bg-white text-slate-700">
                              {channelMeta[lead.channel]}
                            </Badge>
                            <span>{lead.updatedAt}</span>
                          </div>
                          <p className="mt-3 text-sm leading-6 text-slate-600">{lead.lastMessage}</p>
                        </div>
                      ))}
                    </CardContent>
                  </Card>

                  <Card className="border-slate-200 bg-white shadow-sm">
                    <CardHeader className="flex flex-row items-center justify-between">
                      <div>
                        <CardTitle className="text-slate-900">Conversa ativa</CardTitle>
                        <p className="mt-1 text-sm text-slate-500">Layout inspirado no live chat e chatbot vistos no PDF.</p>
                      </div>
                      <Badge className="rounded-full bg-emerald-50 text-emerald-700 hover:bg-emerald-50">
                        online
                      </Badge>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="flex justify-start">
                        <div className="max-w-[80%] rounded-2xl rounded-bl-md bg-slate-100 px-4 py-3 text-sm text-slate-700">
                          Quero entender como funciona o beneficio para 85 colaboradores.
                        </div>
                      </div>
                      <div className="flex justify-end">
                        <div className="max-w-[80%] rounded-2xl rounded-br-md bg-[#2f6bff] px-4 py-3 text-sm text-white">
                          Perfeito. Posso montar um desenho inicial por faixa de vidas e opcional de telemedicina.
                        </div>
                      </div>
                      <div className="flex justify-start">
                        <div className="max-w-[80%] rounded-2xl rounded-bl-md bg-slate-100 px-4 py-3 text-sm text-slate-700">
                          Tem como agendar uma reuniao ainda esta semana?
                        </div>
                      </div>
                      <div className="rounded-2xl border border-dashed border-slate-300 p-4">
                        <p className="text-sm font-medium text-slate-800">Playbook sugerido</p>
                        <p className="mt-1 text-sm text-slate-500">
                          Qualificar quantidade de vidas, operadora atual e data ideal de implantacao.
                        </p>
                        <Button className="mt-3 bg-[#2f6bff] hover:bg-[#2555cf]">Responder com template</Button>
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="border-slate-200 bg-white shadow-sm">
                    <CardHeader>
                      <CardTitle className="text-slate-900">Detalhes do lead</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="rounded-2xl bg-slate-50 p-4">
                        <p className="text-sm text-slate-500">Responsavel</p>
                        <p className="mt-1 font-medium text-slate-900">Alex Silva</p>
                      </div>
                      <div className="rounded-2xl bg-slate-50 p-4">
                        <p className="text-sm text-slate-500">Origem</p>
                        <p className="mt-1 font-medium text-slate-900">Website + chatbot</p>
                      </div>
                      <div className="rounded-2xl bg-slate-50 p-4">
                        <p className="text-sm text-slate-500">Acao recomendada</p>
                        <p className="mt-1 font-medium text-slate-900">Criar negocio e agendar reuniao</p>
                      </div>
                    </CardContent>
                  </Card>
                </section>
              </TabsContent>

              <TabsContent value="agenda" className="space-y-6">
                <section className="grid gap-6 xl:grid-cols-[0.8fr_1.2fr]">
                  <Card className="border-slate-200 bg-white shadow-sm">
                    <CardHeader className="flex flex-row items-center justify-between">
                      <div>
                        <CardTitle className="text-slate-900">Agenda comercial</CardTitle>
                        <p className="mt-1 text-sm text-slate-500">Visao de atividades no estilo schedule activity do Pipedrive.</p>
                      </div>
                      <Button className="bg-[#2f6bff] hover:bg-[#2555cf]">
                        <Plus className="mr-2 h-4 w-4" />
                        Agendar
                      </Button>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      {crmActivities.map((activity) => {
                        const meta = activityMeta[activity.type];
                        const Icon = meta.icon;
                        return (
                          <div key={activity.id} className="rounded-2xl border border-slate-200 p-4">
                            <div className="flex items-start justify-between gap-3">
                              <div className="flex items-center gap-3">
                                <div className={`rounded-2xl p-2.5 ${meta.tone}`}>
                                  <Icon className="h-4 w-4" />
                                </div>
                                <div>
                                  <p className="font-medium text-slate-900">{activity.title}</p>
                                  <p className="text-sm text-slate-500">
                                    {activity.contact} . {activity.company}
                                  </p>
                                </div>
                              </div>
                              <Badge variant="outline" className="rounded-full border-slate-200 bg-white text-slate-700">
                                {meta.label}
                              </Badge>
                            </div>
                            <div className="mt-4 flex items-center justify-between text-sm text-slate-500">
                              <span>{activity.when}</span>
                              <span>{activity.owner}</span>
                            </div>
                          </div>
                        );
                      })}
                    </CardContent>
                  </Card>

                  <Card className="border-slate-200 bg-white shadow-sm">
                    <CardHeader>
                      <CardTitle className="text-slate-900">Planejador diario</CardTitle>
                      <p className="mt-1 text-sm text-slate-500">Blocos para calls, reunioes e follow-ups do time comercial.</p>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {[
                        { hour: "09:00", item: "Follow-up Sape Tecnologia", owner: "Rebeca" },
                        { hour: "10:30", item: "Call de qualificacao Minas Telecom", owner: "Alex" },
                        { hour: "14:00", item: "Reuniao de proposta Tem Saude", owner: "Alex" },
                        { hour: "16:00", item: "Revisao comercial Nordeste Motos", owner: "Barbara" }
                      ].map((slot) => (
                        <div key={slot.hour} className="grid items-center gap-3 rounded-2xl border border-slate-200 p-4 md:grid-cols-[0.2fr_1fr_0.2fr]">
                          <div className="text-sm font-semibold text-slate-900">{slot.hour}</div>
                          <div className="rounded-2xl bg-slate-50 px-4 py-3 text-sm text-slate-700">{slot.item}</div>
                          <div className="text-sm text-slate-500">{slot.owner}</div>
                        </div>
                      ))}

                      <div className="rounded-3xl border border-dashed border-slate-300 bg-slate-50 p-5">
                        <p className="flex items-center gap-2 font-medium text-slate-900">
                          <Activity className="h-4 w-4 text-blue-600" />
                          Regras recomendadas
                        </p>
                        <ul className="mt-3 space-y-2 text-sm text-slate-600">
                          <li>Priorizar negocios acima de R$ 10 mil nas primeiras 2 horas do dia.</li>
                          <li>Transformar leads qualificados em negocio em menos de 30 minutos.</li>
                          <li>Encerrar o dia com proximo passo registrado em cada card.</li>
                        </ul>
                      </div>
                    </CardContent>
                  </Card>
                </section>
              </TabsContent>
            </Tabs>
          </div>
        </main>

        <MobileBottomNav />
      </div>

      <Sheet open={Boolean(detailDeal)} onOpenChange={(open) => !open && setDetailDealId(null)}>
        <SheetContent className="w-[860px] max-w-[95vw] overflow-y-auto bg-[#f8f9fb] p-0 text-slate-800 sm:max-w-[95vw]">
          {detailDeal && (
            <div className="flex h-full flex-col">
              <SheetHeader className="border-b border-slate-200 bg-white px-6 py-5 text-left">
                <div className="space-y-4">
                  <div className="flex items-center gap-2 text-sm text-slate-500">
                    <span>Deals</span>
                    <span>&gt;</span>
                    <span className="text-blue-600">{crmStageLabels[detailDeal.stage]}</span>
                  </div>

                  <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                    <div className="min-w-0">
                      <SheetTitle className="truncate text-2xl font-semibold text-slate-900">{detailDeal.title}</SheetTitle>
                      <p className="mt-2 text-sm text-slate-500">
                        {detailDeal.company} . {detailDeal.contact}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="rounded-full border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700">
                        {detailDeal.owner}
                      </div>
                      <div className="rounded-full border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700">
                        1 follower
                      </div>
                      <Button variant="outline" className="border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-900" onClick={() => updateDealStatus(detailDeal.id, "won")}>
                        Won
                      </Button>
                      <Button variant="outline" className="border-slate-200 bg-white text-rose-700 hover:bg-rose-50 hover:text-rose-800" onClick={() => updateDealStatus(detailDeal.id, "lost")}>
                        Lost
                      </Button>
                    </div>
                  </div>

                  <div className="grid gap-2 md:grid-cols-5">
                    {pipelineConfig.map((stage, index) => {
                      const active = detailDeal.stage === stage.dealStage;
                      return (
                        <div key={stage.id} className="space-y-1">
                          <div className={`h-4 rounded-full ${active || index < pipelineConfig.findIndex((item) => item.dealStage === detailDeal.stage) ? "bg-[#2f9e44]" : "bg-slate-200"}`} />
                          <div className="flex items-center justify-between text-[11px] text-slate-500">
                            <span>{stage.name}</span>
                            <span>{active ? "0 days" : ""}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </SheetHeader>

              <div className="grid flex-1 gap-0 lg:grid-cols-[300px_1fr]">
                <aside className="border-r border-slate-200 bg-white">
                  <div className="border-b border-slate-200 px-5 py-4">
                    <div className="flex items-center justify-between">
                      <p className="text-base font-semibold text-slate-900">Summary</p>
                      <button type="button" className="text-slate-400">...</button>
                    </div>
                    <div className="mt-4 space-y-4 text-sm">
                      <div className="flex items-center gap-2">
                        <Badge className="border-emerald-200 bg-emerald-50 text-emerald-700">Scores</Badge>
                      </div>
                      <div className="text-2xl font-semibold text-slate-900">{currency(detailDeal.value)}</div>
                      <div className="text-xs text-slate-500">ACV: R$ 28,80  ARR: R$ 0  MRR: R$ 0</div>
                      <div className="space-y-3">
                        <Input value={detailDeal.company} onChange={(event) => updateDealField(detailDeal.id, "company", event.target.value)} className="border-slate-200 bg-white text-slate-900" />
                        <Input value={detailDeal.contact} onChange={(event) => updateDealField(detailDeal.id, "contact", event.target.value)} className="border-slate-200 bg-white text-slate-900" />
                        <Select value={detailDeal.owner} onValueChange={(value) => updateDealField(detailDeal.id, "owner", value)}>
                          <SelectTrigger className="border-slate-200 bg-white text-slate-900">
                            <SelectValue placeholder="Responsável" />
                          </SelectTrigger>
                          <SelectContent>
                            {crmOwners.map((owner) => (
                              <SelectItem key={owner.id} value={owner.name}>
                                {owner.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2 text-slate-600">
                        <div>
                          <button type="button" className="text-blue-600 hover:text-blue-800" onClick={() => setIsAddLabelOpen((value) => !value)}>
                            Add labels
                          </button>
                          {isAddLabelOpen && (
                            <div className="mt-2 flex gap-2">
                              <Input value={labelDraft} onChange={(event) => setLabelDraft(event.target.value)} placeholder="Novo label" className="border-slate-200 bg-white text-slate-900" />
                              <Button className="bg-[#2f6bff] text-white hover:bg-[#2555cf]" onClick={addDealLabel}>Adicionar</Button>
                            </div>
                          )}
                          {detailDeal.labels.length > 0 && (
                            <div className="mt-2 flex flex-wrap gap-2">
                              {detailDeal.labels.map((label) => (
                                <button key={label} type="button" onClick={() => removeDealLabel(label)} className="rounded-full border border-slate-200 bg-slate-50 px-2 py-1 text-xs text-slate-700 hover:bg-slate-100">
                                  {label} x
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                        <div>
                          <Input type="date" value={detailDeal.closeDate} onChange={(event) => updateDealField(detailDeal.id, "closeDate", event.target.value)} className="border-slate-200 bg-white text-slate-900" />
                        </div>
                        <div>
                          <button type="button" className="text-blue-600 hover:text-blue-800" onClick={() => setIsAddSequenceOpen((value) => !value)}>
                            Add sequence
                          </button>
                          {isAddSequenceOpen && (
                            <div className="mt-2">
                              <Input value={detailDeal.sequence} onChange={(event) => updateDealField(detailDeal.id, "sequence", event.target.value)} placeholder="SequÃƒÂªncia comercial" className="border-slate-200 bg-white text-slate-900" />
                            </div>
                          )}
                          {detailDeal.sequence && <div className="mt-2 text-sm text-slate-700">{detailDeal.sequence}</div>}
                        </div>
                      </div>
                    </div>
                  </div>

                  {[
                    { key: "details", title: "Details", content: <Input value={String(detailDeal.value)} onChange={(event) => updateDealField(detailDeal.id, "value", Number(event.target.value))} className="mt-3 border-slate-200 bg-white text-slate-900" /> },
                    { title: "Source", content: <div className="mt-3 text-sm text-slate-600">Website form, outbound SDR e indicaÃƒÂ§ÃƒÂ£o interna.</div> },
                    { title: "Person", content: <Input value={detailDeal.contact} onChange={(event) => updateDealField(detailDeal.id, "contact", event.target.value)} className="mt-3 border-slate-200 bg-white text-slate-900" /> },
                    { title: "Organization", content: <Input value={detailDeal.company} onChange={(event) => updateDealField(detailDeal.id, "company", event.target.value)} className="mt-3 border-slate-200 bg-white text-slate-900" /> },
                    { title: "Products", content: <div className="mt-3 flex flex-wrap gap-2">{detailDeal.products.map((product) => <Badge key={product} variant="outline" className="border-slate-200 bg-slate-50 text-slate-700">{product}</Badge>)}</div> },
                    { title: "Overview", content: <Textarea value={detailDeal.notes} onChange={(event) => updateDealField(detailDeal.id, "notes", event.target.value)} className="mt-3 min-h-[110px] border-slate-200 bg-white text-slate-900" /> }
                  ].map((section) => (
                    <div key={section.title} className="border-b border-slate-200 px-5 py-4">
                      <div className="flex items-center justify-between">
                        <p className="font-medium text-slate-900">{section.title}</p>
                        <span className="text-slate-400">Ã¢Å’â€ž</span>
                      </div>
                      {section.content}
                    </div>
                  ))}
                  <div className="border-t border-slate-200 px-5 py-4">
                    <p className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">Campos Funcionais</p>
                    {[
                      { key: "details", title: "Details" },
                      { key: "source", title: "Source" },
                      { key: "person", title: "Person" },
                      { key: "organization", title: "Organization" },
                      { key: "products", title: "Products" },
                      { key: "overview", title: "Overview" }
                    ].map((section) => (
                      <div key={`functional-${section.key}`} className="mb-3 rounded-xl border border-slate-200 bg-slate-50 px-3 py-3">
                        <button type="button" className="flex w-full items-center justify-between" onClick={() => toggleDetailSection(section.key)}>
                          <p className="font-medium text-slate-900">{section.title}</p>
                          {detailSections[section.key] ? <ChevronUp className="h-4 w-4 text-slate-400" /> : <ChevronDown className="h-4 w-4 text-slate-400" />}
                        </button>

                        {detailSections[section.key] && section.key === "details" && (
                          <Input value={String(detailDeal.value)} onChange={(event) => updateDealField(detailDeal.id, "value", Number(event.target.value))} className="mt-3 border-slate-200 bg-white text-slate-900" />
                        )}
                        {detailSections[section.key] && section.key === "source" && (
                          <Textarea value={detailDeal.sourceDetails} onChange={(event) => updateDealField(detailDeal.id, "sourceDetails", event.target.value)} className="mt-3 min-h-[90px] border-slate-200 bg-white text-slate-900" />
                        )}
                        {detailSections[section.key] && section.key === "person" && (
                          <Input value={detailDeal.contact} onChange={(event) => updateDealField(detailDeal.id, "contact", event.target.value)} className="mt-3 border-slate-200 bg-white text-slate-900" />
                        )}
                        {detailSections[section.key] && section.key === "organization" && (
                          <Input value={detailDeal.company} onChange={(event) => updateDealField(detailDeal.id, "company", event.target.value)} className="mt-3 border-slate-200 bg-white text-slate-900" />
                        )}
                        {detailSections[section.key] && section.key === "products" && (
                          <div className="mt-3 space-y-2">
                            {detailDeal.products.map((product, index) => (
                              <Input
                                key={`${product}-${index}`}
                                value={product}
                                onChange={(event) => {
                                  const next = [...detailDeal.products];
                                  next[index] = event.target.value;
                                  updateDealField(detailDeal.id, "products", next);
                                }}
                                className="border-slate-200 bg-white text-slate-900"
                              />
                            ))}
                            <Button variant="outline" className="border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-900" onClick={() => updateDealField(detailDeal.id, "products", [...detailDeal.products, "Novo produto"])}>
                              <Plus className="mr-2 h-4 w-4" />
                              Adicionar produto
                            </Button>
                          </div>
                        )}
                        {detailSections[section.key] && section.key === "overview" && (
                          <Textarea value={detailDeal.notes} onChange={(event) => updateDealField(detailDeal.id, "notes", event.target.value)} className="mt-3 min-h-[110px] border-slate-200 bg-white text-slate-900" />
                        )}
                      </div>
                    ))}
                  </div>
                </aside>

                <section className="p-5">
                  <div className="rounded-2xl border border-slate-200 bg-white">
                    <div className="border-b border-slate-200 px-4 py-3">
                      <div className="flex flex-wrap gap-4 text-sm font-medium text-slate-600">
                        <span className="border-b-2 border-blue-600 pb-2 text-blue-600">Activity</span>
                        <span>Notes</span>
                        <span>Call</span>
                        <span>Email</span>
                        <span>Files</span>
                        <span>Documents</span>
                        <span>Invoice</span>
                      </div>
                    </div>

                    <div className="border-b border-slate-200 px-4 py-3">
                      <Input
                        value={detailDeal.nextStep}
                        onChange={(event) => updateDealField(detailDeal.id, "nextStep", event.target.value)}
                        placeholder="Click here to add an activity..."
                        className="border-slate-200 bg-slate-50 text-slate-900"
                      />
                    </div>

                    <div className="p-4">
                      <div className="flex items-center justify-between">
                        <p className="text-base font-semibold text-slate-900">Focus</p>
                        <label className="flex items-center gap-2 text-sm text-slate-500">
                          <input type="checkbox" className="h-4 w-4 rounded border-slate-300 text-blue-600" />
                          Expand all items
                        </label>
                      </div>

                      <div className="mt-4 rounded-2xl border border-dashed border-slate-300 p-10 text-center">
                        <p className="text-sm text-slate-500">No focus items yet</p>
                        <p className="mt-2 text-sm text-slate-400">Scheduled activities, pinned notes, email drafts and scheduled emails will appear here.</p>
                        <Button className="mt-4 bg-[#2f6bff] text-white hover:bg-[#2555cf]">Schedule an activity</Button>
                      </div>

                      <div className="mt-8">
                        <div className="mb-4 flex items-center justify-between">
                          <p className="text-base font-semibold text-slate-900">History</p>
                          <div className="flex flex-wrap gap-3 text-xs font-medium text-slate-500">
                            <span className="rounded bg-blue-50 px-2 py-1 text-blue-700">All</span>
                            <span>Activities (1)</span>
                            <span>Notes (1)</span>
                            <span>Emails</span>
                            <span>Files</span>
                            <span>Documents</span>
                            <span>Changelog</span>
                          </div>
                        </div>

                        <div className="space-y-4">
                          {detailDeal.history.map((entry, index) => (
                            <div key={`${entry}-${index}`} className="flex gap-4">
                              <div className="flex flex-col items-center">
                                <div className="mt-1 h-3 w-3 rounded-full border-2 border-slate-300 bg-white" />
                                {index < detailDeal.history.length - 1 && <div className="mt-2 h-full w-px bg-slate-200" />}
                              </div>
                              <div className="rounded-xl bg-slate-50 p-3 text-sm text-slate-700">
                                <p className="font-medium text-slate-900">{entry}</p>
                                <p className="mt-1 text-xs text-slate-500">Hoje . Alex Smith (Web App)</p>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                </section>
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>

      <Dialog open={isNewDealOpen} onOpenChange={setIsNewDealOpen}>
        <DialogContent className="border-slate-200 bg-white text-slate-900">
          <DialogHeader>
            <DialogTitle className="text-slate-900">Criar novo negócio</DialogTitle>
          </DialogHeader>

          <div className="grid gap-4">
            <Input
              value={newDeal.title}
              onChange={(event) => setNewDeal((current) => ({ ...current, title: event.target.value }))}
              placeholder="Nome da negociacao"
              className="border-slate-200 bg-white text-slate-900"
            />
            <Input
              value={newDeal.company}
              onChange={(event) => setNewDeal((current) => ({ ...current, company: event.target.value }))}
              placeholder="Empresa"
              className="border-slate-200 bg-white text-slate-900"
            />
            <Input
              value={newDeal.contact}
              onChange={(event) => setNewDeal((current) => ({ ...current, contact: event.target.value }))}
              placeholder="Contato"
              className="border-slate-200 bg-white text-slate-900"
            />
            <Input
              value={newDeal.owner}
              onChange={(event) => setNewDeal((current) => ({ ...current, owner: event.target.value }))}
              placeholder="Responsável"
              className="border-slate-200 bg-white text-slate-900"
            />
            <Input
              value={newDeal.value}
              onChange={(event) => setNewDeal((current) => ({ ...current, value: event.target.value }))}
              placeholder="Valor"
              className="border-slate-200 bg-white text-slate-900"
            />
            <Select value={newDeal.stage} onValueChange={(value) => setNewDeal((current) => ({ ...current, stage: value as CRMDeal["stage"] }))}>
              <SelectTrigger className="border-slate-200 bg-white text-slate-900">
                <SelectValue placeholder="Etapa" />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(crmStageLabels).map(([key, label]) => (
                  <SelectItem key={key} value={key}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <DialogFooter>
            <Button variant="outline" className="border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-900" onClick={() => setIsNewDealOpen(false)}>
              Cancelar
            </Button>
            <Button className="bg-[#2fa24f] text-white hover:bg-[#258440]" onClick={createDeal}>
              Criar negócio
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
