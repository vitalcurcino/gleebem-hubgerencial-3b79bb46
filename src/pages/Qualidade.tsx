import { useState, useEffect } from "react";
import { DashboardSidebar } from "@/components/DashboardSidebar";
import { Header } from "@/components/Header";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { QualidadeLancamentos } from "@/components/qualidade/QualidadeLancamentos";
import { QualidadeIndicadores } from "@/components/qualidade/QualidadeIndicadores";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";

export default function Qualidade() {
  const navigate = useNavigate();

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session) navigate("/auth");
    });
  }, [navigate]);

  return (
    <div className="flex min-h-screen bg-background">
      <DashboardSidebar />
      <div className="flex-1 flex flex-col">
        <Header />
        <main className="flex-1 p-4 md:p-6 space-y-6">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Qualidade</h1>
            <p className="text-muted-foreground text-sm">Gestão de indicadores e lançamento de resultados</p>
          </div>

          <Tabs defaultValue="lancamentos" className="space-y-4">
            <TabsList>
              <TabsTrigger value="lancamentos">Lançamentos</TabsTrigger>
              <TabsTrigger value="indicadores">Indicadores</TabsTrigger>
            </TabsList>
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
