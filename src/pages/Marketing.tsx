import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../integrations/supabase/client";
import { Header } from "../components/Header";
import { DashboardSidebar } from "../components/DashboardSidebar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../components/ui/tabs";
import { NutricaoFunil } from "../components/marketing/NutricaoFunil";
import { InstagramDashboard } from "../components/marketing/instagram";
import { Megaphone, GitBranch, BarChart2, Instagram } from "lucide-react";

export default function Marketing() {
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
                  <Megaphone className="h-8 w-8 text-primary" />
                </div>
                <div>
                  <h1 className="text-3xl font-bold">Marketing</h1>
                  <p className="text-muted-foreground mt-1">
                    Gerencie campanhas e nutriÃƒÂ§ÃƒÂ£o de funil com inteligÃƒÂªncia
                  </p>
                </div>
              </div>
            </div>

            {/* Main Content */}
            <Tabs defaultValue="nutricao" className="space-y-6">
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="nutricao" className="flex items-center gap-2">
                  <GitBranch className="h-4 w-4" />
                  <span className="hidden sm:inline">NutriÃƒÂ§ÃƒÂ£o de Funil</span>
                  <span className="sm:hidden">NutriÃƒÂ§ÃƒÂ£o</span>
                </TabsTrigger>
                <TabsTrigger value="instagram" className="flex items-center gap-2">
                  <Instagram className="h-4 w-4" />
                  <span>Instagram</span>
                </TabsTrigger>
                <TabsTrigger value="campanhas" className="flex items-center gap-2">
                  <BarChart2 className="h-4 w-4" />
                  <span>Campanhas</span>
                </TabsTrigger>
              </TabsList>

              <TabsContent value="nutricao" forceMount className="data-[state=inactive]:hidden">
                <NutricaoFunil />
              </TabsContent>

              <TabsContent value="instagram" forceMount className="data-[state=inactive]:hidden">
                <InstagramDashboard />
              </TabsContent>

              <TabsContent value="campanhas" forceMount className="data-[state=inactive]:hidden">
                <div className="flex items-center justify-center py-20 text-muted-foreground">
                  <div className="text-center space-y-2">
                    <BarChart2 className="h-12 w-12 mx-auto opacity-30" />
                    <p className="text-lg font-medium">Em breve</p>
                    <p className="text-sm">O mÃƒÂ³dulo de campanhas estÃƒÂ¡ em desenvolvimento.</p>
                  </div>
                </div>
              </TabsContent>
            </Tabs>
          </div>
        </main>
      </div>
    </div>
  );
}
