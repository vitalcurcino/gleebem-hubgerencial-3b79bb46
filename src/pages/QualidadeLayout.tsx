import { useEffect } from "react";
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  AlertOctagon,
  ArrowRight,
  BarChart3,
  ClipboardCheck,
  ClipboardList,
  FileSearch,
  LineChart,
  ListChecks,
  Settings,
  ShieldCheck,
  Target,
} from "lucide-react";

import { DashboardSidebar } from "../components/DashboardSidebar";
import { Header } from "../components/Header";
import { Card, CardContent } from "../components/ui/card";
import { supabase } from "../integrations/supabase/client";
import { cn } from "../lib/utils";

const subNavItems = [
  {
    label: "Visao Geral",
    path: "/qualidade/visao-geral",
    icon: BarChart3,
    description: "Resumo executivo da operacao, performance consolidada e prioridades do periodo.",
  },
  {
    label: "Indicadores",
    path: "/qualidade/indicadores",
    icon: ListChecks,
    description: "Cadastro, acompanhamento e leitura rapida dos indicadores monitorados.",
  },
  {
    label: "Graficos",
    path: "/qualidade/graficos",
    icon: LineChart,
    description: "Visualizacoes comparativas para leitura de tendencia e evolucao.",
  },
  {
    label: "Detalhes",
    path: "/qualidade/detalhes",
    icon: FileSearch,
    description: "Analise aprofundada por indicador, com contexto e historico de resultado.",
  },
  {
    label: "Lancamentos",
    path: "/qualidade/lancamentos",
    icon: ClipboardList,
    description: "Registro operacional das medicoes e controle das movimentacoes lancadas.",
  },
  {
    label: "NCs",
    path: "/qualidade/nao-conformidades",
    icon: AlertOctagon,
    description: "Gestao de nao conformidades, tratativas e criticidade dos desvios.",
  },
  {
    label: "Planos de Acao",
    path: "/qualidade/planos-de-acao",
    icon: Target,
    description: "Acompanhamento estruturado das acoes corretivas e preventivas.",
  },
  {
    label: "Auditorias",
    path: "/qualidade/auditorias",
    icon: ClipboardCheck,
    description: "Planejamento, execucao e rastreabilidade das auditorias realizadas.",
  },
  {
    label: "Configuracoes",
    path: "/qualidade/configuracoes",
    icon: Settings,
    description: "Parametros da area, responsaveis, regras e estrutura do modulo.",
  },
];

export default function QualidadeLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const isHubRoute = location.pathname === "/qualidade";
  const currentModule =
    subNavItems.find((item) => location.pathname === item.path) ??
    subNavItems.find((item) => location.pathname.startsWith(`${item.path}/`)) ??
    null;

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session) navigate("/auth");
    });
  }, [navigate]);

  return (
    <div className="flex min-h-screen bg-[#f6f7f9] dark:bg-slate-950">
      <DashboardSidebar />
      <div className="flex flex-1 flex-col">
        <Header />
        <main className="flex-1 space-y-4 overflow-y-auto p-3 pb-20 md:space-y-5 md:p-6 md:pb-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-50 dark:bg-emerald-500/20 md:h-10 md:w-10">
              <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400 md:h-5 md:w-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-foreground md:text-2xl">Qualidade</h1>
              <p className="hidden text-xs text-muted-foreground sm:block md:text-sm">
                Gestao de indicadores, conformidade e performance da operacao
              </p>
            </div>
          </div>

          {isHubRoute ? (
            <section className="rounded-2xl border border-border/60 bg-gradient-to-br from-background via-background to-emerald-50/60 p-4 shadow-sm md:p-6">
              <div className="flex flex-col gap-5">
                <div className="flex flex-col gap-3">
                  <div className="max-w-2xl space-y-2">
                    <span className="inline-flex w-fit items-center rounded-full bg-emerald-100 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                      Central de modulos
                    </span>
                    <div>
                      <h2 className="text-lg font-semibold text-foreground md:text-2xl">
                        Estrutura do modulo de Qualidade
                      </h2>
                      <p className="text-sm text-muted-foreground">
                        Escolha a frente que deseja acessar para abrir a pagina correspondente com os dados e acoes daquela area.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                  {subNavItems.map((item) => (
                    <Link key={item.path} to={item.path} className="block text-left">
                      <Card className="h-full cursor-pointer border border-border/60 bg-background/90 transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald-200 hover:shadow-md">
                        <CardContent className="flex h-full flex-col gap-4 p-4">
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                              <item.icon className="h-5 w-5" />
                            </div>

                            <span className="rounded-full bg-muted px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                              Abrir
                            </span>
                          </div>

                          <div className="space-y-2">
                            <h3 className="text-base font-semibold text-foreground">{item.label}</h3>
                            <p className="text-sm leading-6 text-muted-foreground">{item.description}</p>
                          </div>

                          <div className="mt-auto flex items-center justify-end text-sm font-medium text-emerald-700 dark:text-emerald-300">
                            <ArrowRight className="h-4 w-4" />
                          </div>
                        </CardContent>
                      </Card>
                    </Link>
                  ))}
                </div>
              </div>
            </section>
          ) : currentModule ? (
            <section className="rounded-2xl border border-border/60 bg-gradient-to-r from-background via-background to-emerald-50/50 p-4 shadow-sm md:p-5">
              <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div className="space-y-1">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                    Modulo ativo
                  </p>
                  <h2 className="text-lg font-semibold text-foreground md:text-xl">{currentModule.label}</h2>
                  <p className="max-w-2xl text-sm text-muted-foreground">{currentModule.description}</p>
                </div>

                <button
                  type="button"
                  onClick={() => navigate("/qualidade")}
                  className="inline-flex items-center gap-2 rounded-lg border border-border bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-muted"
                >
                  <span>Voltar para pagina principal</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </section>
          ) : null}

          <Outlet />
        </main>
      </div>
    </div>
  );
}
