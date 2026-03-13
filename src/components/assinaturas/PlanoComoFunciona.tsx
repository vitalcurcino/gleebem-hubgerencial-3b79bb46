import { CreditCard, KeyRound, Video } from "lucide-react";

const steps = [
  {
    icon: CreditCard,
    title: "Escolha seu plano e assine online",
    text: "Selecione o plano ideal para você ou sua família e finalize a assinatura em poucos minutos.",
  },
  {
    icon: KeyRound,
    title: "Receba suas credenciais de acesso",
    text: "Após a confirmação do pagamento, você recebe login e senha para acessar a plataforma.",
  },
  {
    icon: Video,
    title: "Consulte médicos pelo app 24h",
    text: "Acesse a plataforma, escolha a especialidade e inicie sua consulta por vídeo a qualquer momento.",
  },
];

export function PlanoComoFunciona() {
  return (
    <section id="como-funciona" className="py-20 px-4 md:px-8 bg-[hsl(210,40%,98%)]">
      <div className="mx-auto max-w-7xl">
        <h2 className="text-3xl font-bold text-foreground text-center mb-4">
          Como funciona?
        </h2>
        <p className="text-center text-muted-foreground mb-12 max-w-xl mx-auto">
          Em 3 passos simples você já pode consultar médicos online.
        </p>

        <div className="grid md:grid-cols-3 gap-8">
          {steps.map((step, i) => (
            <div key={step.title} className="relative bg-white rounded-xl shadow-sm border border-border p-8 text-center">
              {/* Step number */}
              <div className="absolute -top-4 left-1/2 -translate-x-1/2 h-8 w-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-sm font-bold">
                {i + 1}
              </div>
              <div className="mt-4 mb-4 mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-primary/10">
                <step.icon className="h-7 w-7 text-primary" />
              </div>
              <h3 className="text-base font-bold text-foreground">{step.title}</h3>
              <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{step.text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
