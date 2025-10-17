import { Badge } from "@/components/ui/badge";
import { Info } from "lucide-react";

export const RFVCriteriaLegend = () => {
  return (
    <div className="bg-card rounded-xl border p-5 mb-6">
      <div className="flex items-start gap-3">
        <Info className="h-5 w-5 text-primary mt-0.5" />
        <div className="flex-1">
          <h3 className="font-semibold text-sm mb-3">Critério RFV</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
            <div>
              <p className="text-muted-foreground mb-2">Recência (R)</p>
              <div className="flex flex-wrap gap-1.5">
                <Badge variant="outline" className="text-xs">1 = Mais antigo</Badge>
                <Badge variant="outline" className="text-xs">...</Badge>
                <Badge variant="outline" className="text-xs">5 = Mais recente</Badge>
              </div>
            </div>
            <div>
              <p className="text-muted-foreground mb-2">Freq-Monetário (FM)</p>
              <div className="flex flex-wrap gap-1.5">
                <Badge variant="outline" className="text-xs">FM = ⌈(F + M) / 2⌉</Badge>
              </div>
            </div>
            <div>
              <p className="text-muted-foreground mb-2">Segmento</p>
              <div className="flex flex-wrap gap-1.5">
                <Badge variant="outline" className="text-xs">Do pipeline (n8n)</Badge>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};