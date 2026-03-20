import { CheckCircle2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useNavigate } from "react-router-dom";
import { useSubscriptionPlans, mapToCheckoutPlan, type SubscriptionPlan } from "@/hooks/useSubscriptionPlans";

export function PlanoCards() {
  const navigate = useNavigate();
  const { plans, loading } = useSubscriptionPlans();

  if (loading) {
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
            {[1, 2, 3].map((i) => (
              <div key={i} className="rounded-xl border border-border overflow-hidden">
                <Skeleton className="h-1.5 w-full" />
                <div className="p-8 space-y-4">
                  <Skeleton className="h-6 w-32" />
                  <Skeleton className="h-4 w-20" />
                  <Skeleton className="h-10 w-40" />
                  <Skeleton className="h-4 w-48" />
                  <div className="space-y-2 pt-4">
                    {[1, 2, 3, 4, 5].map((j) => (
                      <Skeleton key={j} className="h-4 w-full" />
                    ))}
                  </div>
                  <Skeleton className="h-10 w-full mt-4" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  if (plans.length === 0) {
    return (
      <section id="planos" className="py-20 px-4 md:px-8">
        <div className="mx-auto max-w-7xl text-center">
          <h2 className="text-3xl font-bold text-foreground mb-4">
            Planos em breve
          </h2>
          <p className="text-muted-foreground">
            Estamos preparando os melhores planos para você. Volte em breve!
          </p>
        </div>
      </section>
    );
  }

  // Build comparison table data
  const allBenefits = Array.from(
    new Set(plans.flatMap((p) => p.benefits))
  );

  return (
    <section id="planos" className="py-20 px-4 md:px-8">
      <div className="mx-auto max-w-7xl">
        <h2 className="text-3xl font-bold text-foreground text-center mb-2">
          Modelos de Contratação
        </h2>
        <p className="text-center text-muted-foreground mb-12">
          Escolha o plano ideal para você e sua família.
        </p>

        {/* Plan cards */}
        <div className={`grid gap-8 items-start ${plans.length === 1 ? "max-w-md mx-auto" : plans.length === 2 ? "md:grid-cols-2 max-w-3xl mx-auto" : "md:grid-cols-3"}`}>
          {plans.map((plan) => {
            const cp = mapToCheckoutPlan(plan);
            return (
              <div
                key={plan.id}
                className={`relative bg-card rounded-xl shadow-sm border overflow-hidden transition-shadow hover:shadow-md ${
                  plan.is_featured
                    ? "border-primary border-2 shadow-md"
                    : "border-border"
                }`}
              >
                <div
                  className={`h-1.5 w-full ${
                    plan.is_featured ? "bg-primary" : "bg-muted"
                  }`}
                />

                {plan.is_featured && (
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
                      {cp.priceLabel}
                    </span>
                    <span className="text-sm text-muted-foreground">/mês</span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    Valor por dependente: {cp.depPriceLabel}/mês
                  </p>

                  <ul className="mt-6 space-y-3">
                    {plan.benefits.map((f) => (
                      <li key={f} className="flex items-start gap-2 text-sm text-foreground">
                        <CheckCircle2 className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                        {f}
                      </li>
                    ))}
                  </ul>

                  <Button
                    className="w-full mt-8"
                    variant={plan.is_featured ? "default" : "outline"}
                    onClick={() =>
                      navigate(`/assinatura/b2c/checkout?plano=${plan.code}`)
                    }
                  >
                    Quero contratar
                  </Button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Comparison table */}
        {plans.length > 1 && (
          <div className="mt-16 overflow-x-auto">
            <h3 className="text-2xl font-bold text-foreground text-center mb-8">
              Compare os planos
            </h3>
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left py-3 px-4 text-muted-foreground font-medium">
                    Recurso
                  </th>
                  {plans.map((p) => (
                    <th key={p.id} className="text-center py-3 px-4 font-bold text-foreground">
                      {p.name}
                      {p.is_featured && (
                        <Badge className="ml-2 bg-primary text-primary-foreground text-[10px]">
                          Recomendado
                        </Badge>
                      )}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {/* Price row */}
                <tr className="border-b border-border bg-muted/30">
                  <td className="py-3 px-4 font-medium text-foreground">Preço mensal</td>
                  {plans.map((p) => (
                    <td key={p.id} className="text-center py-3 px-4 font-bold text-foreground">
                      {mapToCheckoutPlan(p).priceLabel}
                    </td>
                  ))}
                </tr>
                {/* Consultations row */}
                <tr className="border-b border-border">
                  <td className="py-3 px-4 font-medium text-foreground">Consultas/mês</td>
                  {plans.map((p) => (
                    <td key={p.id} className="text-center py-3 px-4 text-foreground">
                      {p.max_consultations === null ? "Ilimitadas" : p.max_consultations}
                    </td>
                  ))}
                </tr>
                {/* Max dependents row */}
                <tr className="border-b border-border bg-muted/30">
                  <td className="py-3 px-4 font-medium text-foreground">Máx. dependentes</td>
                  {plans.map((p) => (
                    <td key={p.id} className="text-center py-3 px-4 text-foreground">
                      {p.max_dependents}
                    </td>
                  ))}
                </tr>
                {/* Benefit rows */}
                {allBenefits.map((benefit, idx) => (
                  <tr key={benefit} className={`border-b border-border ${idx % 2 === 0 ? "" : "bg-muted/30"}`}>
                    <td className="py-3 px-4 text-foreground">{benefit}</td>
                    {plans.map((p) => (
                      <td key={p.id} className="text-center py-3 px-4">
                        {p.benefits.includes(benefit) ? (
                          <CheckCircle2 className="h-4 w-4 text-primary mx-auto" />
                        ) : (
                          <X className="h-4 w-4 text-muted-foreground/40 mx-auto" />
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
