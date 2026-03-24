import { useMemo, useState } from "react";
import { Button } from "../../components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../../components/ui/select";
import type { CRMCalendarEvent } from "../types/crm";

const tone: Record<CRMCalendarEvent["type"], string> = {
  call: "bg-[#E6F1FB] text-[#24588A]",
  demo: "bg-[#EEEDFE] text-[#5D52C7]",
  follow_up: "bg-[#EAF3DE] text-[#4E7A2D]",
  meeting: "bg-[#FAEEDA] text-[#9A6B19]",
};

export default function CalendarPage() {
  const [view, setView] = useState<"mes" | "semana" | "dia">("semana");
  const [ownerFilter, setOwnerFilter] = useState("all");

  const events = useMemo<CRMCalendarEvent[]>(
    () => [
      { id: "1", title: "Call de qualificação", type: "call", owner: "Alex Silva", dealTitle: "Plano Corporativo Minas Telecom", date: "2026-03-24 10:30", durationMinutes: 30, channel: "WhatsApp" },
      { id: "2", title: "Demo comercial", type: "demo", owner: "Barbara Costa", dealTitle: "Expansão Nordeste Motos", date: "2026-03-24 14:00", durationMinutes: 45, channel: "Google Meet" },
      { id: "3", title: "Follow-up de proposta", type: "follow_up", owner: "Rebeca Melo", dealTitle: "Pacote startup Sape Tecnologia", date: "2026-03-25 09:00", durationMinutes: 20, channel: "E-mail" },
      { id: "4", title: "Reunião de fechamento", type: "meeting", owner: "Alex Silva", dealTitle: "Programa de bem-estar Tem Saúde", date: "2026-03-25 16:00", durationMinutes: 60, channel: "Meet" },
    ],
    [],
  );

  const visibleEvents = ownerFilter === "all" ? events : events.filter((event) => event.owner === ownerFilter);

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-950">Calendário</h1>
          <p className="mt-1 text-sm text-slate-500">Agenda comercial com demos, ligações, follow-ups e reuniões.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {(["mes", "semana", "dia"] as const).map((item) => (
            <Button key={item} variant={view === item ? "default" : "outline"} className={view === item ? "bg-[#1E6DEB] text-white hover:bg-[#185cc8]" : "border-slate-200 text-slate-700"} onClick={() => setView(item)}>
              {item === "mes" ? "Mês" : item === "semana" ? "Semana" : "Dia"}
            </Button>
          ))}
          <Select value={ownerFilter} onValueChange={setOwnerFilter}>
            <SelectTrigger className="w-[220px] border-slate-200 text-slate-900"><SelectValue placeholder="Filtrar vendedor" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Toda a equipe</SelectItem>
              {Array.from(new Set(events.map((event) => event.owner))).map((owner) => <SelectItem key={owner} value={owner}>{owner}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      </header>

      <div className="grid gap-4 xl:grid-cols-2">
        {visibleEvents.map((event) => (
          <div key={event.id} className="rounded-3xl border border-slate-200 bg-white p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-lg font-semibold text-slate-900">{event.title}</p>
                <p className="mt-1 text-sm text-slate-500">{event.date} · {event.durationMinutes} min · {event.channel}</p>
              </div>
              <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${tone[event.type]}`}>
                {event.type === "call" ? "Ligação" : event.type === "demo" ? "Demo" : event.type === "follow_up" ? "Follow-up" : "Reunião"}
              </span>
            </div>
            <div className="mt-4 grid gap-3 text-sm text-slate-700">
              <div><span className="text-slate-400">Deal:</span> {event.dealTitle}</div>
              <div><span className="text-slate-400">Responsável:</span> {event.owner}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
