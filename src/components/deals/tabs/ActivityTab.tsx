import { useMemo, useState } from "react";
import {
  ArrowRightCircle,
  CheckCircle2,
  Mail,
  MessageSquareText,
  Phone,
} from "lucide-react";
import { Button } from "../../ui/button";
import { Textarea } from "../../ui/textarea";
import { useToast } from "../../../hooks/use-toast";
import type { Activity } from "../../../types/deal";
import type { DealTabProps } from "../deal-tab-types";
import { formatDateTime } from "../deal-utils";

const QUICK_ACTIONS: Array<{ type: Activity["type"]; label: string }> = [
  { type: "call", label: "Ligar" },
  { type: "email", label: "E-mail" },
  { type: "task", label: "Reunião" },
  { type: "task", label: "Tarefa" },
  { type: "note", label: "Nota" },
];

const ACTIVITY_ICONS: Record<Activity["type"], typeof Phone> = {
  call: Phone,
  note: MessageSquareText,
  stage_change: ArrowRightCircle,
  task: CheckCircle2,
  email: Mail,
};

const ActivityTab = ({ activities, onAddActivity }: DealTabProps) => {
  const { toast } = useToast();
  const [draft, setDraft] = useState("");
  const [quickType, setQuickType] = useState<Activity["type"]>("note");
  const [submitting, setSubmitting] = useState(false);
  const [expandedItems, setExpandedItems] = useState<string[]>([]);

  const sortedActivities = useMemo(
    () =>
      [...activities].sort(
        (left, right) =>
          new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime(),
      ),
    [activities],
  );

  const saveActivity = async () => {
    const content = draft.trim();
    if (!content) return;

    try {
      setSubmitting(true);
      await onAddActivity({
        type: quickType,
        title: content.slice(0, 72),
        description: content,
      });
      setDraft("");
      toast({
        title: "Atividade adicionada",
        description: "O item entrou na timeline da negociação.",
      });
    } catch {
      toast({
        title: "Falha ao salvar",
        description: "Não foi possível registrar a atividade.",
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-3xl border border-slate-200 bg-slate-50 p-4">
        <div className="flex flex-wrap gap-2">
          {QUICK_ACTIONS.map((action) => (
            <button
              key={`${action.type}-${action.label}`}
              type="button"
              onClick={() => setQuickType(action.type)}
              className={`rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
                quickType === action.type
                  ? "bg-[#133c95] text-white"
                  : "bg-white text-slate-600 hover:bg-slate-100"
              }`}
            >
              {action.label}
            </button>
          ))}
        </div>

        <div className="mt-4 space-y-3">
          <Textarea
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder="Adicionar atividade ou nota..."
            className="min-h-[120px] border-slate-200 bg-white text-slate-900 placeholder:text-slate-400"
          />
          <div className="flex justify-end">
            <Button onClick={() => void saveActivity()} disabled={submitting || !draft.trim()}>
              {submitting ? "Salvando..." : "Salvar"}
            </Button>
          </div>
        </div>
      </div>

      <div className="space-y-3">
        {sortedActivities.map((activity) => {
          const Icon = ACTIVITY_ICONS[activity.type];
          const isExpanded = expandedItems.includes(activity.id);

          return (
            <article
              key={activity.id}
              className="rounded-3xl border border-slate-200 bg-white p-5"
            >
              <div className="flex items-start gap-4">
                <div className="rounded-2xl bg-slate-100 p-3 text-slate-700">
                  <Icon className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-col gap-1 md:flex-row md:items-center md:justify-between">
                    <div>
                      <h3 className="text-base font-semibold text-slate-900">
                        {activity.title}
                      </h3>
                      <p className="text-sm text-slate-500">
                        {activity.author} · {formatDateTime(activity.createdAt)}
                      </p>
                    </div>

                    {activity.description && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                          setExpandedItems((current) =>
                            current.includes(activity.id)
                              ? current.filter((id) => id !== activity.id)
                              : [...current, activity.id],
                          )
                        }
                      >
                        {isExpanded ? "Ocultar" : "Expandir"}
                      </Button>
                    )}
                  </div>

                  {activity.description && (
                    <p
                      className={`mt-3 text-sm leading-relaxed text-slate-600 ${
                        isExpanded ? "" : "line-clamp-2"
                      }`}
                    >
                      {activity.description}
                    </p>
                  )}
                </div>
              </div>
            </article>
          );
        })}

        {!sortedActivities.length && (
          <div className="rounded-3xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center text-sm text-slate-500">
            Nenhuma atividade registrada ainda.
          </div>
        )}
      </div>
    </div>
  );
};

export default ActivityTab;
