import { format } from "date-fns";
import type {
  Call,
  DealDocument,
  DealFile,
  EmailRecord,
  PipelineStage,
} from "../../types/deal";

export const PIPELINE_STAGE_LABELS: Record<PipelineStage, string> = {
  qualified: "Qualificado",
  contact_made: "Contato Feito",
  demo_scheduled: "Demo Agendada",
  proposal_made: "Proposta Feita",
  negotiations_started: "Negociação Iniciada",
};

export const DEAL_TABS = [
  { id: "activity", label: "Atividade" },
  { id: "notes", label: "Notas" },
  { id: "calls", label: "Ligações" },
  { id: "email", label: "E-mail" },
  { id: "files", label: "Arquivos" },
  { id: "documents", label: "Documentos" },
  { id: "invoice", label: "Fatura" },
] as const;

export type DealTabId = (typeof DEAL_TABS)[number]["id"];

export const formatCurrency = (value: number) =>
  new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    maximumFractionDigits: 0,
  }).format(value);

export const formatFileSize = (size: number) => {
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
};

export const formatShortDate = (value: string) => format(new Date(value), "dd/MM/yyyy");

export const formatDateTime = (value: string) =>
  format(new Date(value), "dd/MM/yyyy 'às' HH:mm");

export const getScoreTone = (score: number) => {
  if (score >= 80) return "bg-emerald-100 text-emerald-700 border-emerald-200";
  if (score >= 60) return "bg-amber-100 text-amber-700 border-amber-200";
  return "bg-rose-100 text-rose-700 border-rose-200";
};

export const getCallResultTone = (result: Call["result"]) => {
  switch (result) {
    case "connected":
      return "bg-emerald-100 text-emerald-700";
    case "voicemail":
      return "bg-amber-100 text-amber-700";
    default:
      return "bg-slate-200 text-slate-700";
  }
};

export const getEmailDirectionTone = (direction: EmailRecord["direction"]) =>
  direction === "sent"
    ? "bg-sky-100 text-sky-700"
    : "bg-violet-100 text-violet-700";

export const getDocumentStatusTone = (status: DealDocument["status"]) => {
  switch (status) {
    case "signed":
      return "bg-emerald-100 text-emerald-700";
    case "pending":
      return "bg-amber-100 text-amber-700";
    default:
      return "bg-slate-200 text-slate-700";
  }
};

export const getDocumentCategoryLabel = (category: DealDocument["category"]) => {
  switch (category) {
    case "contract":
      return "Contratos";
    case "nda":
      return "NDAs";
    default:
      return "Propostas";
  }
};

export const getFileTypeLabel = (file: DealFile) => {
  const extension = file.name.split(".").pop()?.toUpperCase();
  return extension ?? file.type.toUpperCase();
};
