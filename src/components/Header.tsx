import { useState } from "react";
import { Bell, HelpCircle, LogOut, Plus, RefreshCw, Search, Sparkles } from "lucide-react";
import { useLocation } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

const titleByPath: Record<string, string> = {
  "/": "Dashboard",
  "/admin": "Gestao",
  "/admin/rfms": "RFMS",
  "/register": "Cadastro",
  "/companies": "Empresas",
  "/cisc": "CISC",
  "/cic": "CIC",
  "/receita": "Receita",
  "/pdi": "PDI",
  "/analise-rfv": "Analise RFV",
  "/relatorio-saude": "Relatorios",
  "/assinatura/b2b": "Portal Empresarial"
};

export const Header = () => {
  const location = useLocation();
  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleLogout = async () => {
    try {
      await supabase.auth.signOut();
      window.location.replace("/auth");
    } catch (error) {
      console.error("Erro ao sair:", error);
      toast.error("Erro ao sair");
    }
  };

  const handleRefresh = () => {
    setIsRefreshing(true);
    window.dispatchEvent(new CustomEvent("app-refresh"));
    setTimeout(() => window.location.reload(), 100);
  };

  const title = titleByPath[location.pathname] || "Gleebem";

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-slate-200 bg-white px-4 md:px-6">
      <div className="flex min-w-0 items-center gap-4 pl-14 md:pl-0">
        <h1 className="hidden text-sm font-semibold text-slate-700 sm:block">{title}</h1>
        <div className="relative hidden w-full max-w-md lg:block">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search Gleebem"
            className="h-9 w-full rounded-md border border-slate-200 bg-slate-50 pl-9 pr-14 text-sm text-slate-700 outline-none transition-all focus:border-blue-500 focus:bg-white"
          />
          <span className="absolute right-2 top-2 rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] font-semibold text-slate-400">Ctrl K</span>
        </div>

        <button className="hidden h-8 w-8 items-center justify-center rounded-full border border-slate-200 text-slate-500 transition hover:bg-slate-50 md:flex">
          <Plus className="h-4 w-4" />
        </button>

        <button className="hidden items-center gap-1 rounded-full border border-violet-100 bg-violet-50 px-3 py-1.5 text-xs font-medium text-violet-700 transition hover:bg-violet-100 md:flex">
          <Sparkles className="h-3.5 w-3.5" />
          AI chat
        </button>
      </div>

      <div className="flex items-center gap-1.5">
        <Button variant="ghost" size="icon" className="h-8 w-8 rounded-md text-slate-500" onClick={handleRefresh} disabled={isRefreshing}>
          <RefreshCw className={`h-4 w-4 ${isRefreshing ? "animate-spin" : ""}`} />
        </Button>

        <Button variant="ghost" size="icon" className="h-8 w-8 rounded-md text-slate-500">
          <Bell className="h-4 w-4" />
        </Button>

        <Button variant="ghost" size="icon" className="h-8 w-8 rounded-md text-slate-500">
          <HelpCircle className="h-4 w-4" />
        </Button>

        <ThemeToggle />

        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-200 text-xs font-semibold text-slate-600">MV</div>

        <Button variant="ghost" size="icon" className="h-8 w-8 rounded-md text-slate-500" onClick={handleLogout}>
          <LogOut className="h-4 w-4" />
        </Button>
      </div>
    </header>
  );
};
