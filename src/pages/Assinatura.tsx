import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../integrations/supabase/client";
import { Header } from "../components/Header";
import { DashboardSidebar } from "../components/DashboardSidebar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../components/ui/tabs";
import { AssinaturaDashboard } from "../components/assinatura/AssinaturaDashboard";
import { AssinaturaPlano } from "../components/assinatura/AssinaturaPlano";
import { AssinaturaDependentes } from "../components/assinatura/AssinaturaDependentes";
import { AssinaturaPagamentos } from "../components/assinatura/AssinaturaPagamentos";
import { CreditCard, LayoutDashboard, Package, Users, Receipt } from "lucide-react";

export default function Assinatura() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("dashboard");

  useEffect(() => {
    const checkAuth = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        navigate("/auth");
        return;
      }
      setLoading(false);
    };
    checkAuth();
  }, [navigate]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen w-full overflow-hidden bg-muted/30 text-foreground">
      <DashboardSidebar />

      <div className="flex-1 flex flex-col overflow-hidden">
        <Header />

        <main className="flex-1 overflow-y-auto">
          <div className="mx-auto w-full max-w-7xl p-6 space-y-6">
            {/* Banner */}
            <div className="rounded-2xl p-8 border border-border/50" style={{ background: "linear-gradient(135deg, #DBEAFE, #EFF6FF)" }}>
              <div className="flex items-center gap-4 mb-1">
                <div className="p-3 rounded-xl bg-primary/10">
                  <CreditCard className="h-8 w-8 text-primary" />
                </div>
                <div>
                  <h1 className="text-3xl font-bold text-foreground">Assinaturas</h1>
                  <p className="text-muted-foreground mt-1">Gerencie seu plano e dependentes</p>
                </div>
              </div>
            </div>

            {/* Tabs */}
            <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
              <TabsList className="grid w-full grid-cols-4">
                <TabsTrigger value="dashboard" className="flex items-center gap-2">
                  <LayoutDashboard className="h-4 w-4" />
                  <span className="hidden sm:inline">Dashboard</span>
                </TabsTrigger>
                <TabsTrigger value="plano" className="flex items-center gap-2">
                  <Package className="h-4 w-4" />
                  <span className="hidden sm:inline">Plano</span>
                </TabsTrigger>
                <TabsTrigger value="dependentes" className="flex items-center gap-2">
                  <Users className="h-4 w-4" />
                  <span className="hidden sm:inline">Dependentes</span>
                </TabsTrigger>
                <TabsTrigger value="pagamentos" className="flex items-center gap-2">
                  <Receipt className="h-4 w-4" />
                  <span className="hidden sm:inline">Pagamentos</span>
                </TabsTrigger>
              </TabsList>

              <TabsContent value="dashboard">
                <AssinaturaDashboard onChangeTab={setActiveTab} />
              </TabsContent>
              <TabsContent value="plano">
                <AssinaturaPlano onChangeTab={setActiveTab} />
              </TabsContent>
              <TabsContent value="dependentes">
                <AssinaturaDependentes onChangeTab={setActiveTab} />
              </TabsContent>
              <TabsContent value="pagamentos">
                <AssinaturaPagamentos onChangeTab={setActiveTab} />
              </TabsContent>
            </Tabs>
          </div>
        </main>
      </div>
    </div>
  );
}
