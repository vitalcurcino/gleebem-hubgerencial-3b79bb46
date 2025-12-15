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
import { Users, Save, Trash2, Plus } from "lucide-react";
import { toast } from "sonner";

interface VidasOverride {
  id: string;
  cliente_nome: string;
  vidas_ativas: number;
  notes: string | null;
}

export function VidasOverrideManager({ onUpdate }: { onUpdate?: () => void }) {
  const [open, setOpen] = useState(false);
  const [overrides, setOverrides] = useState<VidasOverride[]>([]);
  const [loading, setLoading] = useState(false);
  const [editedValues, setEditedValues] = useState<Record<string, number>>({});
  const [newClientName, setNewClientName] = useState("");
  const [newClientVidas, setNewClientVidas] = useState(0);

  const loadOverrides = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("margin_vidas_overrides")
      .select("*")
      .order("cliente_nome");

    if (data) {
      setOverrides(data);
      const values: Record<string, number> = {};
      data.forEach((o) => {
        values[o.id] = o.vidas_ativas;
      });
      setEditedValues(values);
    }
    if (error) {
      toast.error("Erro ao carregar dados");
    }
    setLoading(false);
  };

  useEffect(() => {
    if (open) {
      loadOverrides();
    }
  }, [open]);

  const handleSave = async (id: string) => {
    const newValue = editedValues[id];
    const { error } = await supabase
      .from("margin_vidas_overrides")
      .update({ vidas_ativas: newValue, updated_at: new Date().toISOString() })
      .eq("id", id);

    if (error) {
      toast.error("Erro ao salvar");
    } else {
      toast.success("Vidas atualizadas!");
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
      loadOverrides();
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
      loadOverrides();
      onUpdate?.();
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2">
          <Users className="h-4 w-4" />
          <span className="hidden sm:inline">Vidas Manuais</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Vidas Ativas Manuais</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Configure manualmente as vidas ativas para clientes que não batem com os dados automáticos.
          </p>

          {/* Add New Client */}
          <div className="flex gap-2 p-3 bg-muted/50 rounded-lg">
            <div className="flex-1">
              <Label className="text-xs">Nome do Cliente</Label>
              <Input
                placeholder="Ex: Empresa XYZ"
                value={newClientName}
                onChange={(e) => setNewClientName(e.target.value)}
                className="mt-1"
              />
            </div>
            <div className="w-24">
              <Label className="text-xs">Vidas</Label>
              <Input
                type="number"
                min={0}
                value={newClientVidas}
                onChange={(e) => setNewClientVidas(parseInt(e.target.value) || 0)}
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
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Cliente</TableHead>
                <TableHead className="w-24 text-center">Vidas</TableHead>
                <TableHead className="w-24 text-center">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={3} className="text-center text-muted-foreground">
                    Carregando...
                  </TableCell>
                </TableRow>
              ) : overrides.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={3} className="text-center text-muted-foreground">
                    Nenhum cliente configurado
                  </TableCell>
                </TableRow>
              ) : (
                overrides.map((override) => (
                  <TableRow key={override.id}>
                    <TableCell className="text-sm font-medium">
                      {override.cliente_nome}
                    </TableCell>
                    <TableCell>
                      <Input
                        type="number"
                        min={0}
                        value={editedValues[override.id] ?? 0}
                        onChange={(e) =>
                          setEditedValues({
                            ...editedValues,
                            [override.id]: parseInt(e.target.value) || 0,
                          })
                        }
                        className="w-20 text-center"
                      />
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
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </DialogContent>
    </Dialog>
  );
}
