import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../integrations/supabase/client";
import { Header } from "../components/Header";
import { DashboardSidebar } from "../components/DashboardSidebar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../components/ui/tabs";
import { ObjectionAnalyzer } from "../components/cic/ObjectionAnalyzer";
import { SalesInsights } from "../components/cic/SalesInsights";
import { TrainingContent } from "../components/cic/TrainingContent";
import { OutboundProspecting } from "../components/cic/OutboundProspecting";
import { Briefcase, Sparkles, TrendingUp, BookOpen, PhoneOutgoing } from "lucide-react";

export default function CIC() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);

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
      <div className="flex min-h-screen items-center justify-center bg-slate-950 text-white">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen w-full overflow-hidden bg-[#f6f7f9] text-slate-800 dark:bg-slate-950 dark:text-slate-100">
      <DashboardSidebar />
      
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header />
        
        <main className="flex-1 overflow-y-auto">
          <div className="mx-auto w-full max-w-7xl p-6 space-y-6">
            {/* Hero Section */}
            <div className="bg-gradient-to-r from-primary/10 via-primary/5 to-background rounded-2xl p-8 border border-border/50">
              <div className="flex items-center gap-4 mb-4">
                <div className="p-3 rounded-xl bg-primary/10">
                  <Briefcase className="h-8 w-8 text-primary" />
                </div>
                <div>
                  <h1 className="text-3xl font-bold">CIC - Centro de InteligÃƒÂªncia Comercial</h1>
                  <p className="text-muted-foreground mt-1">
                    Potencialize suas vendas com IA e treinamentos especializados
                  </p>
                </div>
              </div>
            </div>

            {/* Main Content */}
            <Tabs defaultValue="objections" className="space-y-6">
              <TabsList className="grid w-full grid-cols-4">
                <TabsTrigger value="objections" className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4" />
                  <span className="hidden sm:inline">Contorno de ObjeÃƒÂ§ÃƒÂµes</span>
                  <span className="sm:hidden">ObjeÃƒÂ§ÃƒÂµes</span>
                </TabsTrigger>
                <TabsTrigger value="insights" className="flex items-center gap-2">
                  <TrendingUp className="h-4 w-4" />
                  <span className="hidden sm:inline">Insights de Vendas</span>
                  <span className="sm:hidden">Insights</span>
                </TabsTrigger>
                <TabsTrigger value="training" className="flex items-center gap-2">
                  <BookOpen className="h-4 w-4" />
                  <span className="hidden sm:inline">Treinamentos</span>
                  <span className="sm:hidden">Treino</span>
                </TabsTrigger>
                <TabsTrigger value="prospecting" className="flex items-center gap-2">
                  <PhoneOutgoing className="h-4 w-4" />
                  <span className="hidden sm:inline">ProspecÃƒÂ§ÃƒÂ£o</span>
                  <span className="sm:hidden">Prospec.</span>
                </TabsTrigger>
              </TabsList>

              <TabsContent value="objections">
                <ObjectionAnalyzer />
              </TabsContent>

              <TabsContent value="insights">
                <SalesInsights />
              </TabsContent>

              <TabsContent value="training">
                <TrainingContent />
              </TabsContent>

              <TabsContent value="prospecting">
                <OutboundProspecting />
              </TabsContent>
            </Tabs>
          </div>
        </main>
      </div>
    </div>
  );
}
