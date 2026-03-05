import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { PieChart, Pie, Cell } from "recharts";
import type { IGPost } from "./InstagramDashboard";

const COLORS = ["hsl(218, 100%, 52%)", "hsl(340, 82%, 52%)", "hsl(160, 84%, 39%)"];
const LABELS: Record<string, string> = {
  IMAGE: "Imagem",
  VIDEO: "Vídeo",
  CAROUSEL_ALBUM: "Carrossel",
};

const chartConfig: ChartConfig = {
  IMAGE: { label: "Imagem", color: COLORS[0] },
  VIDEO: { label: "Vídeo", color: COLORS[1] },
  CAROUSEL_ALBUM: { label: "Carrossel", color: COLORS[2] },
};

export function IGMediaTypeChart({ posts }: { posts: IGPost[] }) {
  const counts: Record<string, number> = {};
  posts.forEach((p) => {
    counts[p.media_type] = (counts[p.media_type] || 0) + 1;
  });

  const data = Object.entries(counts).map(([type, count]) => ({
    name: LABELS[type] || type,
    value: count,
    type,
  }));

  return (
    <Card className="border-border/50">
      <CardHeader className="pb-2">
        <CardTitle className="text-base">Tipos de Mídia</CardTitle>
      </CardHeader>
      <CardContent>
        <ChartContainer config={chartConfig} className="h-[250px] w-full">
          <PieChart>
            <ChartTooltip content={<ChartTooltipContent />} />
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="50%"
              outerRadius={90}
              label={({ name, percent }) =>
                `${name} ${(percent * 100).toFixed(0)}%`
              }
            >
              {data.map((entry, i) => (
                <Cell
                  key={entry.type}
                  fill={COLORS[i % COLORS.length]}
                />
              ))}
            </Pie>
          </PieChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}
