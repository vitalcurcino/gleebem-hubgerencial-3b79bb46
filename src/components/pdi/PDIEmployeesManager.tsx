import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Loader2, Plus, Trash2, Edit, UserPlus } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

interface Employee {
  id: string;
  user_id: string;
  email: string;
  name: string | null;
  role: string | null;
  department: string | null;
  is_active: boolean;
  created_at: string;
}

interface Profile {
  id: string;
  email: string | null;
  name: string | null;
}

export function PDIEmployeesManager() {
  const { toast } = useToast();
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  
  const [form, setForm] = useState({
    user_id: "",
    role: "",
    department: "",
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      // Load employees
      const { data: empData, error: empError } = await supabase
        .from("pdi_employees")
        .select("*")
        .order("name");

      if (empError) throw empError;
      setEmployees(empData || []);

      // Load all profiles (users) - need to use admin function or RPC
      const { data: profileData, error: profileError } = await supabase
        .from("profiles")
        .select("id, email, name")
        .order("name");

      if (profileError) throw profileError;
      setProfiles(profileData || []);
    } catch (error) {
      console.error("Error loading data:", error);
      toast({
        title: "Erro",
        description: "Erro ao carregar dados",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleOpenDialog = (employee?: Employee) => {
    if (employee) {
      setEditingEmployee(employee);
      setForm({
        user_id: employee.user_id,
        role: employee.role || "",
        department: employee.department || "",
      });
    } else {
      setEditingEmployee(null);
      setForm({
        user_id: "",
        role: "",
        department: "",
      });
    }
    setDialogOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!form.user_id) {
      toast({
        title: "Erro",
        description: "Selecione um usuário",
        variant: "destructive",
      });
      return;
    }

    const selectedProfile = profiles.find(p => p.id === form.user_id);
    if (!selectedProfile) return;

    setSaving(true);
    try {
      if (editingEmployee) {
        // Update
        const { error } = await supabase
          .from("pdi_employees")
          .update({
            role: form.role || null,
            department: form.department || null,
          })
          .eq("id", editingEmployee.id);

        if (error) throw error;

        toast({
          title: "Sucesso",
          description: "Colaborador atualizado",
        });
      } else {
        // Insert
        const { error } = await supabase
          .from("pdi_employees")
          .insert({
            user_id: form.user_id,
            email: selectedProfile.email || "",
            name: selectedProfile.name,
            role: form.role || null,
            department: form.department || null,
          });

        if (error) {
          if (error.code === "23505") {
            toast({
              title: "Erro",
              description: "Este usuário já está cadastrado como colaborador",
              variant: "destructive",
            });
            return;
          }
          throw error;
        }

        toast({
          title: "Sucesso",
          description: "Colaborador adicionado",
        });
      }

      setDialogOpen(false);
      loadData();
    } catch (error) {
      console.error("Error saving employee:", error);
      toast({
        title: "Erro",
        description: "Erro ao salvar colaborador",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    setDeletingId(id);
    try {
      const { error } = await supabase
        .from("pdi_employees")
        .delete()
        .eq("id", id);

      if (error) throw error;

      toast({
        title: "Sucesso",
        description: "Colaborador removido",
      });

      loadData();
    } catch (error) {
      console.error("Error deleting employee:", error);
      toast({
        title: "Erro",
        description: "Erro ao remover colaborador",
        variant: "destructive",
      });
    } finally {
      setDeletingId(null);
    }
  };

  // Filter profiles that are not already employees
  const availableProfiles = profiles.filter(
    p => !employees.some(e => e.user_id === p.id) || editingEmployee?.user_id === p.id
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Colaboradores do PDI</CardTitle>
          <Button onClick={() => handleOpenDialog()}>
            <UserPlus className="h-4 w-4 mr-2" />
            Adicionar
          </Button>
        </CardHeader>
        <CardContent>
          {employees.length === 0 ? (
            <div className="py-8 text-center text-muted-foreground">
              Nenhum colaborador cadastrado. Adicione colaboradores para criar metas.
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nome</TableHead>
                  <TableHead>E-mail</TableHead>
                  <TableHead>Cargo</TableHead>
                  <TableHead>Departamento</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="w-24"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {employees.map((employee) => (
                  <TableRow key={employee.id}>
                    <TableCell className="font-medium">{employee.name || "-"}</TableCell>
                    <TableCell>{employee.email}</TableCell>
                    <TableCell>{employee.role || "-"}</TableCell>
                    <TableCell>{employee.department || "-"}</TableCell>
                    <TableCell>
                      {employee.is_active ? (
                        <Badge className="bg-green-500/10 text-green-600 border-green-500/20">Ativo</Badge>
                      ) : (
                        <Badge variant="secondary">Inativo</Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => handleOpenDialog(employee)}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-destructive hover:text-destructive"
                          onClick={() => handleDelete(employee.id)}
                          disabled={deletingId === employee.id}
                        >
                          {deletingId === employee.id ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Trash2 className="h-4 w-4" />
                          )}
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingEmployee ? "Editar Colaborador" : "Adicionar Colaborador"}
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label htmlFor="user_id">Usuário *</Label>
              <Select 
                value={form.user_id} 
                onValueChange={(v) => setForm({ ...form, user_id: v })}
                disabled={!!editingEmployee}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Selecione um usuário" />
                </SelectTrigger>
                <SelectContent>
                  {availableProfiles.map((profile) => (
                    <SelectItem key={profile.id} value={profile.id}>
                      {profile.name || profile.email} {profile.name && `(${profile.email})`}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="role">Cargo/Função</Label>
              <Input
                id="role"
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
                placeholder="Ex: Analista de CS"
              />
            </div>

            <div>
              <Label htmlFor="department">Departamento</Label>
              <Input
                id="department"
                value={form.department}
                onChange={(e) => setForm({ ...form, department: e.target.value })}
                placeholder="Ex: Customer Success"
              />
            </div>

            <div className="flex justify-end gap-2 pt-4">
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={saving}>
                {saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                {editingEmployee ? "Salvar" : "Adicionar"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
