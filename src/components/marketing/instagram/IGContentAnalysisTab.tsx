import { useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { ExternalLink, Heart, MessageCircle, Trophy, Image, Video, Layers, Target, Filter } from "lucide-react";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip as RTooltip } from "recharts";
import type { IGPost, IGProfile } from "./InstagramDashboard";
import {
  analyzeByFormat,
  analyzeBestTimes,
  analyzeTopics,
  analyzeAngles,
  classifyAngle,
  classifyFunnelStage,
  analyzeFunnel,
  getFunnelDiagnosis,
  getFormatRecommendation,
} from "./igUtils";

const FORMAT_ICONS: Record<string, React.ElementType> = { IMAGE: Image, VIDEO: Video, CAROUSEL_ALBUM: Layers };
const FORMAT_EMOJI: Record<string, string> = { IMAGE: "📸", VIDEO: "🎥", CAROUSEL_ALBUM: "🎠" };
const DAY_ORDER = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];
const FUNNEL_COLORS = { topo: "hsl(var(--chart-2))", meio: "hsl(var(--chart-1))", fundo: "hsl(var(--chart-4))" };
const FUNNEL_LABELS = { topo: "Topo", meio: "Meio", fundo: "Fundo" };
const FUNNEL_BADGE_COLORS: Record<string, string> = {
  topo: "bg-emerald-500/20 text-emerald-600 border-emerald-500/30",
  meio: "bg-blue-500/20 text-blue-600 border-blue-500/30",
  fundo: "bg-orange-500/20 text-orange-600 border-orange-500/30",
};

const ANGLE_COLORS = [
  "bg-red-500/20 text-red-600",
  "bg-blue-500/20 text-blue-600",
  "bg-yellow-500/20 text-yellow-600",
  "bg-green-500/20 text-green-600",
  "bg-purple-500/20 text-purple-600",
  "bg-pink-500/20 text-pink-600",
  "bg-cyan-500/20 text-cyan-600",
  "bg-orange-500/20 text-orange-600",
];

