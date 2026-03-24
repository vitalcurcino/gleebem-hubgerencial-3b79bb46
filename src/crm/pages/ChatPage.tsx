import { useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { crmLeadMessages } from "../../data/crmMockData";
import type { CRMChatThread } from "../types/crm";

export default function ChatPage() {
  const navigate = useNavigate();
  const { threadId } = useParams();
  const [filter, setFilter] = useState<CRMChatThread["status"] | "all">("all");
  const [draftMessage, setDraftMessage] = useState("");

  const threads = useMemo<CRMChatThread[]>(
    () =>
      crmLeadMessages.map((lead, index) => ({
        id: lead.id,
        leadName: lead.lead,
        company: lead.company,
        owner: lead.assignee,
        unreadCount: index === 0 ? 3 : 1,
        dealId: String(index + 1),
        dealTitle: `Negócio ${lead.company}`,
        dealValue: index === 0 ? 18500 : index === 1 ? 9200 : 26400,
        stageLabel: index === 0 ? "Qualificado" : index === 1 ? "Contato Feito" : "Demo Agendada",
        nextAction: "Retornar com proposta revisada",
        lastMessagePreview: lead.lastMessage,
        status: index === 0 ? "unread" : index === 1 ? "waiting" : "late",
        messages: [
          { id: `${lead.id}-1`, direction: "incoming", body: lead.lastMessage, sentAt: "09:12" },
          { id: `${lead.id}-2`, direction: "outgoing", body: "Perfeito. Vou te enviar o próximo passo ainda hoje.", sentAt: "09:18" },
        ],
      })),
    [],
  );

  const visibleThreads = filter === "all" ? threads : threads.filter((thread) => thread.status === filter);
  const activeThread = visibleThreads.find((thread) => thread.id === threadId) ?? threads.find((thread) => thread.id === threadId) ?? threads[0];

  return (
    <div className="grid h-full min-h-[calc(100vh-120px)] gap-4 xl:grid-cols-[220px_1fr_260px]">
      <aside className="rounded-3xl border border-slate-200 bg-white p-3">
        <div className="mb-3 flex flex-wrap gap-2">
          {[
            { id: "all", label: "Todos" },
            { id: "unread", label: "Não lidos" },
            { id: "waiting", label: "Aguardando resposta" },
            { id: "late", label: "Atrasados" },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setFilter(item.id as typeof filter)}
              className={`rounded-full px-3 py-1 text-xs font-medium ${
                filter === item.id ? "bg-[#eef4ff] text-[#1E6DEB]" : "bg-slate-100 text-slate-600"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="space-y-2">
          {visibleThreads.map((thread) => (
            <button
              key={thread.id}
              type="button"
              onClick={() => navigate(`/crm/chat/${thread.id}`)}
              className="w-full rounded-2xl border border-slate-200 p-3 text-left"
            >
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold text-slate-900">{thread.leadName}</p>
                {thread.unreadCount > 0 && (
                  <span className="rounded-full bg-rose-500 px-2 py-0.5 text-[11px] font-semibold text-white">
                    {thread.unreadCount}
                  </span>
                )}
              </div>
              <p className="mt-1 text-xs text-slate-500">{thread.lastMessagePreview}</p>
            </button>
          ))}
        </div>
      </aside>

      <div className="flex min-h-0 flex-col gap-4">
        <div className="flex-1 space-y-4 rounded-3xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <p className="text-lg font-semibold text-slate-900">{activeThread.leadName}</p>
              <p className="text-sm text-slate-500">
                {activeThread.company} · {activeThread.dealValue.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
              </p>
            </div>
            <Button variant="outline" className="border-slate-200 text-slate-700" onClick={() => navigate(`/crm/deals/${activeThread.dealId}`)}>
              Ver deal
            </Button>
          </div>

          <div className="space-y-3">
            {activeThread.messages.map((message) => (
              <div key={message.id} className={`flex ${message.direction === "outgoing" ? "justify-end" : "justify-start"}`}>
                <div
                  className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm ${
                    message.direction === "outgoing" ? "bg-[#1E6DEB] text-white" : "bg-slate-100 text-slate-800"
                  }`}
                >
                  <p>{message.body}</p>
                  <p className={`mt-2 text-[11px] ${message.direction === "outgoing" ? "text-blue-100" : "text-slate-500"}`}>
                    {message.sentAt}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="flex gap-2 rounded-3xl border border-slate-200 bg-white p-3">
          <Input value={draftMessage} onChange={(event) => setDraftMessage(event.target.value)} placeholder="Digite sua mensagem..." className="border-slate-200 text-slate-900" />
          <Button className="bg-[#1E6DEB] text-white hover:bg-[#185cc8]">Enviar</Button>
        </div>
      </div>

      <aside className="w-[260px] flex-none rounded-3xl border border-slate-200 bg-white p-4">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-slate-400">Contexto do deal</p>
        <div className="mt-4 space-y-4 text-sm">
          <div><p className="text-slate-400">Empresa</p><p className="font-medium text-slate-900">{activeThread.company}</p></div>
          <div><p className="text-slate-400">Etapa</p><p className="font-medium text-slate-900">{activeThread.stageLabel}</p></div>
          <div><p className="text-slate-400">Valor</p><p className="font-medium text-slate-900">{activeThread.dealValue.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}</p></div>
          <div><p className="text-slate-400">Responsável</p><p className="font-medium text-slate-900">{activeThread.owner}</p></div>
          <div><p className="text-slate-400">Próxima ação</p><p className="font-medium text-slate-900">{activeThread.nextAction}</p></div>
          <Button className="w-full bg-[#1E6DEB] text-white hover:bg-[#185cc8]">Registrar follow-up</Button>
        </div>
      </aside>
    </div>
  );
}
