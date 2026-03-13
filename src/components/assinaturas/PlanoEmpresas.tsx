import { Building2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";

export function PlanoEmpresas() {
  return (
    <section id="empresas" className="py-20 px-4 md:px-8 bg-[hsl(210,40%,98%)]">
      <div className="mx-auto max-w-3xl text-center">
        <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
          <Building2 className="h-8 w-8 text-primary" />
        </div>
        <h2 className="text-3xl font-bold text-foreground">
          Telemedicina para sua empresa
        </h2>
        <p className="mt-3 text-muted-foreground max-w-lg mx-auto">
          Ofereça telemedicina como benefício para seus colaboradores. Planos corporativos com condições especiais.
        </p>
        <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4">
          <Button className="h-12 px-8" asChild>
            <Link to="/assinatura/b2b/checkout">Contratar para empresa</Link>
          </Button>
          <a
            href="mailto:comercial@gleebem.com.br"
            className="text-sm font-medium text-primary hover:underline"
          >
            Falar com comercial →
          </a>
        </div>
      </div>
    </section>
  );
}
