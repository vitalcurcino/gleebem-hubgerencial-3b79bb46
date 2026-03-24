import { useState } from "react";
import { supabase } from "../../integrations/supabase/client";
import { Button } from "../ui/button";
import { Textarea } from "../ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../ui/tabs";
import { toast } from "sonner";
import { MessageSquare, Sparkles, Loader2 } from "lucide-react";
import ReactMarkdown from "react-markdown";

export function ObjectionAnalyzer() {
  const [conversationText, setConversationText] = useState("");
  const [analysis, setAnalysis] = useState("");
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState("analyze");

  const handleAnalyze = async (type: "analyze" | "counter") => {
    if (!conversationText.trim()) {
      toast.error("Digite uma conversa ou objeÃƒÂ§ÃƒÂ£o para analisar");
      return;
    }

    setLoading(true);
    setAnalysis("");

    try {
      const { data, error } = await supabase.functions.invoke("cic-analyze-objection", {
        body: { conversationText, type },
      });

      if (error) {
        if (error.message.includes("429")) {
          toast.error("Muitas requisiÃƒÂ§ÃƒÂµes. Aguarde um momento.");
        } else if (error.message.includes("402")) {
          toast.error("CrÃƒÂ©ditos esgotados. Adicione crÃƒÂ©ditos no workspace.");
        } else {
          toast.error("Erro ao analisar: " + error.message);
        }
        return;
      }

      setAnalysis(data.analysis);
    } catch (error: any) {
      console.error("Error:", error);
      toast.error("Erro ao processar anÃƒÂ¡lise");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" />
            AnÃƒÂ¡lise de ObjeÃƒÂ§ÃƒÂµes com IA
          </CardTitle>
          <CardDescription>
            Cole a conversa do WhatsApp ou descreva a objeÃƒÂ§ÃƒÂ£o para receber anÃƒÂ¡lise e sugestÃƒÂµes
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="analyze">Analisar Conversa</TabsTrigger>
              <TabsTrigger value="counter">Contornar ObjeÃƒÂ§ÃƒÂ£o</TabsTrigger>
            </TabsList>

            <TabsContent value="analyze" className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Cole a conversa completa</label>
                <Textarea
                  value={conversationText}
                  onChange={(e) => setConversationText(e.target.value)}
                  placeholder="Exemplo:&#10;&#10;Cliente: Estou interessado mas acho o preÃƒÂ§o alto...&#10;Vendedor: Entendo sua preocupaÃƒÂ§ÃƒÂ£o. Deixe me explicar o ROI...&#10;Cliente: Mas vocÃƒÂªs tÃƒÂªm case de empresas do meu segmento?"
                  rows={8}
                  className="resize-none"
                />
              </div>
              <Button
                onClick={() => handleAnalyze("analyze")}
                disabled={loading}
                className="w-full"
              >
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Analisando...
                  </>
                ) : (
                  <>
                    <MessageSquare className="mr-2 h-4 w-4" />
                    Analisar Conversa
                  </>
                )}
              </Button>
            </TabsContent>

            <TabsContent value="counter" className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Descreva a objeÃƒÂ§ÃƒÂ£o</label>
                <Textarea
                  value={conversationText}
                  onChange={(e) => setConversationText(e.target.value)}
                  placeholder='Exemplo: "O cliente disse que o preÃƒÂ§o estÃƒÂ¡ muito alto e que precisa avaliar com o time financeiro antes de avanÃƒÂ§ar."'
                  rows={6}
                  className="resize-none"
                />
              </div>
              <Button
                onClick={() => handleAnalyze("counter")}
                disabled={loading}
                className="w-full"
              >
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Gerando resposta...
                  </>
                ) : (
                  <>
                    <Sparkles className="mr-2 h-4 w-4" />
                    Gerar Resposta
                  </>
                )}
              </Button>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      {analysis && (
        <Card>
          <CardHeader>
            <CardTitle>Resultado da AnÃƒÂ¡lise</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="prose prose-sm max-w-none dark:prose-invert">
              <ReactMarkdown>{analysis}</ReactMarkdown>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
