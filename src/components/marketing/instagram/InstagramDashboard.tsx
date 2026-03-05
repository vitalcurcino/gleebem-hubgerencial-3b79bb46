import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/components/ui/sonner";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { RefreshCw } from "lucide-react";
import { IGProfileCard } from "./IGProfileCard";
import { IGMetricCard } from "./IGMetricCard";
import { IGEngagementChart } from "./IGEngagementChart";
import { IGMediaTypeChart } from "./IGMediaTypeChart";
import { IGPostsGrid } from "./IGPostsGrid";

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

  const totalLikes = posts.reduce((sum, p) => sum + (p.like_count || 0), 0);
  const totalComments = posts.reduce((sum, p) => sum + (p.comments_count || 0), 0);
  const avgEngagement =
    posts.length > 0 && profile?.followers_count
      ? (((totalLikes + totalComments) / posts.length / profile.followers_count) * 100).toFixed(2)
      : "0";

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
        <Skeleton className="h-96 rounded-xl" />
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

      {/* Profile + Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <IGProfileCard profile={profile} />
        <IGMetricCard
          title="Curtidas"
          value={totalLikes.toLocaleString("pt-BR")}
          subtitle={`Média: ${posts.length ? Math.round(totalLikes / posts.length).toLocaleString("pt-BR") : 0}/post`}
          gradient="from-pink-500 to-rose-500"
        />
        <IGMetricCard
          title="Comentários"
          value={totalComments.toLocaleString("pt-BR")}
          subtitle={`Média: ${posts.length ? Math.round(totalComments / posts.length).toLocaleString("pt-BR") : 0}/post`}
          gradient="from-violet-500 to-purple-500"
        />
        <IGMetricCard
          title="Engajamento Médio"
          value={`${avgEngagement}%`}
          subtitle="(curtidas + comentários) / seguidores"
          gradient="from-emerald-500 to-teal-500"
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <IGEngagementChart posts={posts.slice(0, 10)} />
        <IGMediaTypeChart posts={posts} />
      </div>

      {/* Posts Grid */}
      <IGPostsGrid posts={posts} />
    </div>
  );
}
