import { Check } from "lucide-react";
import logoIcon from "../../assets/logo-gleebem-icon-blue.png";

interface Props {
  currentStep: number;
}

const steps = [
  { num: 1, label: "Login ou Cadastro" },
  { num: 2, label: "Comprador" },
  { num: 3, label: "Pagamento" },
];

export function CheckoutStepper({ currentStep }: Props) {
  const progress = ((currentStep - 1) / (steps.length - 1)) * 100;

  return (
    <div className="sticky top-0 z-50 bg-white border-b border-border">
      {/* Progress bar */}
      <div className="h-1 w-full bg-muted">
        <div
          className="h-full bg-primary transition-all duration-500"
          style={{ width: `${Math.max(progress, 5)}%` }}
        />
      </div>

      <div className="max-w-5xl mx-auto px-4 py-3 flex items-center gap-6">
        <img src={logoIcon} alt="Gleebem" className="h-8 w-8" />

        <div className="flex items-center gap-2 flex-1 justify-center">
          {steps.map((s, i) => {
            const isCompleted = currentStep > s.num;
            const isActive = currentStep === s.num;
            const isFuture = currentStep < s.num;

            return (
              <div key={s.num} className="flex items-center gap-2">
                {i > 0 && (
                  <div
                    className={`hidden sm:block w-8 h-px ${
                      isCompleted ? "bg-green-500" : "bg-border"
                    }`}
                  />
                )}
                <div className="flex items-center gap-1.5">
                  <div
                    className={`flex items-center justify-center w-6 h-6 rounded-full text-xs font-bold shrink-0 ${
                      isCompleted
                        ? "bg-green-500 text-white"
                        : isActive
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted text-muted-foreground"
                    }`}
                  >
                    {isCompleted ? <Check className="w-3.5 h-3.5" /> : s.num}
                  </div>
                  <span
                    className={`hidden sm:inline text-xs whitespace-nowrap ${
                      isActive
                        ? "font-bold text-primary"
                        : isCompleted
                        ? "text-green-600 font-medium"
                        : "text-muted-foreground"
                    }`}
                  >
                    {s.label}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
