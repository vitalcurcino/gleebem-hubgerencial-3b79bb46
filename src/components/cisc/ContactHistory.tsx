import { useMemo, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { MessageCircle, Phone, Users, Trash2, Filter, ChevronLeft, ChevronRight } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { useToast } from "@/hooks/use-toast";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger
} from "@/components/ui/alert-dialog";

type ContactRow = {
  id: string;
  happened_at: string;
  company_name: string;
  contact_type: string | null;
  contact_sentiment: string | null;
  cs_user_name: string | null;
  cs_user_email: string | null;
  feedback_notes: string | null;
};

const PAGE_SIZE = 12;

const contactTypeIcons = {
  presencial: Users,
  ligacao: Phone,
  whatsapp: MessageCircle
};

const contactTypeLabels = {
  presencial: "Presencial",
  ligacao: "Ligacao",
  whatsapp: "WhatsApp"
};

const sentimentConfig = {
  muito_positivo: { label: "Muito Positivo", emoji: "??", className: "bg-emerald-100 text-emerald-700 border-emerald-200" },
  positivo: { label: "Positivo", emoji: "??", className: "bg-emerald-100 text-emerald-700 border-emerald-200" },
  neutro: { label: "Neutro", emoji: "??", className: "bg-yellow-100 text-yellow-700 border-yellow-200" },
  negativo: { label: "Negativo", emoji: "??", className: "bg-orange-100 text-orange-700 border-orange-200" },
  muito_negativo: { label: "Muito Negativo", emoji: "??", className: "bg-rose-100 text-rose-700 border-rose-200" }
};

const avatarPalette = ["bg-emerald-200", "bg-sky-200", "bg-violet-200", "bg-amber-200", "bg-rose-200", "bg-teal-200"];

const toInitials = (name: string | null) => {
  if (!name) return "CS";
  const parts = name.split(" ").filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
};

const avatarClassFor = (seed: string) => {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) hash = (hash << 5) - hash + seed.charCodeAt(i);
  return avatarPalette[Math.abs(hash) % avatarPalette.length];
};

