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

// ── Authority Score (updated formula) ──
export function calcAuthorityScore(profile: IGProfile | null, posts: IGPost[]) {
  if (!profile || posts.length === 0) return 0;
  const totalEng = posts.reduce((s, p) => s + (p.like_count || 0) + (p.comments_count || 0), 0);
  const engagementRate = (totalEng / (profile.followers_count * posts.length)) * 100;
  const last30 = posts.filter(p => (Date.now() - new Date(p.timestamp).getTime()) < 30 * 24 * 60 * 60 * 1000);
  const consistency = Math.min((last30.length / 12) * 100, 100);
  const formats = new Set(posts.map(p => p.media_type)).size;
  const diversity = (formats / 3) * 100;
  return Math.min(100, Math.max(0, Math.round(engagementRate * 15 + consistency * 0.35 + diversity * 0.15)));
}

// ── Engagement Context ──
export function getEngagementContext(rate: number): { label: string; colorClass: string; insight: string } {
  if (rate < 1) return {
    label: "Crítico",
    colorClass: "text-red-400",
    insight: "Abaixo de 1% — o conteúdo não está conectando com o Raimundo. Revise ângulos e formatos.",
  };
  if (rate < 2) return {
    label: "Abaixo do esperado",
    colorClass: "text-yellow-400",
    insight: "Entre 1–2% — há potencial, mas falta consistência nos temas que geram autoridade B2B.",
  };
  if (rate < 4) return {
    label: "Saudável",
    colorClass: "text-emerald-400",
    insight: "Entre 2–4% — bom para B2B. Foque em identificar quais ângulos puxam esse número.",
  };
  return {
    label: "Referência de mercado",
    colorClass: "text-cyan-400",
    insight: "Acima de 4% — excelente. Documente o que está funcionando e replique.",
  };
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

export function getFormatRecommendation(analysis: FormatAnalysis[]): string {
  if (analysis.length < 2) return "";
  const sorted = [...analysis].sort((a, b) => b.avgEngagement - a.avgEngagement);
  const best = sorted[0];
  const worst = sorted[sorted.length - 1];
  const ratio = worst.avgEngagement > 0 ? (best.avgEngagement / worst.avgEngagement).toFixed(1) : "∞";
  return `${best.label} geram ${ratio}x mais engajamento que ${worst.label}. Para o Raimundo, que consome conteúdo rápido no Instagram, priorize ${best.label}.`;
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

// ── Angle Classifier ──
export const GLEEBEM_ANGLES = [
  { id: 1, label: "Redução de custos", keywords: ["custo", "economia", "caro", "barato", "investimento", "retorno", "roi", "economizar", "gasto"] },
  { id: 2, label: "Retenção de talentos", keywords: ["talento", "retenção", "turnover", "rotatividade", "perder", "funcionário", "colaborador", "equipe"] },
  { id: 3, label: "NR-1 / Conformidade", keywords: ["nr-1", "nr1", "norma", "conformidade", "multa", "auditoria", "obrigação", "lei", "regulamentação"] },
  { id: 4, label: "Telemedicina 24/7", keywords: ["consulta", "médico", "telemedicina", "atendimento", "online", "24h", "especialista", "teleconsulta"] },
  { id: 5, label: "Cases e resultados", keywords: ["case", "resultado", "empresa", "reduziu", "aumentou", "conseguiu", "prova", "exemplo"] },
  { id: 6, label: "Bem-estar e produtividade", keywords: ["bem-estar", "saúde mental", "produtividade", "motivação", "burnout", "stress", "feliz", "qualidade"] },
  { id: 7, label: "IA e dados estratégicos", keywords: ["dados", "relatório", "inteligência", "ia", "analytics", "dashboard", "gestão", "indicador"] },
  { id: 8, label: "Alternativa ao plano", keywords: ["plano", "convênio", "unimed", "alternativa", "diferente", "substituir", "trocar", "tradicional"] },
];

export type AngleAnalysis = {
  id: number;
  label: string;
  count: number;
  totalEngagement: number;
  avgEngagement: number;
};

export function classifyAngle(caption: string): typeof GLEEBEM_ANGLES[0] | null {
  if (!caption) return null;
  const lower = caption.toLowerCase();
  let best: typeof GLEEBEM_ANGLES[0] | null = null;
  let bestScore = 0;
  for (const angle of GLEEBEM_ANGLES) {
    const score = angle.keywords.filter(k => lower.includes(k)).length;
    if (score > bestScore) { bestScore = score; best = angle; }
  }
  return bestScore > 0 ? best : null;
}

export function analyzeAngles(posts: IGPost[]): AngleAnalysis[] {
  const angleMap: Record<number, { count: number; totalEngagement: number }> = {};
  GLEEBEM_ANGLES.forEach(a => { angleMap[a.id] = { count: 0, totalEngagement: 0 }; });

  posts.forEach(p => {
    const angle = classifyAngle(p.caption || "");
    if (angle) {
      angleMap[angle.id].count += 1;
      angleMap[angle.id].totalEngagement += (p.like_count || 0) + (p.comments_count || 0);
    }
  });

  return GLEEBEM_ANGLES.map(a => ({
    id: a.id,
    label: a.label,
    count: angleMap[a.id].count,
    totalEngagement: angleMap[a.id].totalEngagement,
    avgEngagement: angleMap[a.id].count > 0 ? angleMap[a.id].totalEngagement / angleMap[a.id].count : 0,
  }));
}

// ── Funnel Classifier ──
export type FunnelStage = "topo" | "meio" | "fundo";

export function classifyFunnelStage(caption: string): FunnelStage {
  const lower = (caption || "").toLowerCase();
  if (lower.includes("clique") || lower.includes("acesse") || lower.includes("contrate") || lower.includes("fale com") || lower.includes("link na bio") || lower.includes("agende")) return "fundo";
  if (lower.includes("case") || lower.includes("resultado") || lower.includes("reduziu") || lower.includes("diagnóstico") || lower.includes("webinar") || lower.includes("análise")) return "meio";
  return "topo";
}

export function analyzeFunnel(posts: IGPost[]): { topo: number; meio: number; fundo: number } {
  if (posts.length === 0) return { topo: 0, meio: 0, fundo: 0 };
  const counts = { topo: 0, meio: 0, fundo: 0 };
  posts.forEach(p => {
    counts[classifyFunnelStage(p.caption || "")] += 1;
  });
  return {
    topo: Math.round((counts.topo / posts.length) * 100),
    meio: Math.round((counts.meio / posts.length) * 100),
    fundo: Math.round((counts.fundo / posts.length) * 100),
  };
}

export function getFunnelDiagnosis(dist: { topo: number; meio: number; fundo: number }): string {
  if (dist.topo > 70) return "Você educa mas não converte. Adicione mais posts de meio e fundo de funil.";
  if (dist.fundo > 50) return "Excesso de posts comerciais pode afastar seguidores no topo do funil.";
  return "Distribuição saudável de funil. Continue equilibrando educação, cases e conversão.";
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

// ── Score diagnosis ──
export function getScoreDiagnosis(score: number): string {
  if (score >= 70) return "Excelente presença B2B. Mantenha a consistência e documente o que funciona.";
  if (score >= 40) return "Presença em construção. Aumente a consistência de postagem e diversifique formatos.";
  return "Presença fraca. Priorize frequência de postagem e ângulos que conectam com o Raimundo.";
}
