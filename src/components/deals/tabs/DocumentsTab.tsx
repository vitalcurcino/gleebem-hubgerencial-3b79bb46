import { useMemo, useState } from "react";
import { FileSignature, Plus } from "lucide-react";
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
import { useToast } from "../../../hooks/use-toast";
import type { DealDocument } from "../../../types/deal";
import type { DealTabProps } from "../deal-tab-types";
import {
  formatDateTime,
  formatFileSize,
  getDocumentCategoryLabel,
  getDocumentStatusTone,
} from "../deal-utils";

const EMPTY_FORM = {
  name: "",
  category: "proposal" as DealDocument["category"],
  status: "draft" as DealDocument["status"],
  file: undefined as File | undefined,
};

const DocumentsTab = ({ documents, onAddDocument }: DealTabProps) => {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);

  const groupedDocuments = useMemo(
    () =>
      documents.reduce<Record<DealDocument["category"], DealDocument[]>>(
        (accumulator, document) => {
          accumulator[document.category].push(document);
          return accumulator;
        },
        { contract: [], nda: [], proposal: [] },
      ),
    [documents],
  );

  const submit = async () => {
    try {
      setSubmitting(true);
      await onAddDocument(form);
      setOpen(false);
      setForm(EMPTY_FORM);
      toast({
        title: "Documento adicionado",
        description: "O documento foi salvo na negociação.",
      });
    } catch {
      toast({
        title: "Falha ao adicionar documento",
        description: "Não foi possível concluir o envio.",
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
          <h2 className="text-lg font-semibold text-slate-900">Documentos</h2>
          <p className="text-sm text-slate-500">
            Contratos, NDAs e propostas separados por tipo.
          </p>
        </div>
        <Button variant="outline" onClick={() => setOpen(true)}>
          <Plus className="h-4 w-4" />
          Novo documento
        </Button>
      </div>

      {(Object.keys(groupedDocuments) as DealDocument["category"][]).map((category) => (
        <section key={category} className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold uppercase tracking-[0.18em] text-slate-400">
              {getDocumentCategoryLabel(category)}
            </h3>
            <span className="text-sm text-slate-500">
              {groupedDocuments[category].length} itens
            </span>
          </div>

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {groupedDocuments[category].map((document) => (
              <button
                key={document.id}
                type="button"
                onClick={() => window.open(document.url, "_blank", "noopener,noreferrer")}
                className="rounded-3xl border border-slate-200 bg-white p-5 text-left shadow-sm transition hover:border-slate-300 hover:shadow-md"
              >
                <div className="flex items-center justify-between">
                  <div className="rounded-2xl bg-slate-100 p-3 text-slate-700">
                    <FileSignature className="h-5 w-5" />
                  </div>
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${getDocumentStatusTone(document.status)}`}
                  >
                    {document.status === "signed"
                      ? "Assinado"
                      : document.status === "pending"
                        ? "Pendente"
                        : "Draft"}
                  </span>
                </div>
                <h4 className="mt-4 text-base font-semibold text-slate-900">{document.name}</h4>
                <p className="mt-2 text-sm text-slate-500">
                  {formatFileSize(document.size)} · {formatDateTime(document.uploadedAt)}
                </p>
              </button>
            ))}
          </div>
        </section>
      ))}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Novo documento</DialogTitle>
            <DialogDescription>
              Adicione arquivo, categoria e status do documento.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-3">
            <Input
              placeholder="Nome do documento"
              value={form.name}
              onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
            />
            <div className="grid grid-cols-3 gap-2">
              {[
                { value: "proposal", label: "Proposta" },
                { value: "nda", label: "NDA" },
                { value: "contract", label: "Contrato" },
              ].map((category) => (
                <button
                  key={category.value}
                  type="button"
                  onClick={() =>
                    setForm((current) => ({
                      ...current,
                      category: category.value as DealDocument["category"],
                    }))
                  }
                  className={`rounded-xl border px-3 py-2 text-sm ${
                    form.category === category.value
                      ? "border-[#133c95] bg-[#133c95] text-white"
                      : "border-slate-200 bg-white text-slate-600"
                  }`}
                >
                  {category.label}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-3 gap-2">
              {[
                { value: "draft", label: "Draft" },
                { value: "pending", label: "Pendente" },
                { value: "signed", label: "Assinado" },
              ].map((status) => (
                <button
                  key={status.value}
                  type="button"
                  onClick={() =>
                    setForm((current) => ({
                      ...current,
                      status: status.value as DealDocument["status"],
                    }))
                  }
                  className={`rounded-xl border px-3 py-2 text-sm ${
                    form.status === status.value
                      ? "border-[#133c95] bg-[#133c95] text-white"
                      : "border-slate-200 bg-white text-slate-600"
                  }`}
                >
                  {status.label}
                </button>
              ))}
            </div>
            <Input
              type="file"
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  file: event.target.files?.[0],
                  name: current.name || event.target.files?.[0]?.name || "",
                }))
              }
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button onClick={() => void submit()} disabled={submitting || !form.name}>
              {submitting ? "Salvando..." : "Salvar documento"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default DocumentsTab;
