export type PipelineStage =
  | "qualified"
  | "contact_made"
  | "demo_scheduled"
  | "proposal_made"
  | "negotiations_started";

export type DealOutcome = "open" | "won" | "lost";

export interface Deal {
  id: string;
  title: string;
  company: string;
  contact: string;
  owner: string;
  value: number;
  acv: number;
  arr: number;
  mrr: number;
  score: number;
  stage: PipelineStage;
  createdAt: string;
  source: string[];
  nextAction: string;
  followerCount: number;
  outcome: DealOutcome;
  nativeFieldValues: Record<string, string | number | boolean | string[] | null>;
  customFieldValues: Record<string, string | number | boolean | string[] | null>;
}

export interface Activity {
  id: string;
  type: "note" | "call" | "email" | "task" | "stage_change";
  title: string;
  description?: string;
  author: string;
  createdAt: string;
}

export interface Note {
  id: string;
  body: string;
  author: string;
  createdAt: string;
}

export interface Call {
  id: string;
  contact: string;
  duration: number;
  result: "connected" | "voicemail" | "no_answer";
  notes?: string;
  date: string;
  owner: string;
}

export interface EmailRecord {
  id: string;
  from: string;
  to: string;
  subject: string;
  body: string;
  direction: "sent" | "received";
  date: string;
}

export interface DealFile {
  id: string;
  name: string;
  size: number;
  type: string;
  uploadedAt: string;
  url: string;
}

export interface DealDocument extends DealFile {
  category: "contract" | "nda" | "proposal";
  status: "draft" | "signed" | "pending";
}

export interface InvoiceItem {
  id: string;
  service: string;
  qty: number;
  unitPrice: number;
}

export interface DealInvoice {
  status: "pending" | "sent" | "paid";
  items: InvoiceItem[];
}

export interface DealRecord {
  deal: Deal;
  activities: Activity[];
  notes: Note[];
  calls: Call[];
  emails: EmailRecord[];
  files: DealFile[];
  documents: DealDocument[];
  invoice: DealInvoice;
}
