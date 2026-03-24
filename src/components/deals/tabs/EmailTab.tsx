import { useState } from "react";
import { ChevronDown, MailPlus } from "lucide-react";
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
import { formatDateTime, getEmailDirectionTone } from "../deal-utils";

const EmailTab = ({ emails, onAddEmail }: DealTabProps) => {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    to: "",
    subject: "",
    body: "",
  });

  const submit = async () => {
    try {
      setSubmitting(true);
      await onAddEmail({
        from: "milena@gleebem.com.br",
        to: form.to,
        subject: form.subject,
        body: form.body,
        direction: "sent",
        date: new Date().toISOString(),
      });
      setOpen(false);
      setForm({ to: "", subject: "", body: "" });
      toast({
        title: "E-mail enviado",
        description: "A thread foi atualizada.",
      });
    } catch {
      toast({
        title: "Falha no envio",
        description: "Não foi possível registrar o e-mail.",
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
          <h2 className="text-lg font-semibold text-slate-900">E-mail</h2>
          <p className="text-sm text-slate-500">Thread simplificada de enviados e recebidos.</p>
        </div>
        <Button variant="outline" onClick={() => setOpen(true)}>
          <MailPlus className="h-4 w-4" />
          Novo e-mail
        </Button>
      </div>

      <div className="space-y-3">
        {emails.map((email) => {
          const isExpanded = expandedId === email.id;

          return (
            <article
              key={email.id}
              className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <button
                type="button"
                onClick={() => setExpandedId(isExpanded ? null : email.id)}
                className="flex w-full items-start justify-between gap-4 text-left"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${getEmailDirectionTone(email.direction)}`}
                    >
                      {email.direction === "sent" ? "Enviado" : "Recebido"}
                    </span>
                    <span className="text-sm text-slate-500">{formatDateTime(email.date)}</span>
                  </div>
                  <h3 className="mt-3 text-base font-semibold text-slate-900">{email.subject}</h3>
                  <p className="mt-1 text-sm text-slate-500">
                    {email.from} → {email.to}
                  </p>
                  <p className="mt-3 line-clamp-2 text-sm text-slate-600">{email.body}</p>
                </div>
                <ChevronDown
                  className={`mt-1 h-4 w-4 flex-none text-slate-400 transition-transform ${
                    isExpanded ? "rotate-180" : ""
                  }`}
                />
              </button>

              {isExpanded && (
                <div className="mt-4 rounded-2xl bg-slate-50 p-4 text-sm leading-relaxed text-slate-700">
                  {email.body}
                </div>
              )}
            </article>
          );
        })}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Novo e-mail</DialogTitle>
            <DialogDescription>Compositor simples para registrar o envio.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-3">
            <Input
              placeholder="Para"
              value={form.to}
              onChange={(event) => setForm((current) => ({ ...current, to: event.target.value }))}
            />
            <Input
              placeholder="Assunto"
              value={form.subject}
              onChange={(event) =>
                setForm((current) => ({ ...current, subject: event.target.value }))
              }
            />
            <Textarea
              placeholder="Corpo do e-mail"
              value={form.body}
              onChange={(event) =>
                setForm((current) => ({ ...current, body: event.target.value }))
              }
              className="min-h-[180px]"
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button
              onClick={() => void submit()}
              disabled={submitting || !form.to || !form.subject || !form.body}
            >
              {submitting ? "Enviando..." : "Enviar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default EmailTab;