export function IGContentAnalysisTab({ profile, posts }: { profile: IGProfile | null; posts: IGPost[] }) {
  const [sortKey, setSortKey] = useState<"likes" | "comments" | "engagement" | "date">("engagement");
  const [angleFilter, setAngleFilter] = useState<string | null>(null);
  const [funnelFilter, setFunnelFilter] = useState<string | null>(null);

  const formatData = useMemo(() => analyzeByFormat(posts), [posts]);
  const timeData = useMemo(() => analyzeBestTimes(posts), [posts]);
  const topicData = useMemo(() => analyzeTopics(posts), [posts]);
  const angleData = useMemo(() => analyzeAngles(posts), [posts]);
  const funnelDist = useMemo(() => analyzeFunnel(posts), [posts]);

  const maxEngagement = Math.max(...formatData.map(f => f.avgEngagement), 1);
  const bestFormat = formatData.length ? formatData.reduce((best, f) => (f.avgEngagement > best.avgEngagement ? f : best), formatData[0]) : null;
  const formatRec = getFormatRecommendation(formatData);
  const funnelDiag = getFunnelDiagnosis(funnelDist);

  const maxAngleEng = Math.max(...angleData.map(a => a.avgEngagement), 1);
  const bestAngle = angleData.filter(a => a.count > 0).sort((a, b) => b.avgEngagement - a.avgEngagement)[0];
  const neglectedAngles = angleData.filter(a => a.count <= 1);

  // Funnel pie data
  const pieData = [
    { name: "Topo", value: funnelDist.topo, fill: FUNNEL_COLORS.topo },
    { name: "Meio", value: funnelDist.meio, fill: FUNNEL_COLORS.meio },
    { name: "Fundo", value: funnelDist.fundo, fill: FUNNEL_COLORS.fundo },
  ];

  // Filtered + sorted posts
  const filteredPosts = useMemo(() => {
    let filtered = [...posts];
    if (angleFilter) {
      filtered = filtered.filter(p => {
        const a = classifyAngle(p.caption || "");
        return a?.label === angleFilter;
      });
    }
    if (funnelFilter) {
      filtered = filtered.filter(p => classifyFunnelStage(p.caption || "") === funnelFilter);
    }
    switch (sortKey) {
      case "likes": return filtered.sort((a, b) => b.like_count - a.like_count);
      case "comments": return filtered.sort((a, b) => b.comments_count - a.comments_count);
      case "engagement": return filtered.sort((a, b) => (b.like_count + b.comments_count) - (a.like_count + a.comments_count));
      case "date": return filtered.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
      default: return filtered;
    }
  }, [posts, sortKey, angleFilter, funnelFilter]);

  // Heatmap
  const heatmapMax = Math.max(
    ...DAY_ORDER.map(d => timeData.byDay[d]?.totalEngagement / (timeData.byDay[d]?.count || 1) || 0),
    1
  );

  const maxTopicEng = Math.max(...topicData.map(t => t.avgEngagement), 1);

  return (
    <div className="space-y-6">
      {/* 2.1 Angles Heatmap */}
      <div>
        <h3 className="text-lg font-semibold mb-3 flex items-center gap-2">
          <Target className="h-5 w-5" /> Classificação por Ângulo de Conteúdo
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
          {angleData.map((a, i) => {
            const isBest = bestAngle && a.id === bestAngle.id && a.count > 0;
            const isNeglected = a.count <= 1;
            return (
              <Card key={a.id} className={`border-border/50 ${isBest ? "ring-2 ring-primary/50" : ""}`}>
                <CardContent className="p-4 space-y-2">
                  <div className="flex items-center justify-between gap-1">
                    <Badge variant="outline" className={`text-xs ${ANGLE_COLORS[i % ANGLE_COLORS.length]}`}>
                      {a.label}
                    </Badge>
                    {isBest && <Badge className="bg-amber-500/20 text-amber-600 border-amber-500/30 text-[10px]">🏆 Top</Badge>}
                    {isNeglected && <Badge variant="outline" className="text-[10px] text-muted-foreground">⚠️ Pouco usado</Badge>}
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">{a.count} posts</span>
                    <span className="font-medium">{Math.round(a.avgEngagement)} eng. médio</span>
                  </div>
                  <Progress value={maxAngleEng > 0 ? (a.avgEngagement / maxAngleEng) * 100 : 0} className="h-1.5" />
                </CardContent>
              </Card>
            );
          })}
        </div>
        {neglectedAngles.length > 0 && (
          <p className="text-sm text-muted-foreground mt-3">
            ⚠️ Ângulos pouco explorados: {neglectedAngles.map(a => a.label).join(", ")}. Considere criar conteúdo sobre esses temas.
          </p>
        )}
      </div>

      {/* 2.2 Funnel Radar */}
      <div>
        <h3 className="text-lg font-semibold mb-3">Radar de Funil</h3>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Card className="border-border/50">
            <CardContent className="p-6 flex items-center justify-center">
              <ResponsiveContainer width={220} height={220}>
                <PieChart>
                  <Pie data={pieData} dataKey="value" cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={3}>
                    {pieData.map((entry, i) => (
                      <Cell key={i} fill={entry.fill} />
                    ))}
                  </Pie>
                  <RTooltip formatter={(value: number, name: string) => [`${value}%`, name]} />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
          <Card className="border-border/50">
            <CardContent className="p-6 flex flex-col justify-center gap-4">
              {(["topo", "meio", "fundo"] as const).map(stage => (
                <div key={stage} className="flex items-center gap-3">
                  <Badge variant="outline" className={FUNNEL_BADGE_COLORS[stage]}>{FUNNEL_LABELS[stage]}</Badge>
                  <div className="flex-1">
                    <Progress value={funnelDist[stage]} className="h-2" />
                  </div>
                  <span className="text-sm font-medium w-12 text-right">{funnelDist[stage]}%</span>
                </div>
              ))}
              <p className="text-sm text-muted-foreground mt-2">{funnelDiag}</p>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* 2.3 Performance por Formato */}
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
                    <div className="flex justify-between"><span>Média curtidas</span><span className="font-medium">{f.avgLikes.toLocaleString("pt-BR")}</span></div>
                    <div className="flex justify-between"><span>Média comentários</span><span className="font-medium">{f.avgComments.toLocaleString("pt-BR")}</span></div>
                    <div className="flex justify-between"><span>Engajamento médio</span><span className="font-bold">{f.avgEngagement.toLocaleString("pt-BR")}</span></div>
                    <Progress value={(f.avgEngagement / maxEngagement) * 100} className="h-2" />
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
        {formatRec && <p className="text-sm text-muted-foreground mt-3">💡 {formatRec}</p>}
      </div>

      {/* 2.4 Melhores Dias e Horários */}
      <div>
        <h3 className="text-lg font-semibold mb-3">Melhores Dias e Horários</h3>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Card className="border-border/50">
            <CardHeader className="pb-2"><CardTitle className="text-sm">Engajamento por Dia da Semana</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              {DAY_ORDER.map(day => {
                const data = timeData.byDay[day];
                const avg = data ? data.totalEngagement / data.count : 0;
                const pct = (avg / heatmapMax) * 100;
                const isBest = timeData.bestDay?.day === day;
                return (
                  <div key={day} className="flex items-center gap-3">
                    <span className={`w-8 text-xs font-medium ${isBest ? "text-primary font-bold" : "text-muted-foreground"}`}>{day}</span>
                    <div className="flex-1 bg-muted rounded-full h-5 overflow-hidden">
                      <div className="h-full rounded-full bg-gradient-to-r from-primary/60 to-primary transition-all" style={{ width: `${Math.max(pct, 2)}%` }} />
                    </div>
                    <span className="text-xs w-10 text-right font-medium">{Math.round(avg)}</span>
                    {isBest && <span className="text-xs">⚡</span>}
                  </div>
                );
              })}
            </CardContent>
          </Card>
          <Card className="border-border/50">
            <CardHeader className="pb-2"><CardTitle className="text-sm">Resumo de Timing</CardTitle></CardHeader>
            <CardContent className="flex flex-col justify-center gap-4 h-full pb-6">
              <div className="text-center p-4 rounded-lg bg-primary/5 border border-primary/10">
                <p className="text-sm text-muted-foreground mb-1">📅 Melhor dia</p>
                <p className="text-2xl font-bold text-primary">{timeData.bestDay?.day || "—"}</p>
                <p className="text-xs text-muted-foreground">Média de {Math.round(timeData.bestDay?.avg || 0)} engajamentos</p>
              </div>
              <div className="text-center p-4 rounded-lg bg-primary/5 border border-primary/10">
                <p className="text-sm text-muted-foreground mb-1">⏰ Melhor horário</p>
                <p className="text-2xl font-bold text-primary">{timeData.bestHour ? `${timeData.bestHour.hour}h` : "—"}</p>
                <p className="text-xs text-muted-foreground">Média de {Math.round(timeData.bestHour?.avg || 0)} engajamentos</p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* 2.3b Temas */}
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
                          <span className="inline-block px-3 py-1.5 rounded-full bg-primary/10 text-primary font-medium cursor-default transition-transform hover:scale-110" style={{ fontSize: `${scale}rem` }}>
                            {t.word}
                          </span>
                        </TooltipTrigger>
                        <TooltipContent><p>{t.count} posts · média de {Math.round(t.avgEngagement)} engajamentos</p></TooltipContent>
                      </Tooltip>
                    );
                  })}
                </div>
              </TooltipProvider>
            </CardContent>
          </Card>
        </div>
      )}

      {/* 2.5 Ranking de Posts */}
      <div>
        <h3 className="text-lg font-semibold mb-3">Ranking de Posts</h3>
        <Card className="border-border/50">
          <CardContent className="p-0">
            <div className="flex gap-2 p-4 pb-2 flex-wrap items-center">
              {(["engagement", "likes", "comments", "date"] as const).map(k => (
                <Button key={k} size="sm" variant={sortKey === k ? "default" : "outline"} onClick={() => setSortKey(k)}>
                  {{ engagement: "Engajamento", likes: "Curtidas", comments: "Comentários", date: "Data" }[k]}
                </Button>
              ))}
              <div className="ml-auto flex gap-2 items-center">
                <Filter className="h-4 w-4 text-muted-foreground" />
                {angleFilter && (
                  <Badge variant="outline" className="cursor-pointer" onClick={() => setAngleFilter(null)}>
                    {angleFilter} ✕
                  </Badge>
                )}
                {funnelFilter && (
                  <Badge variant="outline" className={`cursor-pointer ${FUNNEL_BADGE_COLORS[funnelFilter]}`} onClick={() => setFunnelFilter(null)}>
                    {FUNNEL_LABELS[funnelFilter as keyof typeof FUNNEL_LABELS]} ✕
                  </Badge>
                )}
              </div>
            </div>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-12"></TableHead>
                    <TableHead>Caption</TableHead>
                    <TableHead className="w-20">Formato</TableHead>
                    <TableHead className="w-28">Ângulo</TableHead>
                    <TableHead className="w-16">Funil</TableHead>
                    <TableHead className="w-20 text-right"><Heart className="h-3 w-3 inline" /></TableHead>
                    <TableHead className="w-20 text-right"><MessageCircle className="h-3 w-3 inline" /></TableHead>
                    <TableHead className="w-20 text-right">Total</TableHead>
                    <TableHead className="w-24">Data</TableHead>
                    <TableHead className="w-10"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredPosts.slice(0, 20).map(post => {
                    const thumb = post.media_type === "VIDEO" ? post.thumbnail_url : post.media_url;
                    const angle = classifyAngle(post.caption || "");
                    const funnel = classifyFunnelStage(post.caption || "");
                    return (
                      <TableRow key={post.id}>
                        <TableCell className="p-2">
                          {thumb ? <img src={thumb} alt="" className="w-8 h-8 rounded object-cover" loading="lazy" /> : <div className="w-8 h-8 rounded bg-muted" />}
                        </TableCell>
                        <TableCell className="text-xs max-w-[200px] truncate">{post.caption?.slice(0, 50) || "—"}</TableCell>
                        <TableCell><span className="text-sm">{FORMAT_EMOJI[post.media_type] || "📸"}</span></TableCell>
                        <TableCell>
                          {angle ? (
                            <Badge variant="outline" className={`text-[10px] cursor-pointer ${ANGLE_COLORS[(angle.id - 1) % ANGLE_COLORS.length]}`} onClick={() => setAngleFilter(angle.label)}>
                              {angle.label}
                            </Badge>
                          ) : <span className="text-xs text-muted-foreground">—</span>}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className={`text-[10px] cursor-pointer ${FUNNEL_BADGE_COLORS[funnel]}`} onClick={() => setFunnelFilter(funnel)}>
                            {funnel === "topo" ? "T" : funnel === "meio" ? "M" : "F"}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right text-sm">{post.like_count.toLocaleString("pt-BR")}</TableCell>
                        <TableCell className="text-right text-sm">{post.comments_count.toLocaleString("pt-BR")}</TableCell>
                        <TableCell className="text-right text-sm font-medium">{(post.like_count + post.comments_count).toLocaleString("pt-BR")}</TableCell>
                        <TableCell className="text-xs text-muted-foreground">{new Date(post.timestamp).toLocaleDateString("pt-BR")}</TableCell>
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
