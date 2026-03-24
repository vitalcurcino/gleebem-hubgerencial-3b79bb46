import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "../../ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../../ui/dialog";
import { Input } from "../../ui/input";
import { Textarea } from "../../ui/textarea";
import { useToast } from "../../../hooks/use-toast";
import type { DealTabProps } from "../deal-tab-types";
import { formatDateTime, getCallResultTone } from "../deal-utils";

const INITIAL_FORM = {
  contact: "",
  date: "",
  duration: "15",
  owner: "",
  result: "connected" as const,
  notes: "",
};

const CallsTab = ({ calls, onAddCall }: DealTabProps) => {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(INITIAL_FORM);
  const [submitting, setSubmitting] = useState(false);

  const reset = () => setForm(INITIAL_FORM);

  const submit = async () => {
    try {
      setSubmitting(true);
      await onAddCall({
        contact: form.contact,
        date: form.date || new Date().toISOString(),
        duration: Number(form.duration),
        owner: form.owner,
        result: form.result,
        notes: form.notes,
      });
      setOpen(false);
      reset();
      toast({
        title: "Ligação registrada",
        description: "A chamada foi adicionada ao deal.",
      });
    } catch {
      toast({
        title: "Falha ao registrar ligação",
        description: "Não foi possível salvar a chamada.",
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">Ligações</h2>
          <p className="text-sm text-slate-500">Histórico de contatos e resultados.</p>
        </div>
        <Button variant="outline" onClick={() => setOpen(true)}>
          <Plus className="h-4 w-4" />
          Registrar ligação
        </Button>
      </div>

      <div className="space-y-3">
        {calls.map((call) => (
          <article
            key={call.id}
            className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <div>
                <h3 className="text-base font-semibold text-slate-900">{call.contact}</h3>
                <p className="text-sm text-slate-500">
                  {formatDateTime(call.date)} · {call.duration} min · {call.owner}
                </p>
              </div>
              <span
                className={`rounded-full px-3 py-1 text-xs font-semibold ${getCallResultTone(call.result)}`}
              >
                {call.result === "connected"
                  ? "Conectado"
                  : call.result === "voicemail"
                    ? "Caixa postal"
                    : "Não atendeu"}
              </span>
            </div>
            {call.notes && (
              <p className="mt-3 text-sm leading-relaxed text-slate-600">{call.notes}</p>
            )}
          </article>
        ))}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Registrar ligação</DialogTitle>
            <DialogDescription>
              Salve data, resultado e observações da chamada.
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-3">
            <Input
              placeholder="Nome do contato"
              value={form.contact}
              onChange={(event) =>
                setForm((current) => ({ ...current, contact: event.target.value }))
              }
            />
            <Input
              type="datetime-local"
              value={form.date}
              onChange={(event) =>
                setForm((current) => ({ ...current, date: event.target.value }))
              }
            />
            <Input
              type="number"
              placeholder="Duração em minutos"
              value={form.duration}
              onChange={(event) =>
                setForm((current) => ({ ...current, duration: event.target.value }))
              }
            />
            <Input
              placeholder="Responsável"
              value={form.owner}
              onChange={(event) =>
                setForm((current) => ({ ...current, owner: event.target.value }))
              }
            />
            <div className="grid grid-cols-3 gap-2">
              {[
                { value: "connected", label: "Conectado" },
                { value: "voicemail", label: "Caixa postal" },
                { value: "no_answer", label: "Não atendeu" },
              ].map((result) => (
                <button
                  key={result.value}
                  type="button"
                  onClick={() =>
                    setForm((current) => ({
                      ...current,
                      result: result.value as typeof current.result,
                    }))
                  }
                  className={`rounded-xl border px-3 py-2 text-sm ${
                    form.result === result.value
                      ? "border-[#133c95] bg-[#133c95] text-white"
                      : "border-slate-200 bg-white text-slate-600"
                  }`}
                >
                  {result.label}
                </button>
              ))}
            </div>
            <Textarea
              placeholder="Observações"
              value={form.notes}
              onChange={(event) =>
                setForm((current) => ({ ...current, notes: event.target.value }))
              }
            />
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button
              onClick={() => void submit()}
              disabled={submitting || !form.contact || !form.owner}
            >
              {submitting ? "Salvando..." : "Salvar ligação"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default CallsTab;
