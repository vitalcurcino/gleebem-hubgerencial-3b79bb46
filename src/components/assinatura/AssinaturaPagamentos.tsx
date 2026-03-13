import { Card, CardContent } from "@/components/ui/card";
import { Receipt } from "lucide-react";

export function AssinaturaPagamentos() {
  return (
    <Card>
      <CardContent className="flex flex-col items-center justify-center py-16 text-center">
        <Receipt className="h-12 w-12 text-muted-foreground/40 mb-4" />
        <h3 className="text-lg font-semibold text-foreground">Histórico de Pagamentos</h3>
        <p className="text-sm text-muted-foreground mt-1">Em breve você poderá consultar seu histórico de pagamentos por aqui.</p>
      </CardContent>
    </Card>
  );
}
