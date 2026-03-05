import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/components/ui/sonner";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { RefreshCw, LayoutDashboard, BarChart3, CalendarDays, Brain } from "lucide-react";
import { IGOverviewTab } from "./IGOverviewTab";
import { IGContentAnalysisTab } from "./IGContentAnalysisTab";
import { IGCalendarTab } from "./IGCalendarTab";
import { IGAIStrategyTab } from "./IGAIStrategyTab";

export type IGProfile = {
  id: string;
  username: string;
  name: string;
  biography: string;
  profile_picture_url: string;
  followers_count: number;
  follows_count: number;
  media_count: number;
};

export type IGPost = {
  id: string;
  caption?: string;
  media_type: "IMAGE" | "VIDEO" | "CAROUSEL_ALBUM";
  media_url?: string;
  thumbnail_url?: string;
  permalink: string;
  timestamp: string;
  like_count: number;
  comments_count: number;
};

export function InstagramDashboard() {
  const [profile, setProfile] = useState<IGProfile | null>(null);
  const [posts, setPosts] = useState<IGPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchData = async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);

    try {
      const projectId = import.meta.env.VITE_SUPABASE_PROJECT_ID;
      const session = (await supabase.auth.getSession()).data.session;
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
        ...(session ? { Authorization: `Bearer ${session.access_token}` } : {}),
        apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
      };

      const baseUrl = `https://${projectId}.supabase.co/functions/v1/instagram-proxy`;

      const [profileRes, postsRes] = await Promise.all([
        fetch(`${baseUrl}?action=profile`, { headers }),
        fetch(`${baseUrl}?action=posts&limit=25`, { headers }),
      ]);

      if (!profileRes.ok) {
        const err = await profileRes.json();
        throw new Error(err.error || "Erro ao buscar perfil");
      }
      if (!postsRes.ok) {
        const err = await postsRes.json();
        throw new Error(err.error || "Erro ao buscar posts");
      }

      const profileData = await profileRes.json();
      const postsData = await postsRes.json();

      setProfile(profileData);
      setPosts(postsData?.data || []);

      if (isRefresh) toast.success("Dados atualizados!");
    } catch (err: any) {
      console.error("Instagram fetch error:", err);
      toast.error("Erro ao carregar dados do Instagram: " + (err.message || "Erro desconhecido"));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Skeleton className="h-48 rounded-xl" />
          <Skeleton className="h-48 rounded-xl" />
          <Skeleton className="h-48 rounded-xl" />
          <Skeleton className="h-48 rounded-xl" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Skeleton className="h-72 rounded-xl" />
          <Skeleton className="h-72 rounded-xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Refresh */}
      <div className="flex justify-end">
        <Button
          variant="outline"
          size="sm"
          onClick={() => fetchData(true)}
          disabled={refreshing}
        >
          <RefreshCw className={`h-4 w-4 mr-2 ${refreshing ? "animate-spin" : ""}`} />
          Atualizar
        </Button>
      </div>

      {/* Sub-tabs */}
      <Tabs defaultValue="overview" className="space-y-6">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="overview" className="flex items-center gap-1.5 text-xs sm:text-sm">
            <LayoutDashboard className="h-4 w-4" />
            <span className="hidden sm:inline">Visão Geral</span>
            <span className="sm:hidden">Geral</span>
          </TabsTrigger>
          <TabsTrigger value="content" className="flex items-center gap-1.5 text-xs sm:text-sm">
            <BarChart3 className="h-4 w-4" />
            <span className="hidden sm:inline">Análise de Conteúdo</span>
            <span className="sm:hidden">Conteúdo</span>
          </TabsTrigger>
          <TabsTrigger value="calendar" className="flex items-center gap-1.5 text-xs sm:text-sm">
            <CalendarDays className="h-4 w-4" />
            <span className="hidden sm:inline">Calendário</span>
            <span className="sm:hidden">Calendário</span>
          </TabsTrigger>
          <TabsTrigger value="ai" className="flex items-center gap-1.5 text-xs sm:text-sm">
            <Brain className="h-4 w-4" />
            <span className="hidden sm:inline">IA Estratégica</span>
            <span className="sm:hidden">IA</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="overview" forceMount className="data-[state=inactive]:hidden">
          <IGOverviewTab profile={profile} posts={posts} />
        </TabsContent>

        <TabsContent value="content" forceMount className="data-[state=inactive]:hidden">
          <IGContentAnalysisTab profile={profile} posts={posts} />
        </TabsContent>

        <TabsContent value="calendar" forceMount className="data-[state=inactive]:hidden">
          <IGCalendarTab posts={posts} />
        </TabsContent>

        <TabsContent value="ai" forceMount className="data-[state=inactive]:hidden">
          <IGAIStrategyTab profile={profile} posts={posts} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
