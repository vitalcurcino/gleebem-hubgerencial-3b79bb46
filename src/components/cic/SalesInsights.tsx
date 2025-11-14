import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { TrendingUp, Target, Users, DollarSign, Award, AlertCircle } from "lucide-react";

export function SalesInsights() {
  const insights = [
    {
      icon: TrendingUp,
      title: "Aumento de Conversão",
      description: "Taxa de fechamento aumentou 23% após treinamento em contorno de objeções",
      trend: "positive",
    },
    {
      icon: Target,
      title: "Objeção Mais Comum",
      description: '"Preço alto" - 45% dos leads. Use ROI calculado e cases de sucesso.',
      trend: "warning",
    },
    {
      icon: Users,
      title: "Melhor Performance",
      description: "Time comercial com média de 2.3 reuniões para fechar negócio",
      trend: "positive",
    },
    {
      icon: DollarSign,
      title: "Ticket Médio",
      description: "R$ 3.450/mês - Foco em empresas com 50-200 funcionários",
      trend: "neutral",
    },
  ];

  const tips = [
    {
      icon: Award,
      title: "Melhor Prática",
      description: "Sempre envie proposta personalizada com cases do mesmo segmento do prospect",
    },
    {
      icon: AlertCircle,
      title: "Atenção",
      description: "Leads que pedem 'mais tempo para pensar' sem deadline têm 12% menos chance de fechar",
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold mb-2">Insights de Vendas</h2>
        <p className="text-muted-foreground">Dados e tendências do seu time comercial</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {insights.map((insight, index) => (
          <Card key={index}>
            <CardHeader className="pb-3">
              <div className="flex items-center gap-3">
                <div className={`p-2 rounded-lg ${
                  insight.trend === "positive" ? "bg-green-100 dark:bg-green-900/20" :
                  insight.trend === "warning" ? "bg-yellow-100 dark:bg-yellow-900/20" :
                  "bg-blue-100 dark:bg-blue-900/20"
                }`}>
                  <insight.icon className={`h-5 w-5 ${
                    insight.trend === "positive" ? "text-green-600 dark:text-green-400" :
                    insight.trend === "warning" ? "text-yellow-600 dark:text-yellow-400" :
                    "text-blue-600 dark:text-blue-400"
                  }`} />
                </div>
                <CardTitle className="text-base">{insight.title}</CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">{insight.description}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="space-y-4">
        <h3 className="text-lg font-semibold">Dicas e Recomendações</h3>
        {tips.map((tip, index) => (
          <Card key={index}>
            <CardContent className="pt-6">
              <div className="flex items-start gap-3">
                <div className="p-2 rounded-lg bg-primary/10">
                  <tip.icon className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <h4 className="font-semibold mb-1">{tip.title}</h4>
                  <p className="text-sm text-muted-foreground">{tip.description}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
