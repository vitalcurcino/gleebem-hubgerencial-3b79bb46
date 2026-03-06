import { useState, useCallback, useEffect, useRef } from "react";
import { RefreshCw, Mail, MessageCircle, CheckCircle2, XCircle, ChevronDown, ChevronUp, Send, PencilLine, Trash2 } from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { toast } from "@/components/ui/sonner";
import { cn } from "@/lib/utils";

type Deal = {
  dealId: string;
  dealTitle: string;
  stageId: string;
  stageName: string;
  contactName: string;
  email: string;
  whatsappNumber: string;
  hasEmail: boolean;
  hasWhatsapp: boolean;
  track: string;
  daysInStage: number;
  emailSubject: string;
  emailBody: string;
  whatsappMsg: string;
  status: "pending" | "approved" | "rejected" | "sent";
};

const STAGES = [
  { id: "NEW", label: "New" },
  { id: "PREPAYMENT_INVOICE", label: "Pré-Pagamento" },
  { id: "EXECUTING", label: "Executando" },
  { id: "FINAL_INVOICE", label: "Fatura Final" },
  { id: "CONTRATO", label: "Contrato" },
];

const WEBHOOK_GET = "https://n8n.gleebem.com.br/webhook/nutricao-buscar-sugestoes";
const WEBHOOK_POST = "https://n8n.gleebem.com.br/webhook/nutricao-aprovacao";

const STORAGE_KEY = "nutricao_deals";

function usePersistentState<T>(key: string, defaultValue: T): [T, React.Dispatch<React.SetStateAction<T>>] {
  const [state, _setState] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(key);
      if (raw) {
        const parsed = JSON.parse(raw);
        return parsed;
      }
    } catch (e) {
      console.error("[NutricaoFunil] Failed to load from localStorage", e);
    }
    return defaultValue;
  });

  const setState: React.Dispatch<React.SetStateAction<T>> = useCallback((value) => {
    _setState((prev) => {
      const next = typeof value === 'function' ? (value as (prev: T) => T)(prev) : value;
      try {
        localStorage.setItem(key, JSON.stringify(next));
      } catch (e) {
        console.error("[NutricaoFunil] Failed to persist to localStorage", e);
      }
      return next;
    });
  }, [key]);

  return [state, setState];
}

