import { PlanoNavbar } from "../components/assinaturas/PlanoNavbar";
import { PlanoHero } from "../components/assinaturas/PlanoHero";
import { PlanoBeneficios } from "../components/assinaturas/PlanoBeneficios";
import { PlanoQuandoUsar } from "../components/assinaturas/PlanoQuandoUsar";
import { PlanoComoFunciona } from "../components/assinaturas/PlanoComoFunciona";
import { PlanoCards } from "../components/assinaturas/PlanoCards";
import { PlanoEmpresas } from "../components/assinaturas/PlanoEmpresas";
import { PlanoFooter } from "../components/assinaturas/PlanoFooter";

export default function Planos() {
  return (
    <div className="min-h-screen bg-white text-foreground scroll-smooth">
      <PlanoNavbar />
      <PlanoHero />
      <PlanoBeneficios />
      <PlanoQuandoUsar />
      <PlanoComoFunciona />
      <PlanoCards />
      <PlanoEmpresas />
      <PlanoFooter />
    </div>
  );
}
