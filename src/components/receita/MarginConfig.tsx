import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { Settings, Plus, Trash2, Save, Percent, Users } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

interface SupplierCost {
  id: string;
  supplier_name: string;
  cost_per_life: number;
  is_active: boolean;
}

interface AuthorizedUser {
  id: string;
  email: string;
}

export function MarginConfig({ onUpdate }: { onUpdate?: () => void }) {
  const [suppliers, setSuppliers] = useState<SupplierCost[]>([]);
  const [taxPercentage, setTaxPercentage] = useState<number>(0);
  const [taxInput, setTaxInput] = useState<string>("0");
  const [supplierInputs, setSupplierInputs] = useState<Record<string, string>>({});
  const [authorizedUsers, setAuthorizedUsers] = useState<AuthorizedUser[]>([]);
  const [newSupplier, setNewSupplier] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [suppliersRes, taxRes, usersRes] = await Promise.all([
        supabase.from("margin_supplier_costs").select("*").order("supplier_name"),
        supabase.from("margin_tax_config").select("*").single(),
        supabase.from("margin_authorized_users").select("*").order("email"),
      ]);

      if (suppliersRes.data) {
        setSuppliers(suppliersRes.data);
        // Initialize supplier inputs with string values
        const inputs: Record<string, string> = {};
        suppliersRes.data.forEach((s) => {
          inputs[s.id] = s.cost_per_life.toString().replace('.', ',');
        });
        setSupplierInputs(inputs);
      }
      if (taxRes.data) {
        setTaxPercentage(taxRes.data.tax_percentage);
        setTaxInput(taxRes.data.tax_percentage.toString().replace('.', ','));
      }
      if (usersRes.data) setAuthorizedUsers(usersRes.data);
    } catch (error) {
      console.error("Error loading margin config:", error);
      toast.error("Erro ao carregar configurações");
    }
    setLoading(false);
  };

  const updateSupplierInput = (id: string, value: string) => {
    // Allow empty string, numbers, comma and dot for decimal
    const sanitized = value.replace(/[^0-9,.\-]/g, '');
    setSupplierInputs((prev) => ({ ...prev, [id]: sanitized }));
  };

  const parseInputToNumber = (input: string): number => {
    if (!input || input.trim() === '') return 0;
    // Replace comma with dot for parsing
    const normalized = input.replace(',', '.');
    const parsed = parseFloat(normalized);
    return isNaN(parsed) ? 0 : parsed;
  };

  const updateSupplierCost = (id: string, cost: number) => {
    setSuppliers((prev) =>
      prev.map((s) => (s.id === id ? { ...s, cost_per_life: cost } : s))
    );
  };

  const toggleSupplierActive = (id: string, active: boolean) => {
    setSuppliers((prev) =>
      prev.map((s) => (s.id === id ? { ...s, is_active: active } : s))
    );
  };

  const saveSuppliers = async () => {
    setSaving(true);
    try {
      // Convert all inputs to numbers before saving
      for (const supplier of suppliers) {
        const inputValue = supplierInputs[supplier.id] || '0';
        const cost = parseInputToNumber(inputValue);
        await supabase
          .from("margin_supplier_costs")
          .update({
            cost_per_life: cost,
            is_active: supplier.is_active,
          })
          .eq("id", supplier.id);
      }
      toast.success("Custos atualizados com sucesso!");
      onUpdate?.();
    } catch (error) {
      console.error("Error saving suppliers:", error);
      toast.error("Erro ao salvar custos");
    }
    setSaving(false);
  };

  const saveTax = async () => {
    setSaving(true);
    try {
      const taxValue = parseInputToNumber(taxInput);
      await supabase
        .from("margin_tax_config")
        .update({ tax_percentage: taxValue })
        .neq("id", "00000000-0000-0000-0000-000000000000");
      setTaxPercentage(taxValue);
      toast.success("Imposto atualizado com sucesso!");
      onUpdate?.();
    } catch (error) {
      console.error("Error saving tax:", error);
      toast.error("Erro ao salvar imposto");
    }
    setSaving(false);
  };

  const addSupplier = async () => {
    if (!newSupplier.trim()) return;
    try {
      const { data, error } = await supabase
        .from("margin_supplier_costs")
        .insert({ supplier_name: newSupplier.trim(), cost_per_life: 0 })
        .select()
        .single();

      if (error) throw error;
      if (data) {
        setSuppliers((prev) => [...prev, data]);
        setSupplierInputs((prev) => ({ ...prev, [data.id]: '0' }));
        setNewSupplier("");
        toast.success("Fornecedor adicionado!");
      }
    } catch (error: any) {
      console.error("Error adding supplier:", error);
      if (error.code === "23505") {
        toast.error("Fornecedor já existe");
      } else {
        toast.error("Erro ao adicionar fornecedor");
      }
    }
  };

  const removeSupplier = async (id: string) => {
    try {
      await supabase.from("margin_supplier_costs").delete().eq("id", id);
      setSuppliers((prev) => prev.filter((s) => s.id !== id));
      setSupplierInputs((prev) => {
        const { [id]: removed, ...rest } = prev;
        return rest;
      });
      toast.success("Fornecedor removido!");
    } catch (error) {
      console.error("Error removing supplier:", error);
      toast.error("Erro ao remover fornecedor");
    }
  };

  const addAuthorizedUser = async () => {
    if (!newEmail.trim()) return;
    try {
      const { data, error } = await supabase
        .from("margin_authorized_users")
        .insert({ email: newEmail.trim().toLowerCase() })
        .select()
        .single();

      if (error) throw error;
      if (data) {
        setAuthorizedUsers((prev) => [...prev, data]);
        setNewEmail("");
        toast.success("Usuário autorizado adicionado!");
      }
    } catch (error: any) {
      console.error("Error adding user:", error);
      if (error.code === "23505") {
        toast.error("Email já autorizado");
      } else {
        toast.error("Erro ao adicionar usuário");
      }
    }
  };

  const removeAuthorizedUser = async (id: string) => {
    try {
      await supabase.from("margin_authorized_users").delete().eq("id", id);
      setAuthorizedUsers((prev) => prev.filter((u) => u.id !== id));
      toast.success("Usuário removido!");
    } catch (error) {
      console.error("Error removing user:", error);
      toast.error("Erro ao remover usuário");
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2">
          <Settings className="h-4 w-4" />
          <span className="hidden sm:inline">Configurar</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Settings className="h-5 w-5" />
            Configurações de Margem
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Tax Configuration */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Percent className="h-4 w-4" />
                Imposto sobre Faturamento
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-3">
                <Input
                  type="text"
                  inputMode="decimal"
                  value={taxInput}
                  onChange={(e) => setTaxInput(e.target.value.replace(/[^0-9,.\-]/g, ''))}
                  placeholder="0"
                  className="w-24"
                />
                <span className="text-muted-foreground">%</span>
                <Button onClick={saveTax} disabled={saving} size="sm">
                  <Save className="h-4 w-4 mr-1" />
                  Salvar
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Supplier Costs */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Custo por Vida - Fornecedores</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {suppliers.map((supplier) => (
                <div
                  key={supplier.id}
                  className="flex items-center gap-3 p-2 rounded-lg bg-muted/50"
                >
                  <Switch
                    checked={supplier.is_active}
                    onCheckedChange={(checked) =>
                      toggleSupplierActive(supplier.id, checked)
                    }
                  />
                  <span className="flex-1 font-medium text-sm">
                    {supplier.supplier_name}
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="text-muted-foreground text-sm">R$</span>
                    <Input
                      type="text"
                      inputMode="decimal"
                      value={supplierInputs[supplier.id] || '0'}
                      onChange={(e) => updateSupplierInput(supplier.id, e.target.value)}
                      placeholder="0"
                      className="w-24 h-8"
                    />
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-destructive hover:text-destructive"
                    onClick={() => removeSupplier(supplier.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}

              <div className="flex gap-2 pt-2">
                <Input
                  placeholder="Novo fornecedor..."
                  value={newSupplier}
                  onChange={(e) => setNewSupplier(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && addSupplier()}
                />
                <Button onClick={addSupplier} size="sm">
                  <Plus className="h-4 w-4 mr-1" />
                  Adicionar
                </Button>
              </div>

              <Button onClick={saveSuppliers} disabled={saving} className="w-full mt-2">
                <Save className="h-4 w-4 mr-2" />
                Salvar Custos
              </Button>
            </CardContent>
          </Card>

          {/* Authorized Users */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Users className="h-4 w-4" />
                Usuários Autorizados
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {authorizedUsers.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Nenhum usuário autorizado ainda.
                </p>
              ) : (
                authorizedUsers.map((user) => (
                  <div
                    key={user.id}
                    className="flex items-center justify-between p-2 rounded-lg bg-muted/50"
                  >
                    <span className="text-sm">{user.email}</span>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-destructive hover:text-destructive"
                      onClick={() => removeAuthorizedUser(user.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ))
              )}

              <div className="flex gap-2 pt-2">
                <Input
                  type="email"
                  placeholder="email@exemplo.com"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && addAuthorizedUser()}
                />
                <Button onClick={addAuthorizedUser} size="sm">
                  <Plus className="h-4 w-4 mr-1" />
                  Adicionar
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </DialogContent>
    </Dialog>
  );
}
