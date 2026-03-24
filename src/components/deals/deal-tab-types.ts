import type {
  Activity,
  Call,
  DealDocument,
  DealFile,
  DealInvoice,
  EmailRecord,
  Note,
} from "../../types/deal";

export interface DealTabProps {
  activities: Activity[];
  notes: Note[];
  calls: Call[];
  emails: EmailRecord[];
  files: DealFile[];
  documents: DealDocument[];
  invoice: DealInvoice;
  onAddActivity: (payload: {
    type: Activity["type"];
    title: string;
    description?: string;
  }) => Promise<void>;
  onAddNote: (body: string) => Promise<void>;
  onUpdateNote: (noteId: string, body: string) => Promise<void>;
  onAddCall: (payload: Omit<Call, "id">) => Promise<void>;
  onAddEmail: (payload: Omit<EmailRecord, "id">) => Promise<void>;
  onAddFiles: (files: FileList | File[]) => Promise<void>;
  onAddDocument: (payload: {
    file?: File;
    name: string;
    category: DealDocument["category"];
    status: DealDocument["status"];
  }) => Promise<void>;
  onAddInvoiceItem: () => Promise<void>;
  onUpdateInvoiceItem: (
    itemId: string,
    patch: Partial<DealInvoice["items"][number]>,
  ) => Promise<void>;
  onUpdateInvoiceStatus: (status: DealInvoice["status"]) => Promise<void>;
}
