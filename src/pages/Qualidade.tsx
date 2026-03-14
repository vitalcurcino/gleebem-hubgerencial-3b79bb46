import { useEffect } from "react";
import { DashboardSidebar } from "@/components/DashboardSidebar";
import { Header } from "@/components/Header";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { QualidadeOverview } from "@/components/qualidade/QualidadeOverview";
import { QualidadeDetalhes } from "@/components/qualidade/QualidadeDetalhes";
import { QualidadeLancamentos } from "@/components/qualidade/QualidadeLancamentos";
import { QualidadeIndicadores } from "@/components/qualidade/QualidadeIndicadores";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";
import { ShieldCheck } from "lucide-react";

export default function Qualidade() {
  const navigate = useNavigate();

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session) navigate("/auth");
    });
  }, [navigate]);

  return (
    <div className="flex min-h-screen bg-[#f6f7f9] dark:bg-slate-950">
      <DashboardSidebar />
      <div className="flex-1 flex flex-col">
        <Header />
        <main className="flex-1 overflow-y-auto p-4 md:p-6 space-y-6">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-emerald-50 dark:bg-emerald-500/20 flex items-center justify-center">
              <ShieldCheck className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-foreground">Qualidade</h1>
              <p className="text-muted-foreground text-sm">Gestão de indicadores e resultados da qualidade</p>
            </div>
          </div>

          <Tabs defaultValue="overview" className="space-y-4">
            <TabsList>
              <TabsTrigger value="overview">Visão Geral</TabsTrigger>
              <TabsTrigger value="detalhes">Detalhes</TabsTrigger>
              <TabsTrigger value="lancamentos">Lançamentos</TabsTrigger>
              <TabsTrigger value="indicadores">Indicadores</TabsTrigger>
            </TabsList>
            <TabsContent value="overview">
              <QualidadeOverview />
            </TabsContent>
            <TabsContent value="detalhes">
              <QualidadeDetalhes />
            </TabsContent>
            <TabsContent value="lancamentos">
              <QualidadeLancamentos />
            </TabsContent>
            <TabsContent value="indicadores">
              <QualidadeIndicadores />
            </TabsContent>
          </Tabs>
        </main>
      </div>
    </div>
  );
}
