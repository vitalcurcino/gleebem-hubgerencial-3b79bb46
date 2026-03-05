import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/sonner";
import { Brain, Calendar, FileText, Sparkles } from "lucide-react";
import ReactMarkdown from "react-markdown";
import { supabase } from "@/integrations/supabase/client";
import type { IGProfile, IGPost } from "./InstagramDashboard";
import { analyzeByFormat, analyzeBestTimes, analyzeTopics, calcMetrics } from "./igUtils";
import jsPDF from "jspdf";

type AIAction = "analysis" | "pauta" | "report";

export function IGAIStrategyTab({ profile, posts }: { profile: IGProfile | null; posts: IGPost[] }) {
  const [loading, setLoading] = useState<AIAction | null>(null);
  const [analysisResult, setAnalysisResult] = useState<string | null>(null);
  const [pautaResult, setPautaResult] = useState<string | null>(null);
  const [reportResult, setReportResult] = useState<string | null>(null);

  const followers = profile?.followers_count || 1;
  const metrics = calcMetrics(posts, followers);
  const formatData = analyzeByFormat(posts);
  const timeData = analyzeBestTimes(posts);
  const topicData = analyzeTopics(posts);
  const bestFormat = formatData.reduce((best, f) => (f.avgEngagement > best.avgEngagement ? f : best), formatData[0]);

  async function callAI(action: AIAction) {
    setLoading(action);
    try {
      const { data, error } = await supabase.functions.invoke("instagram-ai-strategy", {
        body: {
          action,
          profile: profile ? {
            username: profile.username,
            followers_count: profile.followers_count,
            media_count: profile.media_count,
          } : null,
          metrics: {
            totalLikes: metrics.totalLikes,
            totalComments: metrics.totalComments,
            avgEngagement: metrics.avgEngagement.toFixed(2),
            postCount: posts.length,
          },
          formatAnalysis: formatData.map(f => ({
            type: f.type,
            label: f.label,
            count: f.count,
            avgLikes: f.avgLikes,
            avgComments: f.avgComments,
            avgEngagement: f.avgEngagement,
          })),
          bestFormat: bestFormat ? { type: bestFormat.type, label: bestFormat.label, avgEngagement: bestFormat.avgEngagement } : null,
          bestDay: timeData.bestDay,
          bestHour: timeData.bestHour,
          topTopics: topicData.slice(0, 5),
        },
      });

      if (error) throw error;
      const text = data?.text || data?.content || "";

      switch (action) {
        case "analysis": setAnalysisResult(text); break;
        case "pauta": setPautaResult(text); break;
        case "report":
          setReportResult(text);
          break;
      }

      toast.success("Análise gerada com sucesso!");
    } catch (err: any) {
      console.error("AI error:", err);
      toast.error("Erro ao gerar análise: " + (err.message || "Erro desconhecido"));
    } finally {
      setLoading(null);
    }
  }

  function downloadPDF() {
    if (!reportResult) return;
    const doc = new jsPDF();
    const margin = 20;
    const pageWidth = doc.internal.pageSize.getWidth();
    const maxWidth = pageWidth - margin * 2;

    doc.setFont("helvetica", "bold");
    doc.setFontSize(18);
    doc.text("Gleebem — Relatório Instagram", margin, 25);

    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    const monthLabel = new Date().toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
    doc.text(`Período: ${monthLabel}`, margin, 33);

    doc.setDrawColor(200);
    doc.line(margin, 36, pageWidth - margin, 36);

    // Metrics summary
    doc.setFontSize(11);
    doc.setFont("helvetica", "bold");
    doc.text("Métricas em Destaque", margin, 44);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    const metricsLines = [
      `Posts analisados: ${posts.length}`,
      `Total de curtidas: ${metrics.totalLikes.toLocaleString("pt-BR")}`,
      `Total de comentários: ${metrics.totalComments.toLocaleString("pt-BR")}`,
      `Taxa de engajamento: ${metrics.avgEngagement.toFixed(2)}%`,
      `Melhor formato: ${bestFormat?.label || "—"}`,
      `Melhor dia: ${timeData.bestDay?.day || "—"} | Melhor horário: ${timeData.bestHour?.hour ?? "—"}h`,
    ];
    let y = 50;
    metricsLines.forEach(line => {
      doc.text(line, margin, y);
      y += 6;
    });

    y += 6;
    doc.line(margin, y, pageWidth - margin, y);
    y += 8;

    // Report text
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.text("Análise Narrativa", margin, y);
    y += 6;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);

    const cleanText = reportResult.replace(/[#*_]/g, "");
    const lines = doc.splitTextToSize(cleanText, maxWidth);
    lines.forEach((line: string) => {
      if (y > 280) {
        doc.addPage();
        y = 20;
      }
      doc.text(line, margin, y);
      y += 5;
    });

    doc.save(`gleebem-instagram-${new Date().toISOString().slice(0, 7)}.pdf`);
    toast.success("PDF baixado!");
  }

  return (
    <div className="space-y-6">
      {/* Analysis */}
      <Card className="border-border/50">
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Brain className="h-5 w-5 text-primary" /> Análise Estratégica
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <Button onClick={() => callAI("analysis")} disabled={loading !== null}>
            <Sparkles className="h-4 w-4 mr-2" />
            {loading === "analysis" ? "Gerando..." : "Gerar Análise Estratégica"}
          </Button>
          {loading === "analysis" && <Skeleton className="h-40 rounded-lg" />}
          {analysisResult && (
            <div className="prose prose-sm dark:prose-invert max-w-none bg-muted/30 rounded-lg p-4 border border-border/50">
              <ReactMarkdown>{analysisResult}</ReactMarkdown>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Weekly Pauta */}
      <Card className="border-border/50">
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Calendar className="h-5 w-5 text-primary" /> Pauta Semanal
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <Button onClick={() => callAI("pauta")} disabled={loading !== null}>
            <Sparkles className="h-4 w-4 mr-2" />
            {loading === "pauta" ? "Gerando..." : "Gerar Pauta da Semana"}
          </Button>
          {loading === "pauta" && <Skeleton className="h-40 rounded-lg" />}
          {pautaResult && (
            <div className="prose prose-sm dark:prose-invert max-w-none bg-muted/30 rounded-lg p-4 border border-border/50">
              <ReactMarkdown>{pautaResult}</ReactMarkdown>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Monthly Report */}
      <Card className="border-border/50">
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <FileText className="h-5 w-5 text-primary" /> Relatório Mensal
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-2 flex-wrap">
            <Button onClick={() => callAI("report")} disabled={loading !== null}>
              <Sparkles className="h-4 w-4 mr-2" />
              {loading === "report" ? "Gerando..." : "Gerar Relatório do Mês"}
            </Button>
            {reportResult && (
              <Button variant="outline" onClick={downloadPDF}>
                <FileText className="h-4 w-4 mr-2" /> Baixar PDF
              </Button>
            )}
          </div>
          {loading === "report" && <Skeleton className="h-40 rounded-lg" />}
          {reportResult && (
            <div className="prose prose-sm dark:prose-invert max-w-none bg-muted/30 rounded-lg p-4 border border-border/50">
              <ReactMarkdown>{reportResult}</ReactMarkdown>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
