import { Suspense, lazy } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AppErrorBoundary } from "./components/AppErrorBoundary";
import { Toaster } from "./components/ui/toaster";
import { Toaster as Sonner } from "./components/ui/sonner";
import { TooltipProvider } from "./components/ui/tooltip";

const Dashboard = lazy(() => import("./pages/Dashboard"));
const Auth = lazy(() => import("./pages/Auth"));
const Admin = lazy(() => import("./pages/Admin"));
const AdminRFMS = lazy(() => import("./pages/AdminRFMS"));
const AdminAssinaturas = lazy(() => import("./pages/AdminAssinaturas"));
const Register = lazy(() => import("./pages/Register"));
const Companies = lazy(() => import("./pages/Companies"));
const CISC = lazy(() => import("./pages/CISC"));
const CISCEmpresas = lazy(() => import("./pages/CISCEmpresas"));
const CISCDashboard = lazy(() => import("./pages/CISCDashboard"));
const CISCRFMS = lazy(() => import("./pages/CISCRFMS"));
const CIC = lazy(() => import("./pages/CIC"));
const CRMRouter = lazy(() => import("./crm/CRMRouter"));
const DealDetailPage = lazy(() => import("./pages/DealDetailPage"));
const FieldSettingsPage = lazy(() => import("./pages/FieldSettingsPage"));
const Marketing = lazy(() => import("./pages/Marketing"));
const Receita = lazy(() => import("./pages/Receita"));
const PDI = lazy(() => import("./pages/PDI"));
const AnaliseRFV = lazy(() => import("./pages/AnaliseRFV"));
const RelatorioSaudeList = lazy(() => import("./pages/RelatorioSaudeList"));
const RelatorioSaudeDetalhes = lazy(() => import("./pages/RelatorioSaudeDetalhes"));
const TVDashboard = lazy(() => import("./pages/TVDashboard"));
const PublicCadastroVidas = lazy(() => import("./pages/PublicCadastroVidas"));
const Planos = lazy(() => import("./pages/Planos"));
const CheckoutB2C = lazy(() => import("./pages/CheckoutB2C"));
const CheckoutB2CSuccess = lazy(() => import("./pages/CheckoutB2CSuccess"));
const CheckoutB2B = lazy(() => import("./pages/CheckoutB2B"));
const CheckoutB2BSuccess = lazy(() => import("./pages/CheckoutB2BSuccess"));
const Assinatura = lazy(() => import("./pages/Assinatura"));
const AssinaturaCancelar = lazy(() => import("./pages/AssinaturaCancelar"));
const Empresa = lazy(() => import("./pages/Empresa"));
const QualidadeLayout = lazy(() => import("./pages/QualidadeLayout"));
const PublicFormPage = lazy(() => import("./pages/PublicFormPage"));
const PartnerFormPage = lazy(() => import("./pages/PartnerFormPage"));
const PartnerLogin = lazy(() => import("./pages/PartnerLogin"));
const PartnerDashboard = lazy(() => import("./pages/PartnerDashboard"));
const NotFound = lazy(() => import("./pages/NotFound"));

const QualidadeOverview = lazy(() =>
  import("./components/qualidade/QualidadeOverview").then((module) => ({ default: module.QualidadeOverview })),
);
const QualidadeIndicadores = lazy(() =>
  import("./components/qualidade/QualidadeIndicadores").then((module) => ({ default: module.QualidadeIndicadores })),
);
const QualidadeDetalhes = lazy(() =>
  import("./components/qualidade/QualidadeDetalhes").then((module) => ({ default: module.QualidadeDetalhes })),
);
const QualidadeLancamentos = lazy(() =>
  import("./components/qualidade/QualidadeLancamentos").then((module) => ({ default: module.QualidadeLancamentos })),
);
const QualidadeGraficos = lazy(() =>
  import("./components/qualidade/QualidadeGraficos").then((module) => ({ default: module.QualidadeGraficos })),
);
const QualidadeNaoConformidades = lazy(() =>
  import("./components/qualidade/QualidadeNaoConformidades").then((module) => ({ default: module.QualidadeNaoConformidades })),
);
const QualidadePlanosAcao = lazy(() =>
  import("./components/qualidade/QualidadePlanosAcao").then((module) => ({ default: module.QualidadePlanosAcao })),
);
const QualidadeAuditorias = lazy(() =>
  import("./components/qualidade/QualidadeAuditorias").then((module) => ({ default: module.QualidadeAuditorias })),
);
const QualidadeConfiguracoes = lazy(() =>
  import("./components/qualidade/QualidadeConfiguracoes").then((module) => ({ default: module.QualidadeConfiguracoes })),
);

