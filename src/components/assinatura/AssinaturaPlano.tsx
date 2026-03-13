import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Separator } from "@/components/ui/separator";
import { Check, ArrowUp, ArrowDown, AlertTriangle, Info } from "lucide-react";
import { CHECKOUT_PLANS, type CheckoutPlan } from "@/lib/checkoutPlans";

interface Props {
  onChangeTab: (tab: string) => void;
}

const PLAN_ORDER = ["basic", "intermediate", "premium"];
const MOCK_CURRENT_PLAN = "intermediate";
const MOCK_DEPENDENTS_COUNT = 2;

function PlanCard({
  plan,
  isCurrent,
  isSelected,
  onSelect,
}: {
  plan: CheckoutPlan;
  isCurrent: boolean;
  isSelected: boolean;
  onSelect?: () => void;
}) {
  return (
    <div
      onClick={onSelect}
      className={`rounded-xl border-2 p-5 transition-all ${
        isCurrent
          ? "border-primary bg-primary/5"
          : isSelected
          ? "border-primary/60 bg-primary/5 ring-2 ring-primary/20"
          : "border-border bg-card hover:border-primary/30 cursor-pointer"
      }`}
    >
      <div className="flex items-center justify-between mb-3">
        <div>
          <h3 className="text-lg font-bold text-foreground">{plan.name}</h3>
          <p className="text-2xl font-extrabold text-foreground">
            R$ {plan.price.toFixed(2).replace(".", ",")}
            <span className="text-sm font-normal text-muted-foreground">/mês</span>
          </p>
        </div>
        {isCurrent && (
          <Badge className="bg-primary/10 text-primary border-primary/20">Seu plano</Badge>
        )}
        {isSelected && !isCurrent && (
          <Badge variant="outline" className="border-primary text-primary">Selecionado</Badge>
        )}
      </div>
      <ul className="space-y-1.5">
        {plan.features.map((f) => (
          <li key={f} className="flex items-center gap-2 text-sm text-muted-foreground">
            <Check className="h-3.5 w-3.5 text-green-500 shrink-0" />
            {f}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function AssinaturaPlano({ onChangeTab }: Props) {
  const [currentKey] = useState(MOCK_CURRENT_PLAN);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);

  const currentPlan = CHECKOUT_PLANS[currentKey];
  const currentIdx = PLAN_ORDER.indexOf(currentKey);
  const otherKeys = PLAN_ORDER.filter((k) => k !== currentKey);

  const selectedPlan = selectedKey ? CHECKOUT_PLANS[selectedKey] : null;
  const selectedIdx = selectedKey ? PLAN_ORDER.indexOf(selectedKey) : -1;

  const isUpgrade = selectedKey ? selectedIdx > currentIdx : false;
  const isDowngrade = selectedKey ? selectedIdx < currentIdx : false;

  const excessDeps = selectedPlan
    ? Math.max(0, MOCK_DEPENDENTS_COUNT - selectedPlan.maxDependents)
    : 0;
  const blocked = isDowngrade && excessDeps > 0;

  return (
    <div className="space-y-6">
      {/* Current plan */}
      <Card>
        <CardHeader>
          <CardTitle className="text-xl">Seu Plano Atual</CardTitle>
        </CardHeader>
        <CardContent>
          <PlanCard plan={currentPlan} isCurrent isSelected={false} />
        </CardContent>
      </Card>

      <Separator />

      {/* Other plans */}
      <Card>
        <CardHeader>
          <CardTitle className="text-xl">Outros Planos</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            {otherKeys.map((key) => (
              <PlanCard
                key={key}
                plan={CHECKOUT_PLANS[key]}
                isCurrent={false}
                isSelected={selectedKey === key}
                onSelect={() => setSelectedKey(selectedKey === key ? null : key)}
              />
            ))}
          </div>

          {/* Contextual alerts */}
          {isUpgrade && selectedPlan && (
            <Alert className="border-blue-200 bg-blue-50">
              <Info className="h-4 w-4 text-blue-600" />
              <AlertDescription className="text-blue-800 flex items-center gap-2">
                <ArrowUp className="h-4 w-4" />
                Mudança imediata. O valor pro-rata será cobrado neste ciclo.
              </AlertDescription>
            </Alert>
          )}

          {isDowngrade && !blocked && (
            <Alert className="border-amber-200 bg-amber-50">
              <AlertTriangle className="h-4 w-4 text-amber-600" />
              <AlertDescription className="text-amber-800 flex items-center gap-2">
                <ArrowDown className="h-4 w-4" />
                Downgrade será aplicado no próximo ciclo de cobrança.
              </AlertDescription>
            </Alert>
          )}

          {blocked && (
            <Alert className="border-red-200 bg-red-50">
              <AlertTriangle className="h-4 w-4 text-red-600" />
              <AlertDescription className="text-red-800">
                Você possui {MOCK_DEPENDENTS_COUNT} dependentes, mas o plano {selectedPlan?.name} permite no máximo {selectedPlan?.maxDependents}.{" "}
                <button
                  onClick={() => onChangeTab("dependentes")}
                  className="font-semibold underline underline-offset-2 hover:opacity-80"
                >
                  Remova {excessDeps} dependente{excessDeps > 1 ? "s" : ""} antes.
                </button>
              </AlertDescription>
            </Alert>
          )}

          {/* Confirm button */}
          <div className="flex justify-end pt-2">
            <Button
              disabled={!selectedKey || blocked}
              className="px-8"
              style={{ backgroundColor: "#3B82F6" }}
            >
              Confirmar Troca
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
