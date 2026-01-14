import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { DashboardSidebar } from "@/components/DashboardSidebar";
import { CISCDashboard as CISCDashboardComponent } from "@/components/cisc/CISCDashboard";
import { useToast } from "@/hooks/use-toast";

export default function CISCDashboard() {
  const [hasAccess, setHasAccess] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    const checkAccess = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        toast({
          title: "Acesso negado",
          description: "Você precisa estar autenticado.",
          variant: "destructive",
        });
        navigate("/auth");
        return;
      }

      const { data: roles } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", session.user.id);

      const userHasAccess = roles?.some((r) => r.role === "admin" || r.role === "colaborador");

      if (!userHasAccess) {
        toast({
          title: "Acesso negado",
          description: "Você não tem permissão para acessar o CISC.",
          variant: "destructive",
        });
        navigate("/");
        return;
      }

      setHasAccess(true);
    };

    checkAccess();
  }, [navigate, toast]);

  if (!hasAccess) {
    return null;
  }

  return (
    <div className="flex min-h-screen bg-background">
      <DashboardSidebar />

      <main className="flex-1 p-4 md:p-8">
        <div className="max-w-7xl mx-auto space-y-6">
          <div className="space-y-2">
            <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
            <p className="text-muted-foreground">
              Visão geral das métricas de Customer Success
            </p>
          </div>

          <CISCDashboardComponent />
        </div>
      </main>
    </div>
  );
}
