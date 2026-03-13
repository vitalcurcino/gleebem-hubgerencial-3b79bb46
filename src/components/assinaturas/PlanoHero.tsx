import { Button } from "@/components/ui/button";
import { Smartphone, Shield, Clock } from "lucide-react";

export function PlanoHero() {
  return (
    <section className="pt-28 pb-16 md:pt-36 md:pb-24 px-4 md:px-8">
      <div className="mx-auto max-w-7xl flex flex-col md:flex-row items-center gap-12">
        {/* Text */}
        <div className="flex-1 text-center md:text-left">
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-extrabold tracking-tight text-foreground leading-tight">
            Seu Pronto Atendimento Virtual
          </h1>
          <p className="mt-4 text-lg md:text-xl text-muted-foreground max-w-xl mx-auto md:mx-0">
            Consulte médicos online pelo celular ou computador, a qualquer hora, de onde você estiver.
          </p>
          <Button className="mt-8 h-12 px-8 text-base" asChild>
            <a href="#planos">Conhecer planos</a>
          </Button>
        </div>

        {/* Illustration placeholder */}
        <div className="flex-1 flex justify-center">
          <div className="relative w-64 h-[420px] md:w-72 md:h-[480px] rounded-[2.5rem] bg-gradient-to-br from-primary/10 to-primary/5 border border-primary/20 flex flex-col items-center justify-center gap-6 shadow-lg">
            <Smartphone className="h-16 w-16 text-primary/40" />
            <div className="space-y-3 px-8 w-full">
              <div className="h-3 rounded-full bg-primary/15 w-full" />
              <div className="h-3 rounded-full bg-primary/10 w-3/4" />
              <div className="h-3 rounded-full bg-primary/10 w-1/2" />
            </div>
            <div className="absolute -bottom-3 -right-3 bg-white rounded-xl shadow-md p-3 flex items-center gap-2">
              <Shield className="h-5 w-5 text-primary" />
              <span className="text-xs font-semibold text-foreground">Consulta segura</span>
            </div>
            <div className="absolute -top-3 -left-3 bg-white rounded-xl shadow-md p-3 flex items-center gap-2">
              <Clock className="h-5 w-5 text-primary" />
              <span className="text-xs font-semibold text-foreground">24 horas</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
