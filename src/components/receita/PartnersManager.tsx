import { useState, useEffect, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Handshake, Save, Trash2, Plus, Building2, Check, ChevronsUpDown, X } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface Partner {
  id: string;
  name: string;
  notes: string | null;
  is_active: boolean;
}

interface Commission {
  id: string;
  partner_id: string;
  cliente_nome: string;
  commission_percentage: number;
  notes: string | null;
}

interface PendingCommission {
  cliente: string;
  percentage: number;
}

export function PartnersManager({ onUpdate }: { onUpdate?: () => void }) {
  const [open, setOpen] = useState(false);
  const [partners, setPartners] = useState<Partner[]>([]);
  const [commissions, setCommissions] = useState<Commission[]>([]);
  const [clients, setClients] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  
  // New partner form
  const [newPartnerName, setNewPartnerName] = useState("");
  
  // Pending commissions to add (batch mode)
  const [pendingCommissions, setPendingCommissions] = useState<Record<string, PendingCommission[]>>({});
  
  // Current selection per partner
  const [currentSelection, setCurrentSelection] = useState<Record<string, { cliente: string; percentage: number }>>({});
  
  // Popover and search state per partner
  const [popoverOpen, setPopoverOpen] = useState<Record<string, boolean>>({});
  const [searchQuery, setSearchQuery] = useState<Record<string, string>>({});
  
  // Edited commission values
  const [editedCommissions, setEditedCommissions] = useState<Record<string, number>>({});

  const loadData = async () => {
    setLoading(true);
    const [partnersRes, commissionsRes, clientsRes] = await Promise.all([
      supabase.from("margin_partners").select("*").eq("is_active", true).order("name"),
      supabase.from("margin_partner_commissions").select("*").order("cliente_nome"),
      supabase.from("revenue_by_client").select("cliente_nome").order("cliente_nome"),
    ]);

    if (partnersRes.data) setPartners(partnersRes.data);
    if (commissionsRes.data) {
      setCommissions(commissionsRes.data);
      const edited: Record<string, number> = {};
      commissionsRes.data.forEach((c) => {
        edited[c.id] = c.commission_percentage;
      });
      setEditedCommissions(edited);
    }
    if (clientsRes.data) {
      const uniqueClients = [...new Set(clientsRes.data.map(c => c.cliente_nome))].filter(Boolean) as string[];
      console.log("DEBUG: Loaded clients count=", uniqueClients.length, "sample=", uniqueClients.slice(0, 5));
      console.log("DEBUG: Has Supermoda?", uniqueClients.some(c => c.toLowerCase().includes("supermoda")));
      console.log("DEBUG: Has Vitoria?", uniqueClients.some(c => c.toLowerCase().includes("vitória") || c.toLowerCase().includes("vitoria")));
      setClients(uniqueClients);
    }
    setLoading(false);
  };

  useEffect(() => {
    if (open) loadData();
  }, [open]);

  // Normalize text by removing accents for better search matching
  const normalizeText = (text: string) => {
    return text
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
  };

  // Filter clients based on search query (word-based search with accent normalization)
  const getFilteredClients = (partnerId: string) => {
    const rawQuery = searchQuery[partnerId] || "";
    const query = normalizeText(rawQuery).trim();
    
    console.log("DEBUG: rawQuery=", rawQuery, "normalized=", query, "totalClients=", clients.length);
    
    if (!query) return clients;
    
    // Split query into words and check if ALL words are present in the client name
    const queryWords = query.split(/\s+/).filter(Boolean);
    console.log("DEBUG: queryWords=", queryWords);
    
    const filtered = clients.filter(client => {
      const clientNormalized = normalizeText(client);
      const match = queryWords.every(word => clientNormalized.includes(word));
      if (clientNormalized.includes("supermoda") || clientNormalized.includes("vitoria")) {
        console.log("DEBUG: checking", client, "normalized=", clientNormalized, "match=", match);
      }
      return match;
    });
    
    console.log("DEBUG: filtered count=", filtered.length);
    return filtered;
  };

  const handleAddPartner = async () => {
    if (!newPartnerName.trim()) {
      toast.error("Nome do parceiro é obrigatório");
      return;
    }

    const { error } = await supabase.from("margin_partners").insert({
      name: newPartnerName.trim(),
    });

    if (error) {
      if (error.code === "23505") {
        toast.error("Parceiro já existe");
      } else {
        toast.error("Erro ao adicionar parceiro");
      }
    } else {
      toast.success("Parceiro adicionado!");
      setNewPartnerName("");
      loadData();
      onUpdate?.();
    }
  };

  const handleDeletePartner = async (id: string) => {
    const { error } = await supabase.from("margin_partners").delete().eq("id", id);

    if (error) {
      toast.error("Erro ao remover parceiro");
    } else {
      toast.success("Parceiro removido");
      loadData();
      onUpdate?.();
    }
  };

  // Add to pending list
  const handleAddToPending = (partnerId: string) => {
    const data = currentSelection[partnerId];
    if (!data?.cliente?.trim()) {
      toast.error("Selecione um cliente");
      return;
    }
    if (!data.percentage || data.percentage <= 0 || data.percentage > 100) {
      toast.error("Percentual deve ser entre 0.01 e 100");
      return;
    }

    const existing = pendingCommissions[partnerId] || [];
    if (existing.some(p => p.cliente === data.cliente)) {
      toast.error("Cliente já está na lista");
      return;
    }

    setPendingCommissions({
      ...pendingCommissions,
      [partnerId]: [...existing, { cliente: data.cliente, percentage: data.percentage }],
    });
    setCurrentSelection({
      ...currentSelection,
      [partnerId]: { cliente: "", percentage: 0 },
    });
  };

  // Remove from pending list
  const handleRemoveFromPending = (partnerId: string, cliente: string) => {
    const existing = pendingCommissions[partnerId] || [];
    setPendingCommissions({
      ...pendingCommissions,
      [partnerId]: existing.filter(p => p.cliente !== cliente),
    });
  };

  // Save all pending commissions for a partner
  const handleSaveAllPending = async (partnerId: string) => {
    const pending = pendingCommissions[partnerId] || [];
    if (pending.length === 0) {
      toast.error("Nenhuma comissão para salvar");
      return;
    }

    const inserts = pending.map(p => ({
      partner_id: partnerId,
      cliente_nome: p.cliente,
      commission_percentage: p.percentage,
    }));

    const { error } = await supabase.from("margin_partner_commissions").insert(inserts);

    if (error) {
      if (error.code === "23505") {
        toast.error("Alguns clientes já estão vinculados a este parceiro");
      } else {
        toast.error("Erro ao salvar comissões");
      }
    } else {
      toast.success(`${pending.length} comissão(ões) salva(s)!`);
      setPendingCommissions({ ...pendingCommissions, [partnerId]: [] });
      loadData();
      onUpdate?.();
    }
  };

  const handleSaveCommission = async (id: string) => {
    const newValue = editedCommissions[id];
    if (newValue <= 0 || newValue > 100) {
      toast.error("Percentual deve ser entre 0.01 e 100");
      return;
    }

    const { error } = await supabase
      .from("margin_partner_commissions")
      .update({ commission_percentage: newValue, updated_at: new Date().toISOString() })
      .eq("id", id);

    if (error) {
      toast.error("Erro ao salvar");
    } else {
      toast.success("Comissão atualizada!");
      onUpdate?.();
    }
  };

  const handleDeleteCommission = async (id: string) => {
    const { error } = await supabase.from("margin_partner_commissions").delete().eq("id", id);

    if (error) {
      toast.error("Erro ao remover");
    } else {
      toast.success("Comissão removida");
      loadData();
      onUpdate?.();
    }
  };

  const getPartnerCommissions = (partnerId: string) => {
    return commissions.filter((c) => c.partner_id === partnerId);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2">
          <Handshake className="h-4 w-4" />
          <span className="hidden sm:inline">Parcerias</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-3xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Gerenciamento de Parcerias</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Configure os intermediadores e suas comissões sobre as vendas de cada cliente.
          </p>

          {/* Add New Partner */}
          <div className="flex gap-2 p-3 bg-muted/50 rounded-lg">
            <div className="flex-1">
              <Label className="text-xs">Nome do Parceiro/Intermediador</Label>
              <Input
                placeholder="Ex: João Silva"
                value={newPartnerName}
                onChange={(e) => setNewPartnerName(e.target.value)}
                className="mt-1"
              />
            </div>
            <div className="flex items-end">
              <Button size="sm" onClick={handleAddPartner} className="gap-1">
                <Plus className="h-4 w-4" />
                Adicionar Parceiro
              </Button>
            </div>
          </div>

          {/* Partners List */}
          {loading ? (
            <p className="text-center text-muted-foreground py-4">Carregando...</p>
          ) : partners.length === 0 ? (
            <p className="text-center text-muted-foreground py-4">Nenhum parceiro cadastrado</p>
          ) : (
            <Accordion type="multiple" className="space-y-2">
              {partners.map((partner) => {
                const partnerCommissions = getPartnerCommissions(partner.id);
                const selectionData = currentSelection[partner.id] || { cliente: "", percentage: 0 };
                const pending = pendingCommissions[partner.id] || [];
                const filteredClients = getFilteredClients(partner.id);
                
                return (
                  <AccordionItem
                    key={partner.id}
                    value={partner.id}
                    className="border rounded-lg px-4"
                  >
                    <AccordionTrigger className="hover:no-underline">
                      <div className="flex items-center gap-2">
                        <Handshake className="h-4 w-4 text-primary" />
                        <span className="font-medium">{partner.name}</span>
                        <span className="text-xs text-muted-foreground">
                          ({partnerCommissions.length} cliente{partnerCommissions.length !== 1 ? "s" : ""})
                        </span>
                      </div>
                    </AccordionTrigger>
                    <AccordionContent className="space-y-3 pt-2">
                      {/* Add Commission Form */}
                      <div className="flex gap-2 p-2 bg-background border rounded-md">
                        <div className="flex-1">
                          <Popover 
                            open={popoverOpen[partner.id] || false} 
                            onOpenChange={(open) => {
                              setPopoverOpen({ ...popoverOpen, [partner.id]: open });
                              if (!open) setSearchQuery({ ...searchQuery, [partner.id]: "" });
                            }}
                          >
                            <PopoverTrigger asChild>
                              <Button
                                variant="outline"
                                role="combobox"
                                className="h-8 w-full justify-between text-sm font-normal"
                              >
                                {selectionData.cliente || "Selecione o cliente"}
                                <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                              </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-[350px] p-0" align="start">
                              <div className="p-2 border-b">
                                <Input
                                  placeholder="Buscar cliente..."
                                  value={searchQuery[partner.id] || ""}
                                  onChange={(e) => setSearchQuery({ ...searchQuery, [partner.id]: e.target.value })}
                                  className="h-8"
                                />
                              </div>
                              <ScrollArea className="h-[200px]">
                                {filteredClients.length === 0 ? (
                                  <p className="text-sm text-muted-foreground text-center py-4">
                                    Nenhum cliente encontrado
                                  </p>
                                ) : (
                                  <div className="p-1">
                                    {filteredClients.map((client) => (
                                      <button
                                        key={client}
                                        className={cn(
                                          "w-full text-left px-2 py-1.5 text-sm rounded hover:bg-accent flex items-center gap-2",
                                          selectionData.cliente === client && "bg-accent"
                                        )}
                                        onClick={() => {
                                          setCurrentSelection({
                                            ...currentSelection,
                                            [partner.id]: { ...selectionData, cliente: client },
                                          });
                                          setPopoverOpen({ ...popoverOpen, [partner.id]: false });
                                          setSearchQuery({ ...searchQuery, [partner.id]: "" });
                                        }}
                                      >
                                        <Check
                                          className={cn(
                                            "h-4 w-4",
                                            selectionData.cliente === client ? "opacity-100" : "opacity-0"
                                          )}
                                        />
                                        {client}
                                      </button>
                                    ))}
                                  </div>
                                )}
                              </ScrollArea>
                            </PopoverContent>
                          </Popover>
                        </div>
                        <div className="w-20">
                          <Input
                            type="number"
                            min={0}
                            max={100}
                            step={0.1}
                            placeholder="%"
                            value={selectionData.percentage || ""}
                            onChange={(e) =>
                              setCurrentSelection({
                                ...currentSelection,
                                [partner.id]: {
                                  ...selectionData,
                                  percentage: parseFloat(e.target.value) || 0,
                                },
                              })
                            }
                            className="h-8 text-sm"
                          />
                        </div>
                        <Button
                          size="sm"
                          variant="secondary"
                          className="h-8"
                          onClick={() => handleAddToPending(partner.id)}
                        >
                          <Plus className="h-4 w-4" />
                        </Button>
                      </div>

                      {/* Pending Commissions (batch) */}
                      {pending.length > 0 && (
                        <div className="p-2 bg-primary/5 border border-primary/20 rounded-md space-y-2">
                          <div className="flex justify-between items-center">
                            <span className="text-xs font-medium text-primary">
                              {pending.length} comissão(ões) pendente(s)
                            </span>
                            <Button
                              size="sm"
                              onClick={() => handleSaveAllPending(partner.id)}
                              className="h-7 gap-1"
                            >
                              <Save className="h-3 w-3" />
                              Salvar Todas
                            </Button>
                          </div>
                          <div className="space-y-1">
                            {pending.map((p) => (
                              <div
                                key={p.cliente}
                                className="flex items-center justify-between bg-background rounded px-2 py-1 text-sm"
                              >
                                <span className="truncate flex-1">{p.cliente}</span>
                                <span className="text-muted-foreground mx-2">{p.percentage}%</span>
                                <Button
                                  size="icon"
                                  variant="ghost"
                                  className="h-6 w-6"
                                  onClick={() => handleRemoveFromPending(partner.id, p.cliente)}
                                >
                                  <X className="h-3 w-3" />
                                </Button>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Existing Commissions Table */}
                      {partnerCommissions.length > 0 ? (
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead className="text-xs">Cliente</TableHead>
                              <TableHead className="text-xs w-24 text-center">% Comissão</TableHead>
                              <TableHead className="text-xs w-20 text-center">Ações</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {partnerCommissions.map((comm) => (
                              <TableRow key={comm.id}>
                                <TableCell className="text-sm py-2">
                                  <div className="flex items-center gap-2">
                                    <Building2 className="h-3 w-3 text-muted-foreground" />
                                    {comm.cliente_nome}
                                  </div>
                                </TableCell>
                                <TableCell className="py-2">
                                  <Input
                                    type="number"
                                    min={0}
                                    max={100}
                                    step={0.1}
                                    value={editedCommissions[comm.id] ?? 0}
                                    onChange={(e) =>
                                      setEditedCommissions({
                                        ...editedCommissions,
                                        [comm.id]: parseFloat(e.target.value) || 0,
                                      })
                                    }
                                    className="h-7 w-20 text-center text-sm"
                                  />
                                </TableCell>
                                <TableCell className="py-2">
                                  <div className="flex gap-1 justify-center">
                                    <Button
                                      size="icon"
                                      variant="ghost"
                                      className="h-7 w-7"
                                      onClick={() => handleSaveCommission(comm.id)}
                                    >
                                      <Save className="h-3 w-3 text-green-600" />
                                    </Button>
                                    <Button
                                      size="icon"
                                      variant="ghost"
                                      className="h-7 w-7"
                                      onClick={() => handleDeleteCommission(comm.id)}
                                    >
                                      <Trash2 className="h-3 w-3 text-destructive" />
                                    </Button>
                                  </div>
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      ) : (
                        <p className="text-xs text-muted-foreground text-center py-2">
                          Nenhum cliente vinculado a este parceiro
                        </p>
                      )}

                      {/* Delete Partner Button */}
                      <div className="flex justify-end pt-2 border-t">
                        <Button
                          size="sm"
                          variant="ghost"
                          className="text-destructive hover:text-destructive"
                          onClick={() => handleDeletePartner(partner.id)}
                        >
                          <Trash2 className="h-4 w-4 mr-1" />
                          Remover Parceiro
                        </Button>
                      </div>
                    </AccordionContent>
                  </AccordionItem>
                );
              })}
            </Accordion>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