const queryClient = new QueryClient();

const RouteFallback = () => (
  <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
    <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600 shadow-sm">
      Carregando tela...
    </div>
  </div>
);

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AppErrorBoundary scope="rotas">
          <Suspense fallback={<RouteFallback />}>
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/auth" element={<Auth />} />
              <Route path="/admin" element={<Admin />} />
              <Route path="/admin/rfms" element={<AdminRFMS />} />
              <Route path="/admin/assinaturas/*" element={<AdminAssinaturas />} />
              <Route path="/register" element={<Register />} />
              <Route path="/companies" element={<Companies />} />
              <Route path="/cisc" element={<CISC />} />
              <Route path="/cisc/empresas" element={<CISCEmpresas />} />
              <Route path="/cisc/dashboard" element={<CISCDashboard />} />
              <Route path="/cisc/rfms" element={<CISCRFMS />} />
              <Route path="/cic" element={<CIC />} />
              <Route path="/crm/*" element={<CRMRouter />} />
              <Route
                path="/deals/:id"
                element={
                  <AppErrorBoundary scope="negocio">
                    <DealDetailPage />
                  </AppErrorBoundary>
                }
              />
              <Route path="/settings/fields" element={<Navigate to="/crm/settings/fields" replace />} />
              <Route path="/marketing" element={<Marketing />} />
              <Route path="/receita" element={<Receita />} />
              <Route path="/pdi" element={<PDI />} />
              <Route path="/analise-rfv" element={<AnaliseRFV />} />
              <Route path="/relatorio-saude" element={<RelatorioSaudeList />} />
              <Route path="/relatorio-saude/:id" element={<RelatorioSaudeDetalhes />} />
              <Route path="/dashboard" element={<TVDashboard />} />
              <Route path="/cadastro-vidas" element={<PublicCadastroVidas />} />
              <Route path="/assinatura/planos" element={<Planos />} />
              <Route path="/assinatura/b2c/checkout" element={<CheckoutB2C />} />
              <Route path="/assinatura/b2c/checkout/sucesso" element={<CheckoutB2CSuccess />} />
              <Route path="/assinatura/b2b/checkout" element={<CheckoutB2B />} />
              <Route path="/assinatura/b2b/checkout/sucesso" element={<CheckoutB2BSuccess />} />
              <Route path="/assinatura/b2c" element={<Assinatura />} />
              <Route path="/assinatura/b2c/cancelar" element={<AssinaturaCancelar />} />
              <Route path="/assinatura/b2b" element={<Empresa />} />
              <Route path="/qualidade" element={<QualidadeLayout />}>
                <Route path="visao-geral" element={<QualidadeOverview />} />
                <Route path="indicadores" element={<QualidadeIndicadores />} />
                <Route path="graficos" element={<QualidadeGraficos />} />
                <Route path="detalhes" element={<QualidadeDetalhes />} />
                <Route path="lancamentos" element={<QualidadeLancamentos />} />
                <Route path="nao-conformidades" element={<QualidadeNaoConformidades />} />
                <Route path="planos-de-acao" element={<QualidadePlanosAcao />} />
                <Route path="auditorias" element={<QualidadeAuditorias />} />
                <Route path="configuracoes" element={<QualidadeConfiguracoes />} />
              </Route>
              <Route path="/f/:slug" element={<PublicFormPage />} />
              <Route path="/pf/:slug" element={<PartnerFormPage />} />
              <Route path="/partner/login" element={<PartnerLogin />} />
              <Route path="/partner/dashboard" element={<PartnerDashboard />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </AppErrorBoundary>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