export function ContactHistory() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [responsibleFilter, setResponsibleFilter] = useState<string>("all");
  const [currentPage, setCurrentPage] = useState(1);

  const { data: contacts, isLoading } = useQuery({
    queryKey: ["contact-logs"],
    queryFn: async () => {
      const { data, error } = await supabase.from("cs_contact_logs").select("*").order("happened_at", { ascending: false });
      if (error) throw error;
      return (data || []) as ContactRow[];
    }
  });

  const deleteContactMutation = useMutation({
    mutationFn: async (contactId: string) => {
      const { error } = await supabase.from("cs_contact_logs").delete().eq("id", contactId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["contact-logs"] });
      queryClient.invalidateQueries({ queryKey: ["cisc-dashboard-stats"] });
      toast({ title: "Contato excluido", description: "O registro de contato foi removido com sucesso." });
    },
    onError: () => {
      toast({ title: "Erro ao excluir", description: "Nao foi possivel excluir o contato.", variant: "destructive" });
    }
  });

  const bulkDeleteMutation = useMutation({
    mutationFn: async (ids: string[]) => {
      const { error } = await supabase.from("cs_contact_logs").delete().in("id", ids);
      if (error) throw error;
    },
    onSuccess: (_, ids) => {
      queryClient.invalidateQueries({ queryKey: ["contact-logs"] });
      queryClient.invalidateQueries({ queryKey: ["cisc-dashboard-stats"] });
      setSelectedIds(new Set());
      toast({ title: "Contatos excluidos", description: `${ids.length} registro(s) removido(s).` });
    },
    onError: () => {
      toast({ title: "Erro ao excluir", description: "Nao foi possivel excluir os contatos.", variant: "destructive" });
    }
  });

  const responsibleOptions = useMemo(() => {
    const names = Array.from(new Set((contacts || []).map((c) => c.cs_user_name).filter(Boolean) as string[]));
    return names.sort((a, b) => a.localeCompare(b));
  }, [contacts]);

  const filteredContacts = useMemo(() => {
    const base = contacts || [];
    if (responsibleFilter === "all") return base;
    return base.filter((c) => (c.cs_user_name || "") === responsibleFilter);
  }, [contacts, responsibleFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredContacts.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const pageStart = (safePage - 1) * PAGE_SIZE;
  const currentRows = filteredContacts.slice(pageStart, pageStart + PAGE_SIZE);

  const allVisibleSelected = currentRows.length > 0 && currentRows.every((row) => selectedIds.has(row.id));
  const hasSelected = selectedIds.size > 0;

  const toggleSelectAllVisible = (checked: boolean) => {
    const next = new Set(selectedIds);
    if (checked) {
      currentRows.forEach((row) => next.add(row.id));
    } else {
      currentRows.forEach((row) => next.delete(row.id));
    }
    setSelectedIds(next);
  };

  const toggleSelectOne = (id: string, checked: boolean) => {
    const next = new Set(selectedIds);
    if (checked) next.add(id);
    else next.delete(id);
    setSelectedIds(next);
  };

  if (isLoading) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <p className="text-sm text-slate-500">Carregando historico...</p>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
      <div className="flex items-center justify-between border-b border-slate-200 p-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Historico de Contatos</h2>
          <p className="text-xs text-slate-500">Todos os contatos registrados com empresas</p>
        </div>

        <div className="flex items-center gap-2">
          <Select
            value={responsibleFilter}
            onValueChange={(value) => {
              setResponsibleFilter(value);
              setCurrentPage(1);
            }}
          >
            <SelectTrigger className="h-9 w-[190px] text-xs">
              <SelectValue placeholder="Todos Responsaveis" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos Responsaveis</SelectItem>
              {responsibleOptions.map((name) => (
                <SelectItem key={name} value={name}>
                  {name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Button variant="outline" size="icon" className="h-9 w-9">
            <Filter className="h-4 w-4" />
          </Button>

          {hasSelected && (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="destructive" size="sm" className="gap-2">
                  <Trash2 className="h-4 w-4" />
                  Excluir {selectedIds.size}
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Excluir contatos</AlertDialogTitle>
                  <AlertDialogDescription>
                    Tem certeza que deseja excluir <span className="font-medium">{selectedIds.size} registro(s)</span>?
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancelar</AlertDialogCancel>
                  <AlertDialogAction onClick={() => bulkDeleteMutation.mutate(Array.from(selectedIds))}>Excluir</AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
        </div>
      </div>

      {currentRows.length > 0 ? (
        <>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[980px] border-collapse text-left">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50">
                  <th className="w-10 px-4 py-3 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                    <Checkbox checked={allVisibleSelected} onCheckedChange={toggleSelectAllVisible} aria-label="Selecionar todos" />
                  </th>
                  <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wide text-slate-500">Data</th>
                  <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wide text-slate-500">Empresa</th>
                  <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wide text-slate-500">Tipo</th>
                  <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wide text-slate-500">Sentimento</th>
                  <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wide text-slate-500">CS</th>
                  <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wide text-slate-500">Observacoes</th>
                  <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wide text-slate-500 text-right">Acoes</th>
                </tr>
              </thead>

              <tbody>
                {currentRows.map((contact, index) => {
                  const rowAlt = index % 2 === 1 ? "bg-slate-50/40" : "bg-white";
                  const Icon = contact.contact_type ? contactTypeIcons[contact.contact_type as keyof typeof contactTypeIcons] : MessageCircle;
                  const typeLabel = contact.contact_type
                    ? contactTypeLabels[contact.contact_type as keyof typeof contactTypeLabels] || contact.contact_type
                    : "-";
                  const sentiment = contact.contact_sentiment
                    ? sentimentConfig[contact.contact_sentiment as keyof typeof sentimentConfig]
                    : null;
                  const csName = contact.cs_user_name || "Sem nome";
                  const avatarClass = avatarClassFor(csName);

                  return (
                    <tr key={contact.id} className={`${rowAlt} border-b border-slate-100 hover:bg-slate-50 group`}>
                      <td className="px-4 py-2.5">
                        <Checkbox
                          checked={selectedIds.has(contact.id)}
                          onCheckedChange={(checked) => toggleSelectOne(contact.id, !!checked)}
                          aria-label={`Selecionar contato ${contact.id}`}
                        />
                      </td>

                      <td className="px-4 py-2.5 text-xs text-slate-600 whitespace-nowrap">
                        {format(new Date(contact.happened_at), "dd/MM/yyyy HH:mm", { locale: ptBR })}
                      </td>

                      <td className="px-4 py-2.5 text-xs font-semibold text-slate-900 whitespace-nowrap">{contact.company_name}</td>

                      <td className="px-4 py-2.5 text-xs text-slate-600">
                        <div className="flex items-center gap-1.5">
                          <Icon className="h-3.5 w-3.5 text-slate-400" />
                          {typeLabel}
                        </div>
                      </td>

                      <td className="px-4 py-2.5">
                        {sentiment ? (
                          <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-medium ${sentiment.className}`}>
                            <span className="mr-1">{sentiment.emoji}</span>
                            {sentiment.label}
                          </span>
                        ) : (
                          <span className="text-xs text-slate-400">-</span>
                        )}
                      </td>

                      <td className="px-4 py-2.5">
                        <div className="flex items-center gap-2">
                          <div className={`flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-semibold text-slate-700 ${avatarClass}`}>
                            {toInitials(csName)}
                          </div>
                          <span className="text-xs text-slate-700">{csName}</span>
                        </div>
                      </td>

                      <td className="max-w-xs px-4 py-2.5 text-xs text-slate-500 truncate">{contact.feedback_notes || "-"}</td>

                      <td className="px-4 py-2.5 text-right">
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-400 hover:text-rose-600 opacity-0 group-hover:opacity-100 transition-opacity">
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Excluir contato</AlertDialogTitle>
                              <AlertDialogDescription>
                                Tem certeza que deseja excluir este registro com <span className="font-medium">{contact.company_name}</span>?
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancelar</AlertDialogCancel>
                              <AlertDialogAction onClick={() => deleteContactMutation.mutate(contact.id)}>Excluir</AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between border-t border-slate-200 p-4">
            <span className="text-xs text-slate-500">
              Exibindo {currentRows.length} de {filteredContacts.length.toLocaleString("pt-BR")} resultados
            </span>

            <div className="flex items-center gap-1">
              <Button
                variant="outline"
                size="icon"
                className="h-7 w-7"
                disabled={safePage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>

              {Array.from({ length: Math.min(3, totalPages) }).map((_, idx) => {
                const page = idx + 1;
                return (
                  <Button
                    key={page}
                    variant={safePage === page ? "default" : "ghost"}
                    className={`h-7 min-w-7 px-2 text-xs ${safePage === page ? "bg-emerald-600 hover:bg-emerald-700" : ""}`}
                    onClick={() => setCurrentPage(page)}
                  >
                    {page}
                  </Button>
                );
              })}

              {totalPages > 3 && <span className="px-1 text-xs text-slate-400">...</span>}

              {totalPages > 3 && (
                <Button variant="ghost" className="h-7 min-w-7 px-2 text-xs" onClick={() => setCurrentPage(totalPages)}>
                  {totalPages}
                </Button>
              )}

              <Button
                variant="outline"
                size="icon"
                className="h-7 w-7"
                disabled={safePage >= totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </>
      ) : (
        <div className="p-12 text-center text-sm text-slate-500">Nenhum contato registrado ainda</div>
      )}
    </div>
  );
}
