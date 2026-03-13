import { Card, CardContent } from "@/components/ui/card";
import { Users } from "lucide-react";

export function AssinaturaDependentes() {
  return (
    <Card>
      <CardContent className="flex flex-col items-center justify-center py-16 text-center">
        <Users className="h-12 w-12 text-muted-foreground/40 mb-4" />
        <h3 className="text-lg font-semibold text-foreground">Gestão de Dependentes</h3>
        <p className="text-sm text-muted-foreground mt-1">Em breve você poderá adicionar e gerenciar dependentes por aqui.</p>
      </CardContent>
    </Card>
  );
}
