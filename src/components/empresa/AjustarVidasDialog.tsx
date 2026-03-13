import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Info, AlertTriangle, TrendingUp, TrendingDown } from "lucide-react";
import { toast } from "sonner";

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  contratadas: number;
  ativas: number;
  precoVida: number;
}

export function AjustarVidasDialog({ open, onOpenChange, contratadas, ativas, precoVida }: Props) {
  const [nova, setNova] = useState(contratadas);

  useEffect(() => { if (open) setNova(contratadas); }, [open, contratadas]);

  const diff = nova - contratadas;
  const isAumento = diff > 0;
  const isReducao = diff < 0;
  const reducaoBloqueada = isReducao && nova < ativas;
  const proRata = isAumento ? (diff * precoVida * 0.5) : 0; // mock half-month
  const novoTotal = nova * precoVida;

  const handleConfirm = () => {
    toast.success(isAumento ? "Vidas adicionadas com sucesso!" : "Ajuste agendado para o próximo ciclo.");
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Ajustar quantidade de vidas</DialogTitle>
          <DialogDescription>Atual: {contratadas} contratadas ({ativas} ativas)</DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div>
            <Label>Nova quantidade (mínimo 5)</Label>
            <Input
              type="number"
              min={5}
              value={nova}
              onChange={(e) => setNova(Math.max(5, parseInt(e.target.value) || 5))}
            />
          </div>

          {isAumento && (
            <Alert className="border-blue-200 bg-blue-50 text-blue-900">
              <TrendingUp className="h-4 w-4 text-blue-600" />
              <AlertDescription>
                Pro-rata agora: <strong>R$ {proRata.toFixed(2).replace(".", ",")}</strong> + novo total mensal: <strong>R$ {novoTotal.toFixed(2).replace(".", ",")}/mês</strong>
              </AlertDescription>
            </Alert>
          )}

          {isReducao && !reducaoBloqueada && (
            <Alert className="border-amber-200 bg-amber-50 text-amber-900">
              <Info className="h-4 w-4 text-amber-600" />
              <AlertDescription>
                Redução aplicada no <strong>próximo ciclo de cobrança</strong>. Novo total: R$ {novoTotal.toFixed(2).replace(".", ",")}/mês
              </AlertDescription>
            </Alert>
          )}

          {reducaoBloqueada && (
            <Alert className="border-red-200 bg-red-50 text-red-900">
              <AlertTriangle className="h-4 w-4 text-red-600" />
              <AlertDescription>
                Desative <strong>{ativas - nova}</strong> colaborador(es) antes de reduzir. Você tem {ativas} vidas ativas.
              </AlertDescription>
            </Alert>
          )}
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button
            className="bg-primary hover:bg-primary/90 text-primary-foreground"
            disabled={diff === 0 || reducaoBloqueada}
            onClick={handleConfirm}
          >
            Confirmar Ajuste
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
