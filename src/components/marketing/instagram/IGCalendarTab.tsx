import { useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Heart, MessageCircle, CalendarDays, Clock, Video, Image, Layers } from "lucide-react";
import type { IGPost } from "./InstagramDashboard";
import { buildCalendarData, analyzeBestTimes, analyzeByFormat, suggestNextSlots, classifyAngle, classifyFunnelStage } from "./igUtils";

const FORMAT_LABELS: Record<string, string> = { IMAGE: "Imagem", VIDEO: "Vídeo", CAROUSEL_ALBUM: "Carrossel" };
const FORMAT_ICONS: Record<string, React.ElementType> = { IMAGE: Image, VIDEO: Video, CAROUSEL_ALBUM: Layers };

export function IGCalendarTab({ posts }: { posts: IGPost[] }) {
  const calendarData = useMemo(() => buildCalendarData(posts), [posts]);
  const timeData = useMemo(() => analyzeBestTimes(posts), [posts]);
  const formatData = useMemo(() => analyzeByFormat(posts), [posts]);
  const bestFormat = formatData.length ? formatData.reduce((best, f) => (f.avgEngagement > best.avgEngagement ? f : best), formatData[0]) : null;
  const nextSlots = useMemo(
    () => suggestNextSlots(timeData.bestDay?.day || null, timeData.bestHour?.hour ?? null),
    [timeData]
  );

  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);
  const startPad = firstDay.getDay();
  const daysInMonth = lastDay.getDate();

  const cells: (number | null)[] = [];
  for (let i = 0; i < startPad; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);
  while (cells.length % 7 !== 0) cells.push(null);

  const dayHeaders = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
  const monthName = firstDay.toLocaleDateString("pt-BR", { month: "long", year: "numeric" });

  // Identify ideal slot days in current month
  const slotDateKeys = new Set(nextSlots.filter(s => s.getMonth() === month && s.getFullYear() === year).map(s => s.getDate()));

  return (
    <div className="space-y-6">
      {/* Calendar */}
      <Card className="border-border/50">
        <CardHeader className="pb-2">
          <CardTitle className="text-base capitalize flex items-center gap-2">
            <CalendarDays className="h-5 w-5" />
            {monthName}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <TooltipProvider>
            <div className="grid grid-cols-7 gap-1">
              {dayHeaders.map(d => (
                <div key={d} className="text-center text-xs font-medium text-muted-foreground py-1">{d}</div>
              ))}
              {cells.map((day, i) => {
                if (day === null) return <div key={`empty-${i}`} className="aspect-square" />;
                const dateKey = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
                const dayPosts = calendarData[dateKey] || [];
                const isToday = day === now.getDate();
                const isSlot = slotDateKeys.has(day) && dayPosts.length === 0 && day > now.getDate();

                return (
                  <div
                    key={dateKey}
                    className={`aspect-square rounded-md border text-xs flex flex-col items-center justify-center gap-0.5 transition-colors ${
                      isToday ? "border-primary bg-primary/5" : isSlot ? "border-dashed border-primary/40 bg-primary/5" : "border-border/30"
                    } ${dayPosts.length > 0 ? "bg-primary/10" : ""}`}
                  >
                    <span className={`${isToday ? "font-bold text-primary" : "text-muted-foreground"}`}>{day}</span>
                    {dayPosts.length > 0 && (
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <div className="flex gap-0.5">
                            {dayPosts.slice(0, 2).map(p => {
                              const thumb = p.media_type === "VIDEO" ? p.thumbnail_url : p.media_url;
                              return thumb ? (
                                <img key={p.id} src={thumb} alt="" className="w-4 h-4 rounded-sm object-cover" />
                              ) : (
                                <div key={p.id} className="w-4 h-4 rounded-sm bg-primary/30" />
                              );
                            })}
                            {dayPosts.length > 2 && <span className="text-[8px] text-muted-foreground">+{dayPosts.length - 2}</span>}
                          </div>
                        </TooltipTrigger>
                        <TooltipContent>
                          {dayPosts.map(p => {
                            const angle = classifyAngle(p.caption || "");
                            const funnel = classifyFunnelStage(p.caption || "");
                            return (
                              <div key={p.id} className="text-xs space-y-0.5">
                                <div className="flex items-center gap-2">
                                  <Heart className="h-3 w-3" /> {p.like_count}
                                  <MessageCircle className="h-3 w-3 ml-1" /> {p.comments_count}
                                </div>
                                {angle && <div className="text-muted-foreground">Ângulo: {angle.label}</div>}
                                <div className="text-muted-foreground">Funil: {funnel === "topo" ? "Topo" : funnel === "meio" ? "Meio" : "Fundo"}</div>
                              </div>
                            );
                          })}
                        </TooltipContent>
                      </Tooltip>
                    )}
                    {isSlot && <span className="text-[9px]">💡</span>}
                  </div>
                );
              })}
            </div>
          </TooltipProvider>
        </CardContent>
      </Card>

      {/* Next Slots */}
      <div>
        <h3 className="text-lg font-semibold mb-3 flex items-center gap-2">
          <Clock className="h-5 w-5" /> Próximos Slots Ideais
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {nextSlots.map((slot, i) => {
            const BestIcon = bestFormat ? FORMAT_ICONS[bestFormat.type] || Image : Image;
            return (
              <Card key={i} className="border-border/50">
                <CardContent className="p-4 space-y-2">
                  <p className="text-sm font-medium">
                    📅 {slot.toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "short" })}
                  </p>
                  <p className="text-lg font-bold text-primary">
                    {slot.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}
                  </p>
                  {bestFormat && (
                    <Badge variant="outline" className="gap-1">
                      <BestIcon className="h-3 w-3" />
                      Recomendado: {FORMAT_LABELS[bestFormat.type] || bestFormat.type}
                    </Badge>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </div>
  );
}
