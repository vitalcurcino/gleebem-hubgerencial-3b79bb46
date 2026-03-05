import { useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { ExternalLink, Heart, MessageCircle, Trophy, Image, Video, Layers } from "lucide-react";
import type { IGPost, IGProfile } from "./InstagramDashboard";
import { analyzeByFormat, analyzeBestTimes, analyzeTopics } from "./igUtils";

const FORMAT_ICONS: Record<string, React.ElementType> = { IMAGE: Image, VIDEO: Video, CAROUSEL_ALBUM: Layers };
const FORMAT_EMOJI: Record<string, string> = { IMAGE: "📸", VIDEO: "🎥", CAROUSEL_ALBUM: "🎠" };
const DAY_ORDER = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];

export function IGContentAnalysisTab({ profile, posts }: { profile: IGProfile | null; posts: IGPost[] }) {
  const [sortKey, setSortKey] = useState<"likes" | "comments" | "engagement" | "date">("engagement");

  const formatData = useMemo(() => analyzeByFormat(posts), [posts]);
  const timeData = useMemo(() => analyzeBestTimes(posts), [posts]);
  const topicData = useMemo(() => analyzeTopics(posts), [posts]);

  const maxEngagement = Math.max(...formatData.map(f => f.avgEngagement), 1);
  const bestFormat = formatData.reduce((best, f) => (f.avgEngagement > best.avgEngagement ? f : best), formatData[0]);

  const sortedPosts = useMemo(() => {
    const sorted = [...posts];
    switch (sortKey) {
      case "likes": return sorted.sort((a, b) => b.like_count - a.like_count);
      case "comments": return sorted.sort((a, b) => b.comments_count - a.comments_count);
      case "engagement": return sorted.sort((a, b) => (b.like_count + b.comments_count) - (a.like_count + a.comments_count));
      case "date": return sorted.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
      default: return sorted;
    }
  }, [posts, sortKey]);

  // Heatmap data
  const heatmapMax = Math.max(
    ...DAY_ORDER.map(d => timeData.byDay[d]?.totalEngagement / (timeData.byDay[d]?.count || 1) || 0),
    1
  );

  const maxTopicEng = Math.max(...topicData.map(t => t.avgEngagement), 1);

  return (
    <div className="space-y-6">
      {/* 2.1 Performance por Formato */}
      <div>
        <h3 className="text-lg font-semibold mb-3">Performance por Formato</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {formatData.map(f => {
            const Icon = FORMAT_ICONS[f.type] || Image;
            const isBest = bestFormat && f.type === bestFormat.type;
            return (
              <Card key={f.type} className={`border-border/50 ${isBest ? "ring-2 ring-primary/50" : ""}`}>
                <CardContent className="p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Icon className="h-5 w-5 text-muted-foreground" />
                      <span className="font-semibold">{f.label}</span>
                    </div>
                    {isBest && (
                      <Badge className="bg-amber-500/20 text-amber-600 border-amber-500/30 gap-1">
                        <Trophy className="h-3 w-3" /> Melhor
                      </Badge>
                    )}
                  </div>
                  <p className="text-sm text-muted-foreground">{f.count} posts</p>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span>Média curtidas</span>
                      <span className="font-medium">{f.avgLikes.toLocaleString("pt-BR")}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Média comentários</span>
                      <span className="font-medium">{f.avgComments.toLocaleString("pt-BR")}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Engajamento médio</span>
                      <span className="font-bold">{f.avgEngagement.toLocaleString("pt-BR")}</span>
                    </div>
                    <Progress value={(f.avgEngagement / maxEngagement) * 100} className="h-2" />
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>

      {/* 2.2 Melhores Dias e Horários */}
      <div>
        <h3 className="text-lg font-semibold mb-3">Melhores Dias e Horários</h3>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Day Heatmap */}
          <Card className="border-border/50">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Engajamento por Dia da Semana</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {DAY_ORDER.map(day => {
                const data = timeData.byDay[day];
                const avg = data ? data.totalEngagement / data.count : 0;
                const pct = (avg / heatmapMax) * 100;
                const isBest = timeData.bestDay?.day === day;
                return (
                  <div key={day} className="flex items-center gap-3">
                    <span className={`w-8 text-xs font-medium ${isBest ? "text-primary font-bold" : "text-muted-foreground"}`}>
                      {day}
                    </span>
                    <div className="flex-1 bg-muted rounded-full h-5 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-primary/60 to-primary transition-all"
                        style={{ width: `${Math.max(pct, 2)}%` }}
                      />
                    </div>
                    <span className="text-xs w-10 text-right font-medium">{Math.round(avg)}</span>
                  </div>
                );
              })}
            </CardContent>
          </Card>

          {/* Summary */}
          <Card className="border-border/50">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Resumo de Timing</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col justify-center gap-4 h-full pb-6">
              <div className="text-center p-4 rounded-lg bg-primary/5 border border-primary/10">
                <p className="text-sm text-muted-foreground mb-1">📅 Melhor dia</p>
                <p className="text-2xl font-bold text-primary">{timeData.bestDay?.day || "—"}</p>
                <p className="text-xs text-muted-foreground">
                  Média de {Math.round(timeData.bestDay?.avg || 0)} engajamentos
                </p>
              </div>
              <div className="text-center p-4 rounded-lg bg-primary/5 border border-primary/10">
                <p className="text-sm text-muted-foreground mb-1">⏰ Melhor horário</p>
                <p className="text-2xl font-bold text-primary">
                  {timeData.bestHour ? `${timeData.bestHour.hour}h` : "—"}
                </p>
                <p className="text-xs text-muted-foreground">
                  Média de {Math.round(timeData.bestHour?.avg || 0)} engajamentos
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* 2.3 Análise de Temas */}
      {topicData.length > 0 && (
        <div>
          <h3 className="text-lg font-semibold mb-3">Temas que Mais Engajam</h3>
          <Card className="border-border/50">
            <CardContent className="p-6">
              <TooltipProvider>
                <div className="flex flex-wrap gap-2 justify-center">
                  {topicData.map(t => {
                    const scale = 0.75 + (t.avgEngagement / maxTopicEng) * 0.75;
                    return (
                      <Tooltip key={t.word}>
                        <TooltipTrigger>
                          <span
                            className="inline-block px-3 py-1.5 rounded-full bg-primary/10 text-primary font-medium cursor-default transition-transform hover:scale-110"
                            style={{ fontSize: `${scale}rem` }}
                          >
                            {t.word}
                          </span>
                        </TooltipTrigger>
                        <TooltipContent>
                          <p>{t.count} posts · média de {Math.round(t.avgEngagement)} engajamentos</p>
                        </TooltipContent>
                      </Tooltip>
                    );
                  })}
                </div>
              </TooltipProvider>
            </CardContent>
          </Card>
        </div>
      )}

      {/* 2.4 Ranking de Posts */}
      <div>
        <h3 className="text-lg font-semibold mb-3">Ranking de Posts</h3>
        <Card className="border-border/50">
          <CardContent className="p-0">
            <div className="flex gap-2 p-4 pb-2 flex-wrap">
              {(["engagement", "likes", "comments", "date"] as const).map(k => (
                <Button key={k} size="sm" variant={sortKey === k ? "default" : "outline"} onClick={() => setSortKey(k)}>
                  {{ engagement: "Engajamento", likes: "Curtidas", comments: "Comentários", date: "Data" }[k]}
                </Button>
              ))}
            </div>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-12"></TableHead>
                    <TableHead>Caption</TableHead>
                    <TableHead className="w-20">Formato</TableHead>
                    <TableHead className="w-20 text-right">
                      <Heart className="h-3 w-3 inline" />
                    </TableHead>
                    <TableHead className="w-20 text-right">
                      <MessageCircle className="h-3 w-3 inline" />
                    </TableHead>
                    <TableHead className="w-20 text-right">Total</TableHead>
                    <TableHead className="w-24">Data</TableHead>
                    <TableHead className="w-10"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sortedPosts.slice(0, 20).map(post => {
                    const thumb = post.media_type === "VIDEO" ? post.thumbnail_url : post.media_url;
                    return (
                      <TableRow key={post.id}>
                        <TableCell className="p-2">
                          {thumb ? (
                            <img src={thumb} alt="" className="w-8 h-8 rounded object-cover" loading="lazy" />
                          ) : (
                            <div className="w-8 h-8 rounded bg-muted" />
                          )}
                        </TableCell>
                        <TableCell className="text-xs max-w-[200px] truncate">
                          {post.caption?.slice(0, 50) || "—"}
                        </TableCell>
                        <TableCell>
                          <span className="text-sm">{FORMAT_EMOJI[post.media_type] || "📸"}</span>
                        </TableCell>
                        <TableCell className="text-right text-sm">{post.like_count.toLocaleString("pt-BR")}</TableCell>
                        <TableCell className="text-right text-sm">{post.comments_count.toLocaleString("pt-BR")}</TableCell>
                        <TableCell className="text-right text-sm font-medium">
                          {(post.like_count + post.comments_count).toLocaleString("pt-BR")}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {new Date(post.timestamp).toLocaleDateString("pt-BR")}
                        </TableCell>
                        <TableCell>
                          <a href={post.permalink} target="_blank" rel="noopener noreferrer">
                            <ExternalLink className="h-3.5 w-3.5 text-muted-foreground hover:text-foreground" />
                          </a>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

// Need Button import
import { Button } from "@/components/ui/button";