export function NutricaoFunil() {
  const [deals, setDeals] = usePersistentState<Deal[]>(STORAGE_KEY, []);
  const [loading, setLoading] = useState(false);
  const [sendingIds, setSendingIds] = useState<Set<string>>(new Set());
  const hasFetchedRef = useRef(false);

  // Reject dialog
  const [rejectDeal, setRejectDeal] = useState<Deal | null>(null);
  const [rejectMsg, setRejectMsg] = useState("");

  // Bulk approve dialog
  const [bulkStage, setBulkStage] = useState<string | null>(null);

  // Bulk edit dialog
  const [editStage, setEditStage] = useState<string | null>(null);
  const [bulkEmail, setBulkEmail] = useState("");
  const [bulkWhatsapp, setBulkWhatsapp] = useState("");

  const fetchSuggestions = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(WEBHOOK_GET);
      if (!res.ok) throw new Error("Erro ao buscar sugestões");
      const data: Deal[] = await res.json();
      setDeals(data.map((d) => ({ ...d, status: d.status || "pending" })));
      toast.success("Sugestões atualizadas!");
    } catch {
      toast.error("Não foi possível buscar sugestões. Tente novamente.");
    } finally {
      setLoading(false);
    }
  }, []);

  // Auto-fetch on mount if no cached data
  useEffect(() => {
    if (!hasFetchedRef.current && deals.length === 0) {
      hasFetchedRef.current = true;
      fetchSuggestions();
    }
  }, []);

  const updateDeal = (dealId: string, patch: Partial<Deal>) => {
    setDeals((prev) => prev.map((d) => (d.dealId === dealId ? { ...d, ...patch } : d)));
  };

  const approveDeal = async (deal: Deal) => {
    setSendingIds((s) => new Set(s).add(deal.dealId));
    try {
      const res = await fetch(WEBHOOK_POST, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "APROVAR",
          dealId: deal.dealId,
          dealTitle: deal.dealTitle,
          contactId: deal.contactName,
          email: deal.email,
          whatsappNumber: deal.whatsappNumber,
          hasEmail: deal.hasEmail,
          hasWhatsapp: deal.hasWhatsapp,
          emailSubject: deal.emailSubject,
          emailBody: deal.emailBody,
          whatsappMsg: deal.whatsappMsg,
          track: deal.track,
          currentStep: 0,
        }),
      });
      if (!res.ok) throw new Error();
      updateDeal(deal.dealId, { status: "sent" });
      toast.success(`Deal "${deal.dealTitle}" aprovado!`);
    } catch {
      toast.error(`Erro ao aprovar "${deal.dealTitle}".`);
    } finally {
      setSendingIds((s) => {
        const n = new Set(s);
        n.delete(deal.dealId);
        return n;
      });
    }
  };

  const handleReject = async () => {
    if (!rejectDeal) return;
    setSendingIds((s) => new Set(s).add(rejectDeal.dealId));
    try {
      const res = await fetch(WEBHOOK_POST, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "REJEITAR",
          dealId: rejectDeal.dealId,
          dealTitle: rejectDeal.dealTitle,
          contactId: rejectDeal.contactName,
          email: rejectDeal.email,
          whatsappNumber: rejectDeal.whatsappNumber,
          hasEmail: rejectDeal.hasEmail,
          hasWhatsapp: rejectDeal.hasWhatsapp,
          emailSubject: rejectDeal.emailSubject,
          emailBody: rejectMsg,
          whatsappMsg: rejectMsg,
          track: rejectDeal.track,
          currentStep: 0,
        }),
      });
      if (!res.ok) throw new Error();
      updateDeal(rejectDeal.dealId, { status: "rejected" });
      toast.success("Deal rejeitado e reescrita enviada.");
    } catch {
      toast.error("Erro ao rejeitar deal.");
    } finally {
      setSendingIds((s) => {
        const n = new Set(s);
        n.delete(rejectDeal!.dealId);
        return n;
      });
      setRejectDeal(null);
      setRejectMsg("");
    }
  };

  const pendingByStage = (stageId: string) => deals.filter((d) => d.stageId === stageId && d.status === "pending");
  const dealsByStage = (stageId: string) => deals.filter((d) => d.stageId === stageId);

  const handleBulkApprove = async () => {
    if (!bulkStage) return;
    const pending = pendingByStage(bulkStage);
    setBulkStage(null);
    for (const deal of pending) {
      await approveDeal(deal);
    }
  };

  const handleBulkEdit = () => {
    if (!editStage) return;
    const pending = pendingByStage(editStage);
    pending.forEach((d) => {
      updateDeal(d.dealId, {
        whatsappMsg: bulkWhatsapp || d.whatsappMsg,
        emailBody: bulkEmail || d.emailBody,
      });
    });
    toast.success("Mensagens atualizadas para todos os deals da etapa.");
    // Now auto-approve all
    const updated = deals
      .filter((d) => d.stageId === editStage && d.status === "pending")
      .map((d) => ({ ...d, whatsappMsg: bulkWhatsapp || d.whatsappMsg, emailBody: bulkEmail || d.emailBody }));
    setEditStage(null);
    setBulkEmail("");
    setBulkWhatsapp("");
    (async () => {
      for (const deal of updated) {
        await approveDeal(deal);
      }
    })();
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">Nutrição de Funil</h2>
        <div className="flex gap-2">
          {deals.length > 0 && (
            <Button onClick={() => { localStorage.removeItem(STORAGE_KEY); setDeals([]); toast.success("Cache limpo!"); }} variant="ghost" size="sm">
              <Trash2 className="h-4 w-4 mr-1" />
              Limpar cache
            </Button>
          )}
          <Button onClick={fetchSuggestions} disabled={loading} variant="outline" size="sm">
            <RefreshCw className={cn("h-4 w-4 mr-1", loading && "animate-spin")} />
            Atualizar sugestões
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-48 w-full rounded-lg" />
          ))}
        </div>
      ) : deals.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            <p>Nenhuma sugestão carregada. Clique em "Atualizar sugestões" para buscar deals.</p>
          </CardContent>
        </Card>
      ) : (
        <Tabs defaultValue={STAGES[0].id} className="space-y-4">
          <TabsList className="flex flex-wrap h-auto gap-1">
            {STAGES.map((s) => {
              const count = pendingByStage(s.id).length;
              return (
                <TabsTrigger key={s.id} value={s.id} className="flex items-center gap-1.5">
                  {s.label}
                  {count > 0 && (
                    <Badge variant="secondary" className="h-5 min-w-[20px] px-1.5 text-xs">
                      {count}
                    </Badge>
                  )}
                </TabsTrigger>
              );
            })}
          </TabsList>

          {STAGES.map((stage) => (
            <TabsContent key={stage.id} value={stage.id} className="space-y-4">
              {/* Bulk actions */}
              {pendingByStage(stage.id).length > 0 && (
                <div className="flex gap-2 flex-wrap">
                  <Button size="sm" onClick={() => setBulkStage(stage.id)}>
                    <CheckCircle2 className="h-4 w-4 mr-1" />
                    Aprovar todos da etapa
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => setEditStage(stage.id)}>
                    <PencilLine className="h-4 w-4 mr-1" />
                    Editar mensagem padrão para todos
                  </Button>
                </div>
              )}

              {dealsByStage(stage.id).length === 0 ? (
                <p className="text-sm text-muted-foreground py-8 text-center">Nenhum deal nesta etapa.</p>
              ) : (
                dealsByStage(stage.id).map((deal) => (
                  <DealCard
                    key={deal.dealId}
                    deal={deal}
                    sending={sendingIds.has(deal.dealId)}
                    onUpdate={(patch) => updateDeal(deal.dealId, patch)}
                    onApprove={() => approveDeal(deal)}
                    onReject={() => {
                      setRejectDeal(deal);
                      setRejectMsg("");
                    }}
                  />
                ))
              )}
            </TabsContent>
          ))}
        </Tabs>
      )}

      {/* Reject Dialog */}
      <Dialog open={!!rejectDeal} onOpenChange={(o) => !o && setRejectDeal(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Rejeitar e reescrever</DialogTitle>
            <DialogDescription>Escreva a nova mensagem que será enviada no lugar da sugestão.</DialogDescription>
          </DialogHeader>
          <Textarea
            value={rejectMsg}
            onChange={(e) => setRejectMsg(e.target.value)}
            placeholder="Digite a nova mensagem..."
            className="min-h-[100px]"
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setRejectDeal(null)}>Cancelar</Button>
            <Button variant="destructive" disabled={!rejectMsg.trim() || sendingIds.has(rejectDeal?.dealId ?? "")} onClick={handleReject}>
              Confirmar e Enviar reescrita
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Bulk Approve Dialog */}
      <Dialog open={!!bulkStage} onOpenChange={(o) => !o && setBulkStage(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Aprovar todos da etapa</DialogTitle>
            <DialogDescription>
              Você está prestes a aprovar e enviar {bulkStage ? pendingByStage(bulkStage).length : 0} deal(s). Deseja continuar?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setBulkStage(null)}>Cancelar</Button>
            <Button onClick={handleBulkApprove}>
              <Send className="h-4 w-4 mr-1" /> Confirmar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Bulk Edit Dialog */}
      <Dialog open={!!editStage} onOpenChange={(o) => !o && setEditStage(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Editar mensagem padrão para todos</DialogTitle>
            <DialogDescription>
              A mensagem será aplicada a todos os deals pendentes da etapa e depois enviada.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <label className="text-sm font-medium">Corpo do e-mail</label>
              <Textarea value={bulkEmail} onChange={(e) => setBulkEmail(e.target.value)} placeholder="Novo corpo do e-mail..." className="min-h-[80px]" />
            </div>
            <div>
              <label className="text-sm font-medium">Mensagem WhatsApp</label>
              <Textarea value={bulkWhatsapp} onChange={(e) => setBulkWhatsapp(e.target.value)} placeholder="Nova mensagem WhatsApp..." className="min-h-[60px]" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditStage(null)}>Cancelar</Button>
            <Button onClick={handleBulkEdit}>Salvar e Aprovar todos</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

/* ─── Deal Card ─── */

function DealCard({
  deal,
  sending,
  onUpdate,
  onApprove,
  onReject,
}: {
  deal: Deal;
  sending: boolean;
  onUpdate: (patch: Partial<Deal>) => void;
  onApprove: () => void;
  onReject: () => void;
}) {
  const [emailOpen, setEmailOpen] = useState(false);
  const [whatsOpen, setWhatsOpen] = useState(false);

  const borderClass =
    deal.status === "sent"
      ? "border-green-500/60"
      : deal.status === "rejected"
        ? "border-red-500/60"
        : "border-amber-400/60";

  return (
    <Card className={cn("border-l-4 transition-colors", borderClass)}>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-base">{deal.dealTitle}</span>
            {deal.status === "sent" && <Badge className="bg-green-100 text-green-700 border-green-200">✅ Enviado</Badge>}
            {deal.status === "rejected" && <Badge className="bg-red-100 text-red-700 border-red-200">❌ Rejeitado</Badge>}
          </div>
          <div className="flex items-center gap-1.5">
            {deal.track && <Badge variant="secondary">{deal.track}</Badge>}
            <Badge variant="outline" className="text-xs">{deal.daysInStage} dias na etapa</Badge>
          </div>
        </div>
        <div className="flex items-center gap-3 text-sm text-muted-foreground mt-1">
          <span>{deal.contactName}</span>
          {deal.hasEmail && <Mail className="h-3.5 w-3.5" />}
          {deal.hasWhatsapp && <MessageCircle className="h-3.5 w-3.5" />}
        </div>
      </CardHeader>

      <CardContent className="space-y-3">
        {/* Email section */}
        <Collapsible open={emailOpen} onOpenChange={setEmailOpen}>
          <CollapsibleTrigger asChild>
            <button className="flex items-center gap-1.5 text-sm font-medium hover:text-primary transition-colors w-full text-left">
              📧 E-mail {emailOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            </button>
          </CollapsibleTrigger>
          <CollapsibleContent className="mt-2 space-y-2">
            <Input
              value={deal.emailSubject}
              onChange={(e) => onUpdate({ emailSubject: e.target.value })}
              placeholder="Assunto"
              disabled={deal.status !== "pending"}
            />
            <Textarea
              value={deal.emailBody}
              onChange={(e) => onUpdate({ emailBody: e.target.value })}
              placeholder="Corpo do e-mail"
              className="min-h-[100px]"
              disabled={deal.status !== "pending"}
            />
          </CollapsibleContent>
        </Collapsible>

        {/* WhatsApp section */}
        <Collapsible open={whatsOpen} onOpenChange={setWhatsOpen}>
          <CollapsibleTrigger asChild>
            <button className="flex items-center gap-1.5 text-sm font-medium hover:text-primary transition-colors w-full text-left">
              💬 WhatsApp {whatsOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            </button>
          </CollapsibleTrigger>
          <CollapsibleContent className="mt-2">
            <Textarea
              value={deal.whatsappMsg}
              onChange={(e) => onUpdate({ whatsappMsg: e.target.value })}
              placeholder="Mensagem WhatsApp"
              className="min-h-[80px]"
              disabled={deal.status !== "pending"}
            />
          </CollapsibleContent>
        </Collapsible>

        {/* Actions */}
        {deal.status === "pending" && (
          <div className="flex gap-2 pt-2 border-t border-border">
            <Button size="sm" disabled={sending} onClick={onApprove}>
              <CheckCircle2 className="h-4 w-4 mr-1" />
              Aprovar e Enviar
            </Button>
            <Button size="sm" variant="destructive" disabled={sending} onClick={onReject}>
              <XCircle className="h-4 w-4 mr-1" />
              Rejeitar
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
