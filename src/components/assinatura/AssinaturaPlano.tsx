import { Card, CardContent } from "@/components/ui/card";
import { Package } from "lucide-react";

export function AssinaturaPlano() {
  return (
    <Card>
      <CardContent className="flex flex-col items-center justify-center py-16 text-center">
        <Package className="h-12 w-12 text-muted-foreground/40 mb-4" />
        <h3 className="text-lg font-semibold text-foreground">Detalhes do Plano</h3>
        <p className="text-sm text-muted-foreground mt-1">Em breve você poderá visualizar e trocar seu plano por aqui.</p>
      </CardContent>
    </Card>
  );
}
