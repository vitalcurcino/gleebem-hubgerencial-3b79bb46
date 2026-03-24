import { useState, useRef, useEffect, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "../../ui/card";
import { Button } from "../../ui/button";
import { Input } from "../../ui/input";
import { Skeleton } from "../../ui/skeleton";
import { Badge } from "../../ui/badge";
import { toast } from "../../ui/sonner";
import { Brain, Calendar, FileText, Sparkles, Send, Copy, MessageCircle } from "lucide-react";
import ReactMarkdown from "react-markdown";
import { supabase } from "../../../integrations/supabase/client";
import type { IGProfile, IGPost } from "./InstagramDashboard";
import {
  analyzeByFormat,
  analyzeBestTimes,
  analyzeTopics,
  analyzeAngles,
  analyzeFunnel,
  calcMetrics,
  calcAuthorityScore,
} from "./igUtils";
import jsPDF from "jspdf";

type AIAction = "analysis" | "pauta" | "report" | "chat";
type ChatMessage = { role: "user" | "assistant"; content: string };

const SUGGESTED_QUESTIONS = [
  "Por que meus vÃƒÂ­deos performam melhor?",
  "Qual ÃƒÂ¢ngulo devo priorizar esse mÃƒÂªs?",
  "O que o Raimundo quer ver que ainda nÃƒÂ£o estou postando?",
  "Como aumentar minha taxa de engajamento em 30 dias?",
];

export function IGAIStrategyTab({ profile, posts }: { profile: IGProfile | null; posts: IGPost[] }) {
  const [loading, setLoading] = useState<AIAction | null>(null);
  const [analysisResult, setAnalysisResult] = useState<string | null>(null);
  const [pautaResult, setPautaResult] = useState<string | null>(null);
  const [reportResult, setReportResult] = useState<string | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState("");
  const chatEndRef = useRef<HTMLDivElement>(null);

  const followers = profile?.followers_count || 1;
  const metrics = calcMetrics(posts, followers);
  const formatData = analyzeByFormat(posts);
  const timeData = analyzeBestTimes(posts);
  const topicData = analyzeTopics(posts);
  const angleData = analyzeAngles(posts);
  const funnelDist = analyzeFunnel(posts);
  const authorityScore = calcAuthorityScore(profile, posts);
  const bestFormat = formatData.length ? formatData.reduce((best, f) => (f.avgEngagement > best.avgEngagement ? f : best), formatData[0]) : null;
  const bestAngle = useMemo(() => angleData.filter(a => a.count > 0).sort((a, b) => b.avgEngagement - a.avgEngagement)[0] || null, [angleData]);
  const bestPost = useMemo(() => posts.length ? [...posts].sort((a, b) => (b.like_count + b.comments_count) - (a.like_count + a.comments_count))[0] : null, [posts]);
  const worstPost = useMemo(() => posts.length ? [...posts].sort((a, b) => (a.like_count + a.comments_count) - (b.like_count + b.comments_count))[0] : null, [posts]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages]);

  function buildPayload(action: AIAction, userMessage?: string) {
    return {
      action,
      profile: profile ? { username: profile.username, followers_count: profile.followers_count, media_count: profile.media_count } : null,
      metrics: {
        totalLikes: metrics.totalLikes,
        totalComments: metrics.totalComments,
        avgEngagement: metrics.avgEngagement.toFixed(2),
        postCount: posts.length,
        authorityScore,
      },
      formatAnalysis: formatData.map(f => ({ type: f.type, label: f.label, count: f.count, avgLikes: f.avgLikes, avgComments: f.avgComments, avgEngagement: f.avgEngagement })),
      bestFormat: bestFormat ? { type: bestFormat.type, label: bestFormat.label, avgEngagement: bestFormat.avgEngagement } : null,
      bestDay: timeData.bestDay,
      bestHour: timeData.bestHour,
      topTopics: topicData.slice(0, 5),
      angleData: angleData.map(a => ({ id: a.id, label: a.label, count: a.count, avgEngagement: a.avgEngagement })),
      funnelDistribution: funnelDist,
      bestPost: bestPost ? { caption: bestPost.caption, like_count: bestPost.like_count, comments_count: bestPost.comments_count } : null,
      worstPost: worstPost ? { caption: worstPost.caption, like_count: worstPost.like_count, comments_count: worstPost.comments_count } : null,
      bestAngle: bestAngle ? { label: bestAngle.label } : null,
      ...(action === "chat" ? { chatHistory: chatMessages, userMessage } : {}),
    };
  }

  async function callAI(action: AIAction, userMessage?: string) {
    setLoading(action);
    try {
      const { data, error } = await supabase.functions.invoke("instagram-ai-strategy", {
        body: buildPayload(action, userMessage),
      });

      if (error) throw error;
      const text = data?.text || data?.content || "";

      switch (action) {
        case "analysis": setAnalysisResult(text); break;
        case "pauta": setPautaResult(text); break;
        case "report": setReportResult(text); break;
        case "chat":
          setChatMessages(prev => [...prev, { role: "assistant", content: text }]);
          break;
      }

      if (action !== "chat") toast.success("AnÃƒÂ¡lise gerada com sucesso!");
    } catch (err: any) {
      console.error("AI error:", err);
      toast.error("Erro ao gerar anÃƒÂ¡lise: " + (err.message || "Erro desconhecido"));
      if (action === "chat") {
        setChatMessages(prev => [...prev, { role: "assistant", content: "Desculpe, ocorreu um erro. Tente novamente." }]);
      }
    } finally {
      setLoading(null);
    }
  }

  function handleSendChat() {
    if (!chatInput.trim()) return;
    const msg = chatInput.trim();
    setChatInput("");
    setChatMessages(prev => [...prev, { role: "user", content: msg }]);
    callAI("chat", msg);
  }

  function copyToClipboard(text: string) {
    navigator.clipboard.writeText(text);
    toast.success("Copiado para a ÃƒÂ¡rea de transferÃƒÂªncia!");
  }

  function downloadPDF() {
    if (!reportResult) return;
    const doc = new jsPDF();
    const margin = 20;
    const pageWidth = doc.internal.pageSize.getWidth();
    const maxWidth = pageWidth - margin * 2;

    doc.setFont("helvetica", "bold");
    doc.setFontSize(18);
    doc.text("Gleebem Ã¢â‚¬â€ RelatÃƒÂ³rio Instagram", margin, 25);

    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    const monthLabel = new Date().toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
    doc.text(`PerÃƒÂ­odo: ${monthLabel}`, margin, 33);

    doc.setDrawColor(200);
    doc.line(margin, 36, pageWidth - margin, 36);

    doc.setFontSize(11);
    doc.setFont("helvetica", "bold");
    doc.text("MÃƒÂ©tricas em Destaque", margin, 44);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    const metricsLines = [
      `Posts analisados: ${posts.length}`,
      `Total de curtidas: ${metrics.totalLikes.toLocaleString("pt-BR")}`,
      `Total de comentÃƒÂ¡rios: ${metrics.totalComments.toLocaleString("pt-BR")}`,
      `Taxa de engajamento: ${metrics.avgEngagement.toFixed(2)}%`,
      `Score de autoridade B2B: ${authorityScore}/100`,
      `Melhor formato: ${bestFormat?.label || "Ã¢â‚¬â€"}`,
      `Melhor dia: ${timeData.bestDay?.day || "Ã¢â‚¬â€"} | Melhor horÃƒÂ¡rio: ${timeData.bestHour?.hour ?? "Ã¢â‚¬â€"}h`,
      `Melhor ÃƒÂ¢ngulo: ${bestAngle?.label || "Ã¢â‚¬â€"}`,
    ];
    let y = 50;
    metricsLines.forEach(line => { doc.text(line, margin, y); y += 6; });

    y += 6;
    doc.line(margin, y, pageWidth - margin, y);
    y += 8;

    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.text("AnÃƒÂ¡lise Narrativa", margin, y);
    y += 6;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);

    const cleanText = reportResult.replace(/[#*_]/g, "");
    const lines = doc.splitTextToSize(cleanText, maxWidth);
    lines.forEach((line: string) => {
      if (y > 280) { doc.addPage(); y = 20; }
      doc.text(line, margin, y);
      y += 5;
    });

    doc.save(`gleebem-instagram-${new Date().toISOString().slice(0, 7)}.pdf`);
    toast.success("PDF baixado!");
  }

  return (
    <div className="space-y-6">
      {/* Strategic Analysis */}
      <Card className="border-border/50">
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Brain className="h-5 w-5 text-primary" /> AnÃƒÂ¡lise EstratÃƒÂ©gica
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-2 flex-wrap">
            <Button onClick={() => callAI("analysis")} disabled={loading !== null}>
              <Sparkles className="h-4 w-4 mr-2" />
              {loading === "analysis" ? "Analisando dados da Gleebem..." : "Gerar AnÃƒÂ¡lise EstratÃƒÂ©gica"}
            </Button>
            {analysisResult && (
              <Button variant="outline" size="sm" onClick={() => copyToClipboard(analysisResult)}>
                <Copy className="h-4 w-4 mr-1" /> Copiar
              </Button>
            )}
          </div>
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
            <Calendar className="h-5 w-5 text-primary" /> Gerador de Pauta Semanal
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-2 flex-wrap">
            <Button onClick={() => callAI("pauta")} disabled={loading !== null}>
              <Sparkles className="h-4 w-4 mr-2" />
              {loading === "pauta" ? "Analisando dados da Gleebem..." : "Gerar Pauta da PrÃƒÂ³xima Semana"}
            </Button>
            {pautaResult && (
              <Button variant="outline" size="sm" onClick={() => copyToClipboard(pautaResult)}>
                <Copy className="h-4 w-4 mr-1" /> Copiar
              </Button>
            )}
          </div>
          {loading === "pauta" && <Skeleton className="h-40 rounded-lg" />}
          {pautaResult && (
            <div className="prose prose-sm dark:prose-invert max-w-none bg-muted/30 rounded-lg p-4 border border-border/50">
              <ReactMarkdown>{pautaResult}</ReactMarkdown>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Chat with Analyst */}
      <Card className="border-border/50">
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <MessageCircle className="h-5 w-5 text-primary" /> Chat com Analista IA
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Suggested questions */}
          {chatMessages.length === 0 && (
            <div className="flex flex-wrap gap-2">
              {SUGGESTED_QUESTIONS.map(q => (
                <Badge
                  key={q}
                  variant="outline"
                  className="cursor-pointer hover:bg-primary/10 transition-colors"
                  onClick={() => {
                    setChatMessages([{ role: "user", content: q }]);
                    callAI("chat", q);
                  }}
                >
                  {q}
                </Badge>
              ))}
            </div>
          )}

          {/* Chat messages */}
          {chatMessages.length > 0 && (
            <div className="max-h-96 overflow-y-auto space-y-3 rounded-lg border border-border/50 p-4 bg-muted/20">
              {chatMessages.map((msg, i) => (
                <div key={i} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                  <div className={`max-w-[80%] rounded-lg p-3 text-sm ${msg.role === "user" ? "bg-primary text-primary-foreground" : "bg-muted"}`}>
                    {msg.role === "assistant" ? (
                      <div className="prose prose-sm dark:prose-invert max-w-none">
                        <ReactMarkdown>{msg.content}</ReactMarkdown>
                      </div>
                    ) : msg.content}
                  </div>
                </div>
              ))}
              {loading === "chat" && (
                <div className="flex justify-start">
                  <Skeleton className="h-16 w-3/4 rounded-lg" />
                </div>
              )}
              <div ref={chatEndRef} />
            </div>
          )}

          {/* Input */}
          <div className="flex gap-2">
            <Input
              placeholder="Pergunte sobre os dados do Instagram..."
              value={chatInput}
              onChange={e => setChatInput(e.target.value)}
              onKeyDown={e => e.key === "Enter" && handleSendChat()}
              disabled={loading === "chat"}
            />
            <Button onClick={handleSendChat} disabled={loading === "chat" || !chatInput.trim()} size="icon">
              <Send className="h-4 w-4" />
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Monthly Report */}
      <Card className="border-border/50">
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <FileText className="h-5 w-5 text-primary" /> RelatÃƒÂ³rio Executivo Mensal
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-2 flex-wrap">
            <Button onClick={() => callAI("report")} disabled={loading !== null}>
              <Sparkles className="h-4 w-4 mr-2" />
              {loading === "report" ? "Analisando dados da Gleebem..." : "Gerar RelatÃƒÂ³rio do MÃƒÂªs"}
            </Button>
            {reportResult && (
              <>
                <Button variant="outline" onClick={downloadPDF}>
                  <FileText className="h-4 w-4 mr-2" /> Baixar PDF
                </Button>
                <Button variant="outline" size="sm" onClick={() => copyToClipboard(reportResult)}>
                  <Copy className="h-4 w-4 mr-1" /> Copiar
                </Button>
              </>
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
