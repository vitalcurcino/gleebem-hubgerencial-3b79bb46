import { useEffect, useState, useCallback, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../integrations/supabase/client";
import { DashboardSidebar } from "../components/DashboardSidebar";
import { Header } from "../components/Header";
import { RevenueDashboard } from "../components/receita/RevenueDashboard";
import { MobileBottomNav } from "../components/MobileBottomNav";
import { PullToRefresh } from "../components/PullToRefresh";
import { DollarSign } from "lucide-react";

export default function Receita() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const refreshFnRef = useRef<(() => Promise<void>) | null>(null);

  useEffect(() => {
    const checkAuth = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session) {
        navigate("/auth");
        return;
      }

      const { data: roles } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", session.user.id);

      const hasAccess = roles?.some(r => r.role === "admin" || r.role === "colaborador");
      if (!hasAccess) {
        navigate("/dashboard");
        return;
      }

      setIsAdmin(true);
      setLoading(false);
    };

    checkAuth();
  }, [navigate]);

  const handleRefreshReady = useCallback((refreshFn: () => Promise<void>) => {
    refreshFnRef.current = refreshFn;
  }, []);

  const handleRefresh = useCallback(async () => {
    if (refreshFnRef.current) {
      await refreshFnRef.current();
    }
  }, []);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950 text-white">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!isAdmin) return null;

  const content = (
    <main className="p-3 md:p-6 pb-24 md:pb-6 overflow-x-hidden">
      {/* Hero Section */}
      <div className="bg-gradient-to-r from-success/10 via-success/5 to-background rounded-xl md:rounded-2xl p-3 md:p-8 border border-border/50 mb-4 md:mb-6">
        <div className="flex items-center gap-3">
          <div className="p-2 md:p-3 rounded-xl bg-success/10 shrink-0">
            <DollarSign className="h-5 w-5 md:h-8 md:w-8 text-success" />
          </div>
          <div className="min-w-0">
            <h1 className="text-lg md:text-3xl font-bold text-foreground">Receita</h1>
            <p className="text-xs md:text-base text-muted-foreground mt-0.5 md:mt-1 truncate">
              Dashboard financeiro
            </p>
          </div>
        </div>
      </div>

      {/* Revenue Dashboard */}
      <RevenueDashboard onRefreshReady={handleRefreshReady} />
    </main>
  );

  return (
    <div className="flex min-h-screen w-full overflow-x-hidden bg-[#f6f7f9] text-slate-800 dark:bg-slate-950 dark:text-slate-100">
      <DashboardSidebar />
      <div className="flex-1 min-w-0">
        <Header />
        
        {/* Mobile with pull-to-refresh */}
        <div className="md:hidden">
          <PullToRefresh onRefresh={handleRefresh} className="h-[calc(100vh-64px)]">
            {content}
          </PullToRefresh>
        </div>
        
        {/* Desktop without pull-to-refresh */}
        <div className="hidden md:block">
          {content}
        </div>
      </div>
      
      <MobileBottomNav />
    </div>
  );
}
