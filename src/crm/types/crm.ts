export type LeadStatus = "novo" | "em_contato" | "qualificado" | "perdido";

export interface CRMLead {
  id: string;
  name: string;
  email: string;
  company: string;
  segment: string;
  campaign: string;
  sdr: string;
  status: LeadStatus;
  phone: string;
  notes: string;
}

export interface CRMChatMessage {
  id: string;
  direction: "incoming" | "outgoing";
  body: string;
  sentAt: string;
}

export interface CRMChatThread {
  id: string;
  leadName: string;
  company: string;
  owner: string;
  unreadCount: number;
  dealId: string;
  dealTitle: string;
  dealValue: number;
  stageLabel: string;
  nextAction: string;
  lastMessagePreview: string;
  status: "all" | "unread" | "waiting" | "late";
  messages: CRMChatMessage[];
}

export interface CRMCalendarEvent {
  id: string;
  title: string;
  type: "call" | "demo" | "follow_up" | "meeting";
  owner: string;
  dealTitle: string;
  date: string;
  durationMinutes: number;
  channel: string;
}
