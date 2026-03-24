import { useLocation, useNavigate } from "react-router-dom";
import { Button } from "../components/ui/button";
import { CheckCircle2, Copy, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { onlyDigits } from "../lib/validations";
import type { Dependent } from "../components/checkout/CheckoutOrderSummary";

interface SuccessState {
  cpf: string;
  dependents: Dependent[];
  paymentMethod: "card" | "pix";
}

function getMatricula(cpf: string) {
  return onlyDigits(cpf).slice(0, 6);
}

function CopyButton({ text }: { text: string }) {
  const copy = () => {
    navigator.clipboard.writeText(text);
    toast.success("Copiado!");
  };
  return (
    <button onClick={copy} className="text-primary hover:text-primary/80 transition-colors" title="Copiar">
      <Copy className="w-4 h-4" />
    </button>
  );
}

export default function CheckoutB2CSuccess() {
  const location = useLocation();
  const navigate = useNavigate();
  const state = (location.state as SuccessState) || { cpf: "", dependents: [], paymentMethod: "card" };

  const matricula = getMatricula(state.cpf);

  return (
    <div className="min-h-screen bg-muted/30 flex items-center justify-center px-4 py-12">
      <div className="max-w-lg w-full text-center space-y-6">
        {/* Animated check */}
        <div className="flex justify-center">
          <div className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center animate-in zoom-in duration-500">
            <CheckCircle2 className="w-12 h-12 text-primary" />
          </div>
        </div>

        <div>
          <h1 className="text-2xl md:text-[28px] font-bold text-foreground">
            Bem-vindo(a) à Gleebem!
          </h1>
          <p className="text-muted-foreground mt-1">Sua assinatura foi ativada.</p>
        </div>

        {/* Credentials card */}
        <div className="border-2 border-primary rounded-xl bg-primary/5 p-6 text-left space-y-4">
          <p className="text-sm font-semibold text-foreground">Seus dados de acesso ao app:</p>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">CPF</p>
                <p className="font-mono font-medium text-foreground">{state.cpf || "---"}</p>
              </div>
              {state.cpf && <CopyButton text={state.cpf} />}
            </div>

            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">Matrícula</p>
                <p className="font-mono font-medium text-foreground">{matricula || "---"}</p>
              </div>
              {matricula && <CopyButton text={matricula} />}
            </div>

            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">App</p>
                <a
                  href="https://app.gleebem.com.br"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary hover:underline text-sm font-medium"
                >
                  app.gleebem.com.br
                </a>
              </div>
              <CopyButton text="https://app.gleebem.com.br" />
            </div>
          </div>
        </div>

        {/* Dependents credentials */}
        {state.dependents.length > 0 && (
          <div className="border border-border rounded-xl bg-card p-6 text-left space-y-3">
            <p className="text-sm font-semibold text-foreground">Dependentes</p>
            {state.dependents.map((dep, i) => {
              const depMatricula = getMatricula(dep.cpf);
              return (
                <div key={i} className="flex items-center justify-between py-2 border-b border-border last:border-0">
                  <div>
                    <p className="text-sm font-medium text-foreground">{dep.name}</p>
                    <p className="text-xs text-muted-foreground font-mono">Matrícula: {depMatricula}</p>
                  </div>
                  <CopyButton text={depMatricula} />
                </div>
              );
            })}
          </div>
        )}

        <p className="text-sm text-muted-foreground">
          Enviamos os dados de acesso para seu e-mail e WhatsApp.
        </p>

        <div className="flex flex-col gap-3">
          <Button className="w-full" size="lg" onClick={() => navigate("/")}>
            Acessar minha assinatura
          </Button>
          <Button
            variant="outline"
            className="w-full"
            size="lg"
            asChild
          >
            <a href="https://app.gleebem.com.br" target="_blank" rel="noopener noreferrer">
              <ExternalLink className="w-4 h-4 mr-1" /> Abrir o app
            </a>
          </Button>
        </div>
      </div>
    </div>
  );
}
