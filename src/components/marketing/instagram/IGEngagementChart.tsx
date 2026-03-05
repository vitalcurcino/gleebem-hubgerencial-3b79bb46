import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid } from "recharts";
import type { IGPost } from "./InstagramDashboard";

const chartConfig: ChartConfig = {
  likes: { label: "Curtidas", color: "hsl(340, 82%, 52%)" },
  comments: { label: "Comentários", color: "hsl(263, 70%, 50%)" },
};

export function IGEngagementChart({ posts }: { posts: IGPost[] }) {
  const data = [...posts].reverse().map((p, i) => ({
    name: `Post ${i + 1}`,
    likes: p.like_count || 0,
    comments: p.comments_count || 0,
  }));

  return (
    <Card className="border-border/50">
      <CardHeader className="pb-2">
        <CardTitle className="text-base">Engajamento por Post</CardTitle>
      </CardHeader>
      <CardContent>
        <ChartContainer config={chartConfig} className="h-[250px] w-full">
          <BarChart data={data}>
            <CartesianGrid strokeDasharray="3 3" className="stroke-border/30" />
            <XAxis dataKey="name" tick={{ fontSize: 11 }} />
            <YAxis tick={{ fontSize: 11 }} />
            <ChartTooltip content={<ChartTooltipContent />} />
            <Bar dataKey="likes" fill="var(--color-likes)" radius={[4, 4, 0, 0]} />
            <Bar dataKey="comments" fill="var(--color-comments)" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}
