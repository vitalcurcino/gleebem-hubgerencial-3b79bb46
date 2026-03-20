import { CheckCircle2, ChevronDown, ChevronUp } from "lucide-react";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { useIsMobile } from "@/hooks/use-mobile";
import type { CheckoutPlan } from "@/lib/checkoutPlans";

export interface Dependent {
  name: string;
  cpf: string;
  birthDate: string;
  sex: string;
  relationship: string;
}

interface Props {
  plan: CheckoutPlan;
  dependents: Dependent[];
}

function formatBRL(value: number): string {
  return `R$ ${value.toFixed(2).replace(".", ",")}`;
}

export function CheckoutOrderSummary({ plan, dependents }: Props) {
  const isMobile = useIsMobile();
  const [open, setOpen] = useState(!isMobile);

  const totalMonth = plan.price + dependents.length * plan.depPrice;
  const totalLabel = formatBRL(totalMonth);

  const content = (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs text-muted-foreground uppercase tracking-wide">Plano</p>
          <p className="font-bold text-foreground">{plan.name}</p>
        </div>
        <Badge variant="secondary">{plan.priceLabel}/mês</Badge>
      </div>

      <div className="border-t border-border pt-3 space-y-2 text-sm">
        <div className="flex justify-between">
          <span className="text-muted-foreground">Titular (1 vida)</span>
          <span className="text-foreground">{plan.priceLabel}</span>
        </div>
        {dependents.map((d, i) => (
          <div key={i} className="flex justify-between">
            <span className="text-muted-foreground truncate max-w-[60%]">
              {d.name || `Dependente ${i + 1}`}
            </span>
            <span className="text-foreground">+{plan.depPriceLabel}</span>
          </div>
        ))}
      </div>

      <div className="border-t border-border pt-3 flex justify-between items-center">
        <div>
          <p className="text-xs text-muted-foreground">Quantidade de pessoas</p>
          <p className="text-sm font-medium text-foreground">{1 + dependents.length}</p>
        </div>
        <div className="text-right">
          <p className="text-xs text-muted-foreground">Total mensal</p>
          <p className="text-xl font-extrabold text-foreground">{totalLabel}</p>
        </div>
      </div>

      <div className="border-t border-border pt-3">
        <p className="text-xs font-semibold text-muted-foreground uppercase mb-2">
          Detalhes do pacote
        </p>
        <ul className="space-y-1.5">
          {plan.features.map((f) => (
            <li key={f} className="flex items-start gap-2 text-xs text-foreground">
              <CheckCircle2 className="h-3.5 w-3.5 text-primary mt-0.5 shrink-0" />
              {f}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );

  if (isMobile) {
    return (
      <div className="bg-card border border-border rounded-lg p-4 mb-4">
        <button
          onClick={() => setOpen(!open)}
          className="w-full flex items-center justify-between"
        >
          <span className="font-bold text-foreground text-sm">Seu pedido</span>
          <div className="flex items-center gap-2">
            <span className="text-sm font-bold text-foreground">{totalLabel}/mês</span>
            {open ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </div>
        </button>
        {open && <div className="mt-4">{content}</div>}
      </div>
    );
  }

  return (
    <aside className="sticky top-20 bg-card border border-border rounded-xl p-6 shadow-sm">
      <h3 className="font-bold text-foreground mb-4">Seu pedido</h3>
      {content}
    </aside>
  );
}
