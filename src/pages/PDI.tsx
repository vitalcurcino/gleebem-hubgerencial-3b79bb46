import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../integrations/supabase/client";
import { Header } from "../components/Header";
import { DashboardSidebar } from "../components/DashboardSidebar";
import { MobileBottomNav } from "../components/MobileBottomNav";
import { PDIManagerDashboard } from "../components/pdi/PDIManagerDashboard";
import { PDIEmployeeView } from "../components/pdi/PDIEmployeeView";
import { Loader2 } from "lucide-react";
import { useToast } from "../hooks/use-toast";

export default function PDI() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [isManager, setIsManager] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session) {
        navigate("/auth");
        return;
      }

      const email = session.user.email?.toLowerCase();
      setUserEmail(email || null);
      setUserId(session.user.id);

      // Check if admin
      const { data: roleData } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", session.user.id)
        .eq("role", "admin")
        .maybeSingle();

      const adminStatus = !!roleData;
      setIsAdmin(adminStatus);

      // Check if PDI manager
      if (email) {
        const { data: managerData } = await supabase
          .from("pdi_authorized_managers")
          .select("id")
          .eq("email", email)
          .maybeSingle();

        setIsManager(!!managerData || adminStatus);
      }
    } catch (error) {
      console.error("Error checking auth:", error);
      toast({
        title: "Erro",
        description: "Erro ao verificar permissÃƒÂµes",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950 text-white">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex w-full bg-[#f6f7f9] text-slate-800 dark:bg-slate-950 dark:text-slate-100">
      <DashboardSidebar />
      <div className="flex-1 flex flex-col min-w-0">
        <Header />
        <main className="flex-1 p-4 md:p-6 overflow-auto pb-20 md:pb-6">
          <div className="max-w-7xl mx-auto">
            <h1 className="text-2xl md:text-3xl font-bold mb-6">
              PDI - Plano de Desenvolvimento Individual
            </h1>
            
            {isManager ? (
              <PDIManagerDashboard 
                isAdmin={isAdmin} 
                userId={userId!} 
                userEmail={userEmail!} 
              />
            ) : (
              <PDIEmployeeView 
                userEmail={userEmail!} 
                userId={userId!} 
              />
            )}
          </div>
        </main>
      </div>
      <MobileBottomNav />
    </div>
  );
}
