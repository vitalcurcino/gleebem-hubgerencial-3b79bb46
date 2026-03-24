import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "../../ui/button";
import { Input } from "../../ui/input";
import { useToast } from "../../../hooks/use-toast";
import type { DealTabProps } from "../deal-tab-types";
import { formatCurrency } from "../deal-utils";

const InvoiceTab = ({
  invoice,
  onAddInvoiceItem,
  onUpdateInvoiceItem,
  onUpdateInvoiceStatus,
}: DealTabProps) => {
  const { toast } = useToast();
  const [savingItemId, setSavingItemId] = useState<string | null>(null);
  const [savingStatus, setSavingStatus] = useState(false);
  const total = invoice.items.reduce((sum, item) => sum + item.qty * item.unitPrice, 0);

  const saveItem = async (
    itemId: string,
    patch: { service?: string; qty?: number; unitPrice?: number },
  ) => {
    try {
      setSavingItemId(itemId);
      await onUpdateInvoiceItem(itemId, patch);
      toast({
        title: "Item atualizado",
        description: "A fatura foi atualizada.",
      });
    } catch {
      toast({
        title: "Falha ao atualizar item",
        description: "Não foi possível salvar o item.",
        variant: "destructive",
      });
    } finally {
      setSavingItemId(null);
    }
  };

  const addItem = async () => {
    try {
      await onAddInvoiceItem();
      toast({
        title: "Item adicionado",
        description: "A nova linha entrou na fatura.",
      });
    } catch {
      toast({
        title: "Falha ao adicionar item",
        description: "Não foi possível criar a linha da fatura.",
        variant: "destructive",
      });
    }
  };

  const updateStatus = async (status: "pending" | "sent" | "paid") => {
    try {
      setSavingStatus(true);
      await onUpdateInvoiceStatus(status);
      toast({
        title: "Status atualizado",
        description: "O status da fatura foi alterado.",
      });
    } catch {
      toast({
        title: "Falha ao atualizar status",
        description: "Não foi possível salvar o novo status.",
        variant: "destructive",
      });
    } finally {
      setSavingStatus(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">Fatura</h2>
          <p className="text-sm text-slate-500">
            Itens comerciais e fechamento financeiro do deal.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {[
            { value: "pending", label: "Pendente" },
            { value: "sent", label: "Enviada" },
            { value: "paid", label: "Paga" },
          ].map((status) => (
            <button
              key={status.value}
              type="button"
              onClick={() => void updateStatus(status.value as typeof invoice.status)}
              disabled={savingStatus}
              className={`rounded-xl px-3 py-2 text-sm font-medium ${
                invoice.status === status.value
                  ? "bg-[#133c95] text-white"
                  : "bg-slate-100 text-slate-600"
              }`}
            >
              {status.label}
            </button>
          ))}

          <Button variant="outline" onClick={() => void addItem()}>
            <Plus className="h-4 w-4" />
            Adicionar item
          </Button>
        </div>
      </div>

      <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
        <div className="hidden grid-cols-[2fr_120px_160px_160px] gap-4 border-b border-slate-100 px-5 py-4 text-xs font-semibold uppercase tracking-[0.18em] text-slate-400 md:grid">
          <span>Serviço</span>
          <span>Qtd</span>
          <span>Valor unitário</span>
          <span>Total</span>
        </div>

        <div className="divide-y divide-slate-100">
          {invoice.items.map((item) => (
            <div
              key={item.id}
              className="grid gap-3 px-5 py-4 md:grid-cols-[2fr_120px_160px_160px] md:items-center"
            >
              <Input
                defaultValue={item.service}
                onBlur={(event) => void saveItem(item.id, { service: event.target.value })}
                className="border-slate-200"
              />
              <Input
                type="number"
                defaultValue={item.qty}
                onBlur={(event) =>
                  void saveItem(item.id, { qty: Number(event.target.value) || 0 })
                }
                className="border-slate-200"
              />
              <Input
                type="number"
                defaultValue={item.unitPrice}
                onBlur={(event) =>
                  void saveItem(item.id, { unitPrice: Number(event.target.value) || 0 })
                }
                className="border-slate-200"
              />
              <div className="rounded-xl bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-700">
                {savingItemId === item.id
                  ? "Salvando..."
                  : formatCurrency(item.qty * item.unitPrice)}
              </div>
            </div>
          ))}
        </div>

        <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50 px-5 py-4">
          <span className="text-sm font-semibold text-slate-500">Total</span>
          <span className="text-lg font-semibold text-slate-900">{formatCurrency(total)}</span>
        </div>
      </div>
    </div>
  );
};

export default InvoiceTab;
