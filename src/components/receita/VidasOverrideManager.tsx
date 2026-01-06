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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Users, Save, Trash2, Plus, ChevronDown, ChevronRight, Package } from "lucide-react";
import { toast } from "sonner";
import type { Json } from "@/integrations/supabase/types";

interface VidasOverride {
  id: string;
  cliente_nome: string;
  vidas_ativas: number;
  notes: string | null;
  servicos: Json;
}

interface Supplier {
  id: string;
  supplier_name: string;
  service_key: string | null;
  is_active: boolean;
}

export function VidasOverrideManager({ onUpdate }: { onUpdate?: () => void }) {
  const [open, setOpen] = useState(false);
  const [overrides, setOverrides] = useState<VidasOverride[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [loading, setLoading] = useState(false);
  const [editedValues, setEditedValues] = useState<Record<string, number>>({});
  const [editedServicos, setEditedServicos] = useState<Record<string, Record<string, number>>>({});
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());
  const [newClientName, setNewClientName] = useState("");
  const [newClientVidas, setNewClientVidas] = useState(0);

  const loadData = async () => {
    setLoading(true);
    const [overridesRes, suppliersRes] = await Promise.all([
      supabase
        .from("margin_vidas_overrides")
        .select("*")
        .order("cliente_nome"),
      supabase
        .from("margin_supplier_costs")
        .select("id, supplier_name, service_key, is_active")
        .eq("is_active", true)
        .order("supplier_name"),
    ]);

    if (overridesRes.data) {
      setOverrides(overridesRes.data);
      const values: Record<string, number> = {};
      const servicos: Record<string, Record<string, number>> = {};
      overridesRes.data.forEach((o) => {
        values[o.id] = o.vidas_ativas;
        servicos[o.id] = (o.servicos as Record<string, number>) || {};
      });
      setEditedValues(values);
      setEditedServicos(servicos);
    }
    if (suppliersRes.data) {
      setSuppliers(suppliersRes.data);
    }
    if (overridesRes.error) {
      toast.error("Erro ao carregar dados");
    }
    setLoading(false);
  };

  useEffect(() => {
    if (open) {
      loadData();
    }
  }, [open]);

  const toggleRow = (id: string) => {
    setExpandedRows((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const updateServico = (overrideId: string, serviceKey: string, value: number) => {
    setEditedServicos((prev) => ({
      ...prev,
      [overrideId]: {
        ...prev[overrideId],
        [serviceKey]: value,
      },
    }));
  };

  const handleSave = async (id: string) => {
    const newVidas = editedValues[id];
    const newServicos = editedServicos[id] || {};
    
    // Keep all services that were explicitly set (including zeros)
    // This allows users to specify that a company doesn't have certain services
    const cleanServicos: Record<string, number> = {};
    Object.entries(newServicos).forEach(([key, val]) => {
      // Save any value that was explicitly set (including 0)
      if (val !== undefined && val !== null) {
        cleanServicos[key] = val;
      }
    });

    const { error } = await supabase
      .from("margin_vidas_overrides")
      .update({ 
        vidas_ativas: newVidas, 
        servicos: cleanServicos,
        updated_at: new Date().toISOString() 
      })
      .eq("id", id);

    if (error) {
      toast.error("Erro ao salvar");
    } else {
      toast.success("Dados atualizados!");
      onUpdate?.();
    }
  };

  const handleDelete = async (id: string) => {
    const { error } = await supabase
      .from("margin_vidas_overrides")
      .delete()
      .eq("id", id);

    if (error) {
      toast.error("Erro ao remover");
    } else {
      toast.success("Cliente removido");
      loadData();
      onUpdate?.();
    }
  };

  const handleAddNew = async () => {
    if (!newClientName.trim()) {
      toast.error("Nome do cliente é obrigatório");
      return;
    }

    const { error } = await supabase.from("margin_vidas_overrides").insert({
      cliente_nome: newClientName.trim(),
      vidas_ativas: newClientVidas,
      servicos: {},
      notes: "Adicionado manualmente",
    });

    if (error) {
      if (error.code === "23505") {
        toast.error("Cliente já existe");
      } else {
        toast.error("Erro ao adicionar");
      }
    } else {
      toast.success("Cliente adicionado!");
      setNewClientName("");
      setNewClientVidas(0);
      loadData();
      onUpdate?.();
    }
  };

  // Get unique service keys from suppliers
  const serviceKeys = suppliers
    .filter((s) => s.service_key)
    .map((s) => ({ key: s.service_key!, name: s.supplier_name }));

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2">
          <Users className="h-4 w-4" />
          <span className="hidden sm:inline">Vidas Manuais</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-3xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Vidas Ativas Manuais</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Configure manualmente as vidas ativas para clientes. Expanda para definir vidas por serviço.
          </p>

          {/* Add New Client */}
          <div className="flex gap-2 p-3 bg-muted/50 rounded-lg">
            <div className="flex-1">
              <Label className="text-xs">Nome do Cliente (exatamente como aparece na fatura)</Label>
              <Input
                placeholder="Ex: Empresa XYZ"
                value={newClientName}
                onChange={(e) => setNewClientName(e.target.value)}
                className="mt-1"
              />
            </div>
            <div className="w-24">
              <Label className="text-xs">Vidas Total</Label>
              <Input
                type="number"
                min={0}
                value={newClientVidas === 0 ? "" : newClientVidas}
                onChange={(e) => setNewClientVidas(e.target.value === "" ? 0 : parseInt(e.target.value))}
                className="mt-1"
              />
            </div>
            <div className="flex items-end">
              <Button size="sm" onClick={handleAddNew} className="gap-1">
                <Plus className="h-4 w-4" />
                Adicionar
              </Button>
            </div>
          </div>

          {/* Existing Overrides Table */}
          <div className="border rounded-lg">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-8"></TableHead>
                  <TableHead>Cliente</TableHead>
                  <TableHead className="w-24 text-center">Vidas Total</TableHead>
                  <TableHead className="w-24 text-center">Serviços</TableHead>
                  <TableHead className="w-24 text-center">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center text-muted-foreground">
                      Carregando...
                    </TableCell>
                  </TableRow>
                ) : overrides.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center text-muted-foreground">
                      Nenhum cliente configurado
                    </TableCell>
                  </TableRow>
                ) : (
                  overrides.map((override) => {
                    const isExpanded = expandedRows.has(override.id);
                    const currentServicos = editedServicos[override.id] || {};
                    const servicosConfigured = Object.keys(currentServicos).length;
                    
                    // Build summary of services with lives
                    const servicosSummary = serviceKeys
                      .filter(({ key }) => currentServicos[key] > 0)
                      .map(({ key, name }) => `${name.split(' ')[0]}: ${currentServicos[key]}`)
                      .join(', ');
                    
                    return (
                      <Collapsible key={override.id} asChild open={isExpanded}>
                        <>
                          <TableRow className="border-b-0">
                            <TableCell className="p-2">
                              <CollapsibleTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-6 w-6"
                                  onClick={() => toggleRow(override.id)}
                                >
                                  {isExpanded ? (
                                    <ChevronDown className="h-4 w-4" />
                                  ) : (
                                    <ChevronRight className="h-4 w-4" />
                                  )}
                                </Button>
                              </CollapsibleTrigger>
                            </TableCell>
                            <TableCell className="text-sm font-medium">
                              {override.cliente_nome}
                            </TableCell>
                            <TableCell>
                              <Input
                                type="number"
                                min={0}
                                value={editedValues[override.id] === 0 ? "" : (editedValues[override.id] ?? "")}
                                onChange={(e) =>
                                  setEditedValues({
                                    ...editedValues,
                                    [override.id]: e.target.value === "" ? 0 : parseInt(e.target.value),
                                  })
                                }
                                className="w-20 text-center"
                              />
                            </TableCell>
                            <TableCell>
                              {servicosConfigured > 0 ? (
                                <span className="text-xs text-muted-foreground" title={servicosSummary || 'Nenhum serviço com vidas'}>
                                  {servicosSummary || <span className="italic">Zerado</span>}
                                </span>
                              ) : (
                                <span className="text-xs text-yellow-600 dark:text-yellow-400">
                                  Usa total ({editedValues[override.id] ?? 0})
                                </span>
                              )}
                            </TableCell>
                            <TableCell>
                              <div className="flex gap-1 justify-center">
                                <Button
                                  size="icon"
                                  variant="ghost"
                                  className="h-8 w-8"
                                  onClick={() => handleSave(override.id)}
                                >
                                  <Save className="h-4 w-4 text-green-600" />
                                </Button>
                                <Button
                                  size="icon"
                                  variant="ghost"
                                  className="h-8 w-8"
                                  onClick={() => handleDelete(override.id)}
                                >
                                  <Trash2 className="h-4 w-4 text-destructive" />
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                          <CollapsibleContent asChild>
                            <TableRow className="bg-muted/30 hover:bg-muted/30">
                              <TableCell colSpan={5} className="p-3">
                                <div className="space-y-2">
                                  <p className="text-xs text-muted-foreground mb-2">
                                    Defina a quantidade de vidas por serviço. Serviços com 0 usarão o total de vidas.
                                  </p>
                                  <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                                    {serviceKeys.map(({ key, name }) => (
                                      <div key={key} className="flex items-center gap-2">
                                        <Label className="text-xs flex-1 truncate" title={name}>
                                          {name}
                                        </Label>
                                        <Input
                                          type="number"
                                          min={0}
                                          value={(editedServicos[override.id]?.[key] ?? 0) === 0 ? "" : (editedServicos[override.id]?.[key] ?? "")}
                                          onChange={(e) =>
                                            updateServico(
                                              override.id,
                                              key,
                                              e.target.value === "" ? 0 : parseInt(e.target.value)
                                            )
                                          }
                                          className="w-20 h-8 text-center text-sm"
                                          placeholder="0"
                                        />
                                      </div>
                                    ))}
                                  </div>
                                  {serviceKeys.length === 0 && (
                                    <p className="text-xs text-muted-foreground italic">
                                      Configure os fornecedores com service_key para definir serviços específicos.
                                    </p>
                                  )}
                                </div>
                              </TableCell>
                            </TableRow>
                          </CollapsibleContent>
                        </>
                      </Collapsible>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
