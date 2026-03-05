import { useState, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { RadialBarChart, RadialBar, PolarAngleAxis } from "recharts";
import { IGProfileCard } from "./IGProfileCard";
import { IGMetricCard } from "./IGMetricCard";
import { IGEngagementChart } from "./IGEngagementChart";
import { IGMediaTypeChart } from "./IGMediaTypeChart";
import { IGPostsGrid } from "./IGPostsGrid";
import type { IGProfile, IGPost } from "./InstagramDashboard";
import {
  getPeriodPosts,
  calcVariation,
  calcAuthorityScore,
  calcMetrics,
  getEngagementContext,
  getScoreDiagnosis,
} from "./igUtils";

const PERIODS = [
  { label: "7 dias", days: 7 },
  { label: "30 dias", days: 30 },
  { label: "90 dias", days: 90 },
];

function scoreColor(score: number) {
  if (score >= 70) return "hsl(var(--chart-2))";
  if (score >= 40) return "hsl(45, 93%, 47%)";
  return "hsl(0, 84%, 60%)";
}

export function IGOverviewTab({ profile, posts }: { profile: IGProfile | null; posts: IGPost[] }) {
  const [periodDays, setPeriodDays] = useState(30);

  const periodPosts = useMemo(() => getPeriodPosts(posts, periodDays), [posts, periodDays]);
  const prevPosts = useMemo(() => {
    const start = new Date();
    start.setDate(start.getDate() - periodDays * 2);
    const end = new Date();
    end.setDate(end.getDate() - periodDays);
    return posts.filter(p => {
      const d = new Date(p.timestamp);
      return d > start && d <= end;
    });
  }, [posts, periodDays]);

  const followers = profile?.followers_count || 1;
  const curr = calcMetrics(periodPosts, followers);
  const prev = calcMetrics(prevPosts, followers);

  const likesVar = calcVariation(curr.totalLikes, prev.totalLikes);
  const commentsVar = calcVariation(curr.totalComments, prev.totalComments);
  const engVar = calcVariation(curr.avgEngagement, prev.avgEngagement);

  const authorityScore = calcAuthorityScore(profile, periodPosts);
  const gaugeData = [{ value: authorityScore, fill: scoreColor(authorityScore) }];
  const engContext = getEngagementContext(curr.avgEngagement);
  const scoreDiagnosis = getScoreDiagnosis(authorityScore);

  return (
    <div className="space-y-6">
      {/* Period selector */}
      <div className="flex flex-wrap gap-2">
        {PERIODS.map(p => (
          <Button
            key={p.days}
            size="sm"
            variant={periodDays === p.days ? "default" : "outline"}
            onClick={() => setPeriodDays(p.days)}
          >
            {p.label}
          </Button>
        ))}
      </div>

      {/* Score + Profile + Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        {/* Authority Score */}
        <Card className="border-border/50">
          <CardHeader className="pb-1">
            <CardTitle className="text-sm">Score de Autoridade B2B</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col items-center pb-4">
            <RadialBarChart
              width={140}
              height={140}
              cx={70}
              cy={70}
              innerRadius={50}
              outerRadius={65}
              data={gaugeData}
              startAngle={180}
              endAngle={0}
              barSize={12}
            >
              <PolarAngleAxis type="number" domain={[0, 100]} angleAxisId={0} tick={false} />
              <RadialBar background dataKey="value" cornerRadius={6} />
              <text x={70} y={65} textAnchor="middle" dominantBaseline="middle" className="fill-foreground font-bold text-2xl">
                {authorityScore}
              </text>
              <text x={70} y={82} textAnchor="middle" className="fill-muted-foreground text-[10px]">
                /100
              </text>
            </RadialBarChart>
            <p className="text-xs text-muted-foreground text-center mt-1 px-2">{scoreDiagnosis}</p>
          </CardContent>
        </Card>

        <IGProfileCard profile={profile} />

        <IGMetricCard
          title="Curtidas"
          value={curr.totalLikes.toLocaleString("pt-BR")}
          subtitle={`Média: ${periodPosts.length ? Math.round(curr.totalLikes / periodPosts.length).toLocaleString("pt-BR") : 0}/post`}
          gradient="from-pink-500 to-rose-500"
          variation={likesVar}
        />
        <IGMetricCard
          title="Comentários"
          value={curr.totalComments.toLocaleString("pt-BR")}
          subtitle={`Média: ${periodPosts.length ? Math.round(curr.totalComments / periodPosts.length).toLocaleString("pt-BR") : 0}/post`}
          gradient="from-violet-500 to-purple-500"
          variation={commentsVar}
        />
        <IGMetricCard
          title="Engajamento Médio"
          value={`${curr.avgEngagement.toFixed(2)}%`}
          subtitle="(curtidas + comentários) / seguidores"
          gradient="from-emerald-500 to-teal-500"
          variation={engVar}
        />
      </div>

      {/* Engagement context insight */}
      <div className={`rounded-lg border px-4 py-3 text-sm ${engContext.colorClass} bg-muted/30 border-border/50`}>
        <span className="font-semibold">{engContext.label}:</span> {engContext.insight}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <IGEngagementChart posts={periodPosts.slice(0, 10)} />
        <IGMediaTypeChart posts={periodPosts} />
      </div>

      {/* Posts Grid */}
      <IGPostsGrid posts={periodPosts} />
    </div>
  );
}
