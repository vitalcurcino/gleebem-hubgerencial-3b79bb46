import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../integrations/supabase/client";
import { DashboardSidebar } from "../components/DashboardSidebar";
import { Header } from "../components/Header";
import { RFMSAnalysis } from "../components/cisc/RFMSAnalysis";
import { useToast } from "../hooks/use-toast";

export default function CISCRFMS() {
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
          description: "VocÃƒÂª precisa estar autenticado.",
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
          description: "VocÃƒÂª nÃƒÂ£o tem permissÃƒÂ£o para acessar o CISC.",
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
    <div className="flex min-h-screen w-full bg-[#f6f7f9] text-slate-800 dark:bg-slate-950 dark:text-slate-100">
      <DashboardSidebar />
      <div className="flex-1 flex min-w-0 flex-col">
        <Header />
        <main className="flex-1 overflow-auto p-4 md:p-8 pb-24 md:pb-8">
          <div className="max-w-7xl mx-auto space-y-6">
          <div className="space-y-2">
            <h1 className="text-3xl font-bold tracking-tight">RFMS</h1>
            <p className="text-muted-foreground">
              AnÃƒÂ¡lise de RecÃƒÂªncia, FrequÃƒÂªncia, Valor MonetÃƒÂ¡rio e Sinistralidade
            </p>
          </div>

            <RFMSAnalysis />
          </div>
        </main>
      </div>
    </div>
  );
}
