import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { DashboardSidebar } from "@/components/DashboardSidebar";
import { Header } from "@/components/Header";
import { RevenueDashboard } from "@/components/receita/RevenueDashboard";
import { DollarSign } from "lucide-react";

export default function Receita() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    const checkAuth = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session) {
        navigate("/auth");
        return;
      }

      const { data: roleData } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", session.user.id)
        .eq("role", "admin")
        .maybeSingle();

      if (!roleData) {
        navigate("/dashboard");
        return;
      }

      setIsAdmin(true);
      setLoading(false);
    };

    checkAuth();
  }, [navigate]);

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!isAdmin) return null;

  return (
    <div className="flex min-h-screen bg-background">
      <DashboardSidebar />
      <div className="flex-1 bg-background">
        <Header />
        <main className="p-6">
          {/* Hero Section */}
          <div className="bg-gradient-to-r from-success/10 via-success/5 to-background rounded-2xl p-8 border border-border/50 mb-6">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-xl bg-success/10">
                <DollarSign className="h-8 w-8 text-success" />
              </div>
              <div>
                <h1 className="text-3xl font-bold text-foreground">Receita</h1>
                <p className="text-muted-foreground mt-1">
                  Dashboard financeiro com análise de faturamento e recebimentos
                </p>
              </div>
            </div>
          </div>

          {/* Revenue Dashboard */}
          <RevenueDashboard />
        </main>
      </div>
    </div>
  );
}