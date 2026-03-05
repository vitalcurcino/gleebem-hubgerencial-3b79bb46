import type { IGPost, IGProfile } from "./InstagramDashboard";

// ── Period filtering ──
export function getPeriodPosts(posts: IGPost[], days: number) {
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - days);
  return posts.filter(p => new Date(p.timestamp) > cutoff);
}

export function calcVariation(current: number, previous: number): { label: string; positive: boolean } {
  if (previous === 0) return { label: current > 0 ? "▲ 100%" : "—", positive: true };
  const pct = ((current - previous) / previous) * 100;
  return {
    label: `${pct > 0 ? "▲" : "▼"} ${Math.abs(pct).toFixed(1)}%`,
    positive: pct >= 0,
  };
}

// ── Authority Score ──
export function calcAuthorityScore(profile: IGProfile | null, posts: IGPost[]) {
  if (!profile || posts.length === 0) return 0;
  const totalEng = posts.reduce((s, p) => s + (p.like_count || 0) + (p.comments_count || 0), 0);
  const engagementRate = (totalEng / (profile.followers_count * posts.length)) * 100;
  const postingConsistency = Math.min(posts.length / 12, 1) * 100;
  return Math.min(100, Math.max(0, Math.round(engagementRate * 40 + postingConsistency * 0.3 + 30)));
}

// ── Format Analysis ──
export type FormatAnalysis = {
  type: string;
  label: string;
  count: number;
  avgLikes: number;
  avgComments: number;
  avgEngagement: number;
};

const FORMAT_LABELS: Record<string, string> = {
  IMAGE: "Imagem",
  VIDEO: "Vídeo",
  CAROUSEL_ALBUM: "Carrossel",
};

export function analyzeByFormat(posts: IGPost[]): FormatAnalysis[] {
  const groups: Record<string, IGPost[]> = {};
  posts.forEach(p => {
    if (!groups[p.media_type]) groups[p.media_type] = [];
    groups[p.media_type].push(p);
  });

  return Object.entries(groups).map(([type, items]) => ({
    type,
    label: FORMAT_LABELS[type] || type,
    count: items.length,
    avgLikes: Math.round(items.reduce((s, p) => s + (p.like_count || 0), 0) / items.length),
    avgComments: Math.round(items.reduce((s, p) => s + (p.comments_count || 0), 0) / items.length),
    avgEngagement: Math.round(items.reduce((s, p) => s + (p.like_count || 0) + (p.comments_count || 0), 0) / items.length),
  }));
}

// ── Best Days / Hours ──
export type TimeAnalysis = {
  byDay: Record<string, { totalEngagement: number; count: number }>;
  byHour: Record<number, { totalEngagement: number; count: number }>;
  bestDay: { day: string; avg: number } | null;
  bestHour: { hour: number; avg: number } | null;
};

const DAY_NAMES = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

export function analyzeBestTimes(posts: IGPost[]): TimeAnalysis {
  const byDay: Record<string, { totalEngagement: number; count: number }> = {};
  const byHour: Record<number, { totalEngagement: number; count: number }> = {};

  posts.forEach(p => {
    const date = new Date(p.timestamp);
    const day = DAY_NAMES[date.getDay()];
    const hour = date.getHours();
    const engagement = (p.like_count || 0) + (p.comments_count || 0);

    if (!byDay[day]) byDay[day] = { totalEngagement: 0, count: 0 };
    byDay[day].totalEngagement += engagement;
    byDay[day].count += 1;

    if (!byHour[hour]) byHour[hour] = { totalEngagement: 0, count: 0 };
    byHour[hour].totalEngagement += engagement;
    byHour[hour].count += 1;
  });

  const dayEntries = Object.entries(byDay).map(([day, d]) => ({ day, avg: d.totalEngagement / d.count }));
  const hourEntries = Object.entries(byHour).map(([hour, d]) => ({ hour: Number(hour), avg: d.totalEngagement / d.count }));

  return {
    byDay,
    byHour,
    bestDay: dayEntries.sort((a, b) => b.avg - a.avg)[0] || null,
    bestHour: hourEntries.sort((a, b) => b.avg - a.avg)[0] || null,
  };
}

// ── Topic Analysis ──
export type TopicData = { word: string; count: number; avgEngagement: number };

export function analyzeTopics(posts: IGPost[]): TopicData[] {
  const stopWords = new Set([
    "de", "da", "do", "e", "a", "o", "que", "em", "para", "com", "uma", "um",
    "por", "se", "na", "no", "as", "os", "mais", "sua", "seu", "como", "mas",
    "ao", "das", "dos", "não", "isso", "esse", "essa", "nos", "esta", "este",
    "são", "tem", "pode", "sobre", "muito", "seus", "suas", "cada", "toda",
    "todo", "voce", "você", "nosso", "nossa", "nossos", "nossas",
  ]);

  const wordEngagement: Record<string, { count: number; totalEngagement: number }> = {};

  posts.forEach(p => {
    if (!p.caption) return;
    const engagement = (p.like_count || 0) + (p.comments_count || 0);
    const words = p.caption
      .toLowerCase()
      .replace(/[^a-záéíóúãõâêôàüç\s]/g, "")
      .split(/\s+/)
      .filter(w => w.length > 3 && !stopWords.has(w));

    const uniqueWords = [...new Set(words)];
    uniqueWords.forEach(word => {
      if (!wordEngagement[word]) wordEngagement[word] = { count: 0, totalEngagement: 0 };
      wordEngagement[word].count += 1;
      wordEngagement[word].totalEngagement += engagement;
    });
  });

  return Object.entries(wordEngagement)
    .map(([word, d]) => ({ word, count: d.count, avgEngagement: d.totalEngagement / d.count }))
    .filter(w => w.count >= 2)
    .sort((a, b) => b.avgEngagement - a.avgEngagement)
    .slice(0, 10);
}

// ── Calendar helpers ──
export function buildCalendarData(posts: IGPost[]) {
  const byDate: Record<string, IGPost[]> = {};
  posts.forEach(p => {
    const dateKey = new Date(p.timestamp).toISOString().split("T")[0];
    if (!byDate[dateKey]) byDate[dateKey] = [];
    byDate[dateKey].push(p);
  });
  return byDate;
}

// ── Next Slots ──
export function suggestNextSlots(bestDay: string | null, bestHour: number | null) {
  const dayMap: Record<string, number> = { Dom: 0, Seg: 1, Ter: 2, Qua: 3, Qui: 4, Sex: 5, Sáb: 6 };
  const targetDay = bestDay ? dayMap[bestDay] ?? 2 : 2;
  const targetHour = bestHour ?? 18;
  const suggestions: Date[] = [];
  const base = new Date();

  for (let week = 0; week < 4; week++) {
    const d = new Date(base);
    const diff = ((targetDay - d.getDay() + 7) % 7) || 7;
    d.setDate(d.getDate() + diff + week * 7);
    d.setHours(targetHour, 0, 0, 0);
    suggestions.push(d);
  }

  return suggestions;
}

// ── Metrics aggregation ──
export function calcMetrics(posts: IGPost[], followers: number) {
  const totalLikes = posts.reduce((s, p) => s + (p.like_count || 0), 0);
  const totalComments = posts.reduce((s, p) => s + (p.comments_count || 0), 0);
  const avgEngagement = posts.length && followers
    ? (((totalLikes + totalComments) / posts.length / followers) * 100)
    : 0;
  return { totalLikes, totalComments, avgEngagement };
}
