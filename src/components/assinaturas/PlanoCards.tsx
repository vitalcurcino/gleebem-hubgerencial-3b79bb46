import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useNavigate } from "react-router-dom";

interface Plan {
  key: string;
  name: string;
  price: string;
  depPrice: string;
  highlight?: boolean;
  features: string[];
}

const plans: Plan[] = [
  {
    key: "basic",
    name: "Básico",
    price: "R$ XX,90",
    depPrice: "R$ XX,90",
    features: [
      "Clínico geral",
      "2 consultas/mês",
      "Até 3 dependentes",
      "Receitas digitais",
      "Atestados digitais",
    ],
  },
  {
    key: "intermediate",
    name: "Intermediário",
    price: "R$ XX,90",
    depPrice: "R$ XX,90",
    highlight: true,
    features: [
      "Clínico geral",
      "Especialistas",
      "4 consultas/mês",
      "Até 5 dependentes",
      "Chat com médico",
      "Receitas digitais",
      "Atestados digitais",
    ],
  },
  {
    key: "premium",
    name: "Premium",
    price: "R$ XX,90",
    depPrice: "R$ XX,90",
    features: [
      "Clínico geral",
      "Especialistas",
      "Saúde Mental",
      "Consultas ilimitadas",
      "Até 5 dependentes",
      "Chat com médico",
      "Check-up anual",
      "Receitas digitais",
      "Atestados digitais",
    ],
  },
];

export function PlanoCards() {
  const navigate = useNavigate();

  return (
    <section id="planos" className="py-20 px-4 md:px-8">
      <div className="mx-auto max-w-7xl">
        <h2 className="text-3xl font-bold text-foreground text-center mb-2">
          Modelos de Contratação
        </h2>
        <p className="text-center text-muted-foreground mb-12">
          Escolha o plano ideal para você e sua família.
        </p>

        <div className="grid md:grid-cols-3 gap-8 items-start">
          {plans.map((plan) => (
            <div
              key={plan.key}
              className={`relative bg-white rounded-xl shadow-sm border overflow-hidden transition-shadow hover:shadow-md ${
                plan.highlight
                  ? "border-primary border-2 shadow-md"
                  : "border-border"
              }`}
            >
              {/* Top border accent */}
              <div
                className={`h-1.5 w-full ${
                  plan.highlight ? "bg-primary" : "bg-muted"
                }`}
              />

              {plan.highlight && (
                <div className="absolute top-4 right-4">
                  <Badge className="bg-primary text-primary-foreground text-xs">
                    Recomendado
                  </Badge>
                </div>
              )}

              <div className="p-8">
                <h3 className="text-xl font-bold text-foreground">{plan.name}</h3>
                <p className="text-sm text-muted-foreground mt-1">Mensal</p>

                <div className="mt-4">
                  <span className="text-3xl font-extrabold text-foreground">
                    {plan.price}
                  </span>
                  <span className="text-sm text-muted-foreground">/mês</span>
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  Valor por dependente: {plan.depPrice}/mês
                </p>

                <ul className="mt-6 space-y-3">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-start gap-2 text-sm text-foreground">
                      <CheckCircle2 className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                      {f}
                    </li>
                  ))}
                </ul>

                <Button
                  className="w-full mt-8"
                  variant={plan.highlight ? "default" : "outline"}
                  onClick={() =>
                    navigate(`/checkout/b2c?plano=${plan.key}`)
                  }
                >
                  Quero contratar
                </Button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
