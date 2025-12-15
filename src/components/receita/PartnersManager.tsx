import { useState, useEffect } from "react";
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
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Handshake, Save, Trash2, Plus, Building2, Check, ChevronsUpDown } from "lucide-react";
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

export function PartnersManager({ onUpdate }: { onUpdate?: () => void }) {
  const [open, setOpen] = useState(false);
  const [partners, setPartners] = useState<Partner[]>([]);
  const [commissions, setCommissions] = useState<Commission[]>([]);
  const [clients, setClients] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  
  // New partner form
  const [newPartnerName, setNewPartnerName] = useState("");
  
  // New commission form (per partner)
  const [newCommission, setNewCommission] = useState<Record<string, { cliente: string; percentage: number }>>({});
  
  // Popover open state per partner
  const [popoverOpen, setPopoverOpen] = useState<Record<string, boolean>>({});
  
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
      // Get unique client names
      const uniqueClients = [...new Set(clientsRes.data.map(c => c.cliente_nome))].filter(Boolean);
      setClients(uniqueClients);
    }
    setLoading(false);
  };

  useEffect(() => {
    if (open) loadData();
  }, [open]);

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

  const handleAddCommission = async (partnerId: string) => {
    const data = newCommission[partnerId];
    if (!data?.cliente?.trim()) {
      toast.error("Nome do cliente é obrigatório");
      return;
    }
    if (data.percentage <= 0 || data.percentage > 100) {
      toast.error("Percentual deve ser entre 0.01 e 100");
      return;
    }

    const { error } = await supabase.from("margin_partner_commissions").insert({
      partner_id: partnerId,
      cliente_nome: data.cliente.trim(),
      commission_percentage: data.percentage,
    });

    if (error) {
      if (error.code === "23505") {
        toast.error("Este cliente já está vinculado a este parceiro");
      } else {
        toast.error("Erro ao adicionar comissão");
      }
    } else {
      toast.success("Comissão adicionada!");
      setNewCommission({ ...newCommission, [partnerId]: { cliente: "", percentage: 0 } });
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
                const commissionData = newCommission[partner.id] || { cliente: "", percentage: 0 };
                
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
                            onOpenChange={(open) => setPopoverOpen({ ...popoverOpen, [partner.id]: open })}
                          >
                            <PopoverTrigger asChild>
                              <Button
                                variant="outline"
                                role="combobox"
                                className="h-8 w-full justify-between text-sm font-normal"
                              >
                                {commissionData.cliente || "Selecione o cliente"}
                                <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                              </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-[300px] p-0" align="start">
                              <Command>
                                <CommandInput placeholder="Buscar cliente..." />
                                <CommandList>
                                  <CommandEmpty>Nenhum cliente encontrado.</CommandEmpty>
                                  <CommandGroup>
                                    {clients.map((client) => (
                                      <CommandItem
                                        key={client}
                                        value={client}
                                        onSelect={() => {
                                          setNewCommission({
                                            ...newCommission,
                                            [partner.id]: { ...commissionData, cliente: client },
                                          });
                                          setPopoverOpen({ ...popoverOpen, [partner.id]: false });
                                        }}
                                      >
                                        <Check
                                          className={cn(
                                            "mr-2 h-4 w-4",
                                            commissionData.cliente === client ? "opacity-100" : "opacity-0"
                                          )}
                                        />
                                        {client}
                                      </CommandItem>
                                    ))}
                                  </CommandGroup>
                                </CommandList>
                              </Command>
                            </PopoverContent>
                          </Popover>
                        </div>
                        <div className="w-24">
                          <Input
                            type="number"
                            min={0}
                            max={100}
                            step={0.1}
                            placeholder="%"
                            value={commissionData.percentage || ""}
                            onChange={(e) =>
                              setNewCommission({
                                ...newCommission,
                                [partner.id]: {
                                  ...commissionData,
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
                          onClick={() => handleAddCommission(partner.id)}
                        >
                          <Plus className="h-4 w-4" />
                        </Button>
                      </div>

                      {/* Commissions Table */}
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
