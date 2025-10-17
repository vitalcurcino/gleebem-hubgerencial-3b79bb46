import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";

interface RFVDetailsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const RFVDetailsModal = ({ open, onOpenChange }: RFVDetailsModalProps) => {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl">Detalhes do Cálculo RFV</DialogTitle>
          <DialogDescription>
            Entenda como calculamos cada pilar e os critérios de segmentação
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 mt-4">
          {/* Recência */}
          <div>
            <h3 className="font-semibold text-lg mb-3 flex items-center gap-2">
              <span className="text-2xl">🕒</span>
              Recência (R) - Quanto tempo desde a última interação
            </h3>
            <div className="border rounded-lg overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-24">Score</TableHead>
                    <TableHead>Faixa (dias)</TableHead>
                    <TableHead>Interpretação</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  <TableRow>
                    <TableCell><Badge variant="default" className="bg-emerald-600">5</Badge></TableCell>
                    <TableCell>0-7 dias</TableCell>
                    <TableCell>Cliente muito ativo e engajado recentemente</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell><Badge variant="default" className="bg-green-500">4</Badge></TableCell>
                    <TableCell>8-14 dias</TableCell>
                    <TableCell>Cliente ativo com engajamento frequente</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell><Badge variant="default" className="bg-yellow-500">3</Badge></TableCell>
                    <TableCell>15-30 dias</TableCell>
                    <TableCell>Cliente moderadamente ativo</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell><Badge variant="default" className="bg-orange-500">2</Badge></TableCell>
                    <TableCell>31-60 dias</TableCell>
                    <TableCell>Cliente em risco de inativação</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell><Badge variant="default" className="bg-red-600">1</Badge></TableCell>
                    <TableCell>60+ dias</TableCell>
                    <TableCell>Cliente inativo, requer reativação urgente</TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </div>
          </div>

          {/* Frequência */}
          <div>
            <h3 className="font-semibold text-lg mb-3 flex items-center gap-2">
              <span className="text-2xl">🔄</span>
              Frequência (F) - Quantas vezes o cliente interagiu
            </h3>
            <div className="border rounded-lg overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-24">Score</TableHead>
                    <TableHead>Faixa</TableHead>
                    <TableHead>Interpretação</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  <TableRow>
                    <TableCell><Badge variant="default" className="bg-emerald-600">5</Badge></TableCell>
                    <TableCell>Muito Alto</TableCell>
                    <TableCell>Cliente super frequente, alta fidelidade</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell><Badge variant="default" className="bg-green-500">4</Badge></TableCell>
                    <TableCell>Alto</TableCell>
                    <TableCell>Cliente frequente, bom engajamento</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell><Badge variant="default" className="bg-yellow-500">3</Badge></TableCell>
                    <TableCell>Médio</TableCell>
                    <TableCell>Cliente ocasional, potencial de crescimento</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell><Badge variant="default" className="bg-orange-500">2</Badge></TableCell>
                    <TableCell>Baixo</TableCell>
                    <TableCell>Cliente esporádico, necessita incentivo</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell><Badge variant="default" className="bg-red-600">1</Badge></TableCell>
                    <TableCell>Muito Baixo</TableCell>
                    <TableCell>Cliente com interação mínima</TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </div>
          </div>

          {/* Monetário */}
          <div>
            <h3 className="font-semibold text-lg mb-3 flex items-center gap-2">
              <span className="text-2xl">💰</span>
              Valor Monetário (M) - Quanto o cliente gastou
            </h3>
            <div className="border rounded-lg overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-24">Score</TableHead>
                    <TableHead>Faixa</TableHead>
                    <TableHead>Interpretação</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  <TableRow>
                    <TableCell><Badge variant="default" className="bg-emerald-600">5</Badge></TableCell>
                    <TableCell>Muito Alto</TableCell>
                    <TableCell>Cliente VIP, alto valor de vida (LTV)</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell><Badge variant="default" className="bg-green-500">4</Badge></TableCell>
                    <TableCell>Alto</TableCell>
                    <TableCell>Cliente valioso, ticket médio elevado</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell><Badge variant="default" className="bg-yellow-500">3</Badge></TableCell>
                    <TableCell>Médio</TableCell>
                    <TableCell>Cliente padrão, ticket médio moderado</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell><Badge variant="default" className="bg-orange-500">2</Badge></TableCell>
                    <TableCell>Baixo</TableCell>
                    <TableCell>Cliente com potencial de upsell</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell><Badge variant="default" className="bg-red-600">1</Badge></TableCell>
                    <TableCell>Muito Baixo</TableCell>
                    <TableCell>Cliente com investimento mínimo</TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </div>
          </div>

          {/* Cálculo FM */}
          <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
            <h3 className="font-semibold text-lg mb-2 flex items-center gap-2">
              <span className="text-2xl">🧮</span>
              Cálculo do Score FM
            </h3>
            <p className="text-sm text-muted-foreground mb-2">
              O score FM combina Frequência e Valor Monetário usando a fórmula:
            </p>
            <div className="bg-white p-3 rounded border font-mono text-center text-lg">
              FM = ⌈(F + M) / 2⌉
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              Onde ⌈ ⌉ representa o arredondamento para cima (ceiling)
            </p>
          </div>

          {/* Normalização */}
          <div className="bg-amber-50 p-4 rounded-lg border border-amber-200">
            <h3 className="font-semibold text-lg mb-2 flex items-center gap-2">
              <span className="text-2xl">⚙️</span>
              Tratamento de Valores Zero
            </h3>
            <p className="text-sm text-muted-foreground">
              Valores R=0, F=0 ou M=0 são automaticamente convertidos para 1 na exibição da matriz,
              garantindo que todos os clientes sejam classificados adequadamente nas células.
            </p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};