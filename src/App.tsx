import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Index from "./pages/Index";
import Auth from "./pages/Auth";
import Admin from "./pages/Admin";
import AdminRFMS from "./pages/AdminRFMS";
import AdminAssinaturas from "./pages/AdminAssinaturas";
import Companies from "./pages/Companies";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import AnaliseRFV from "./pages/AnaliseRFV";
import CISC from "./pages/CISC";
import CISCEmpresas from "./pages/CISCEmpresas";
import CISCDashboard from "./pages/CISCDashboard";
import CISCRFMS from "./pages/CISCRFMS";
import CIC from "./pages/CIC";
import Marketing from "./pages/Marketing";
import Receita from "./pages/Receita";
import PDI from "./pages/PDI";
import RelatorioSaudeList from "./pages/RelatorioSaudeList";
import RelatorioSaudeDetalhes from "./pages/RelatorioSaudeDetalhes";
import TVDashboard from "./pages/TVDashboard";
import PublicCadastroVidas from "./pages/PublicCadastroVidas";
import PublicFormPage from "./pages/PublicFormPage";
import PartnerLogin from "./pages/PartnerLogin";
import PartnerDashboard from "./pages/PartnerDashboard";
import PartnerFormPage from "./pages/PartnerFormPage";
import Planos from "./pages/Planos";
import CheckoutB2C from "./pages/CheckoutB2C";
import CheckoutB2CSuccess from "./pages/CheckoutB2CSuccess";
import CheckoutB2B from "./pages/CheckoutB2B";
import CheckoutB2BSuccess from "./pages/CheckoutB2BSuccess";
import Assinatura from "./pages/Assinatura";
import AssinaturaCancelar from "./pages/AssinaturaCancelar";
import Empresa from "./pages/Empresa";
import QualidadeLayout from "./pages/QualidadeLayout";
import { QualidadeOverview } from "./components/qualidade/QualidadeOverview";
import { QualidadeIndicadores } from "./components/qualidade/QualidadeIndicadores";
import { QualidadeDetalhes } from "./components/qualidade/QualidadeDetalhes";
import { QualidadeLancamentos } from "./components/qualidade/QualidadeLancamentos";
import { QualidadeGraficos } from "./components/qualidade/QualidadeGraficos";
import { QualidadeNaoConformidades } from "./components/qualidade/QualidadeNaoConformidades";
import { QualidadePlanosAcao } from "./components/qualidade/QualidadePlanosAcao";
import { QualidadeAuditorias } from "./components/qualidade/QualidadeAuditorias";
import { QualidadeConfiguracoes } from "./components/qualidade/QualidadeConfiguracoes";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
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
          {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
