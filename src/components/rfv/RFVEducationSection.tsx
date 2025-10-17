import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Clock, Repeat, DollarSign, Info } from "lucide-react";
import { RFVDetailsModal } from "./RFVDetailsModal";

const segmentos = [
  {
    nome: "Campeões",
    emoji: "🏆",
    descricao: "Clientes de alto valor, recentes e frequentes. Seus melhores clientes.",
    class: "bg-emerald-100 border-emerald-300 text-emerald-900"
  },
  {
    nome: "Fiéis",
    emoji: "💘",
    descricao: "Clientes leais com boa frequência. Potencial para se tornarem Campeões.",
    class: "bg-pink-100 border-pink-300 text-pink-900"
  },
  {
    nome: "Promissores",
    emoji: "🚀",
    descricao: "Clientes com bom potencial de crescimento e engajamento.",
    class: "bg-cyan-100 border-cyan-300 text-cyan-900"
  },
  {
    nome: "Em Potencial",
    emoji: "🌟",
    descricao: "Clientes recentes que precisam de incentivo para aumentar frequência.",
    class: "bg-teal-100 border-teal-300 text-teal-900"
  },
  {
    nome: "Novos",
    emoji: "🆕",
    descricao: "Clientes que acabaram de chegar. Foco em primeira boa experiência.",
    class: "bg-sky-100 border-sky-300 text-sky-900"
  },
  {
    nome: "Alto Risco",
    emoji: "🔥",
    descricao: "Clientes valiosos que estão inativos. Requer ação urgente de reativação.",
    class: "bg-red-100 border-red-300 text-red-900"
  },
  {
    nome: "Hibernando",
    emoji: "💤",
    descricao: "Clientes inativos há tempo. Avaliar custo-benefício de reativação.",
    class: "bg-zinc-100 border-zinc-300 text-zinc-900"
  },
  {
    nome: "Alerta",
    emoji: "⚠️",
    descricao: "Clientes em situação de atenção. Monitorar de perto.",
    class: "bg-orange-100 border-orange-300 text-orange-900"
  }
];

export const RFVEducationSection = () => {
  const [showDetailsModal, setShowDetailsModal] = useState(false);

  return (
    <>
      <Card className="mb-6 rounded-2xl shadow-sm bg-gradient-to-br from-white to-zinc-50">
        <CardHeader className="p-6">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div>
              <CardTitle className="text-xl flex items-center gap-2">
                <span className="text-2xl">📘</span>
                Entenda a Classificação RFV
              </CardTitle>
              <CardDescription className="mt-1">
                Conheça os pilares, scores e segmentos estratégicos que guiam suas ações
              </CardDescription>
            </div>
            <Button variant="outline" onClick={() => setShowDetailsModal(true)}>
              <Info className="h-4 w-4 mr-2" />
              Ver detalhes do cálculo
            </Button>
          </div>
        </CardHeader>

        <CardContent className="p-6 pt-0 space-y-8">
          {/* Bloco 1 - Pilares RFV */}
          <div>
            <h3 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide mb-4">
              Pilares RFV
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Card className="border-2 hover:shadow-md transition-shadow">
                <CardContent className="p-5">
                  <div className="flex items-start gap-3">
                    <div className="p-3 bg-blue-100 rounded-xl">
                      <Clock className="h-6 w-6 text-blue-600" />
                    </div>
                    <div className="flex-1">
                      <h4 className="font-semibold mb-1">Recência</h4>
                      <p className="text-sm text-muted-foreground">
                        Tempo desde a última interação. Clientes recentes têm maior propensão à conversão.
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-2 hover:shadow-md transition-shadow">
                <CardContent className="p-5">
                  <div className="flex items-start gap-3">
                    <div className="p-3 bg-purple-100 rounded-xl">
                      <Repeat className="h-6 w-6 text-purple-600" />
                    </div>
                    <div className="flex-1">
                      <h4 className="font-semibold mb-1">Frequência</h4>
                      <p className="text-sm text-muted-foreground">
                        Quantas vezes o cliente interagiu. Indica nível de engajamento e fidelidade.
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-2 hover:shadow-md transition-shadow">
                <CardContent className="p-5">
                  <div className="flex items-start gap-3">
                    <div className="p-3 bg-emerald-100 rounded-xl">
                      <DollarSign className="h-6 w-6 text-emerald-600" />
                    </div>
                    <div className="flex-1">
                      <h4 className="font-semibold mb-1">Valor Monetário</h4>
                      <p className="text-sm text-muted-foreground">
                        Quanto o cliente investiu. Identifica clientes de alto valor (LTV).
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>

          {/* Bloco 2 - Tabela de Scores */}
          <div>
            <h3 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide mb-4">
              Escala de Scores (1 a 5)
            </h3>
            <Card className="border-2">
              <CardContent className="p-5">
                <div className="grid grid-cols-5 gap-2">
                  {[
                    { score: 5, label: "Excelente", color: "bg-emerald-600" },
                    { score: 4, label: "Muito Bom", color: "bg-green-500" },
                    { score: 3, label: "Bom", color: "bg-yellow-500" },
                    { score: 2, label: "Regular", color: "bg-orange-500" },
                    { score: 1, label: "Crítico", color: "bg-red-600" }
                  ].map((item) => (
                    <div key={item.score} className="text-center">
                      <Badge className={`${item.color} text-white mb-2 w-full justify-center`}>
                        {item.score}
                      </Badge>
                      <p className="text-xs text-muted-foreground">{item.label}</p>
                    </div>
                  ))}
                </div>
                <p className="text-xs text-center text-muted-foreground mt-4 pt-4 border-t">
                  <strong>FM = ⌈(F + M) / 2⌉</strong> | Combina Frequência e Valor Monetário
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Bloco 3 - Segmentos Estratégicos */}
          <div>
            <h3 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide mb-4">
              Segmentos Estratégicos
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {segmentos.map((seg) => (
                <Card key={seg.nome} className={`border-2 ${seg.class} hover:shadow-md transition-shadow`}>
                  <CardContent className="p-4">
                    <div className="flex items-start gap-2 mb-2">
                      <span className="text-2xl">{seg.emoji}</span>
                      <h4 className="font-semibold text-sm">{seg.nome}</h4>
                    </div>
                    <p className="text-xs opacity-90">{seg.descricao}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      <RFVDetailsModal open={showDetailsModal} onOpenChange={setShowDetailsModal} />
    </>
  );
};