import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

interface Manager {
  id: string;
  email: string;
  created_at: string;
}

export function PDIManagersManager() {
  const { toast } = useToast();
  const [managers, setManagers] = useState<Manager[]>([]);
  const [loading, setLoading] = useState(true);
  const [newEmail, setNewEmail] = useState("");
  const [adding, setAdding] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    loadManagers();
  }, []);

  const loadManagers = async () => {
    try {
      const { data, error } = await supabase
        .from("pdi_authorized_managers")
        .select("*")
        .order("email");

      if (error) throw error;
      setManagers(data || []);
    } catch (error) {
      console.error("Error loading managers:", error);
      toast({
        title: "Erro",
        description: "Erro ao carregar gestores",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleAdd = async () => {
    if (!newEmail.trim()) return;

    const emailLower = newEmail.toLowerCase().trim();

    // Check if already exists
    if (managers.some(m => m.email.toLowerCase() === emailLower)) {
      toast({
        title: "Erro",
        description: "Este e-mail já está cadastrado como gestor",
        variant: "destructive",
      });
      return;
    }

    setAdding(true);
    try {
      const { error } = await supabase
        .from("pdi_authorized_managers")
        .insert({ email: emailLower });

      if (error) throw error;

      toast({
        title: "Sucesso",
        description: "Gestor adicionado com sucesso",
      });

      setNewEmail("");
      loadManagers();
    } catch (error) {
      console.error("Error adding manager:", error);
      toast({
        title: "Erro",
        description: "Erro ao adicionar gestor",
        variant: "destructive",
      });
    } finally {
      setAdding(false);
    }
  };

  const handleDelete = async (id: string) => {
    setDeletingId(id);
    try {
      const { error } = await supabase
        .from("pdi_authorized_managers")
        .delete()
        .eq("id", id);

      if (error) throw error;

      toast({
        title: "Sucesso",
        description: "Gestor removido com sucesso",
      });

      loadManagers();
    } catch (error) {
      console.error("Error deleting manager:", error);
      toast({
        title: "Erro",
        description: "Erro ao remover gestor",
        variant: "destructive",
      });
    } finally {
      setDeletingId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Gestores do PDI</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex gap-2">
          <Input
            type="email"
            placeholder="Email do gestor"
            value={newEmail}
            onChange={(e) => setNewEmail(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleAdd()}
          />
          <Button onClick={handleAdd} disabled={adding || !newEmail.trim()}>
            {adding ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Plus className="h-4 w-4" />
            )}
          </Button>
        </div>

        {managers.length === 0 ? (
          <div className="py-8 text-center text-muted-foreground">
            Nenhum gestor cadastrado
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>E-mail</TableHead>
                <TableHead>Adicionado em</TableHead>
                <TableHead className="w-16"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {managers.map((manager) => (
                <TableRow key={manager.id}>
                  <TableCell>{manager.email}</TableCell>
                  <TableCell>
                    {format(new Date(manager.created_at), "dd/MM/yyyy", { locale: ptBR })}
                  </TableCell>
                  <TableCell>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-destructive hover:text-destructive"
                      onClick={() => handleDelete(manager.id)}
                      disabled={deletingId === manager.id}
                    >
                      {deletingId === manager.id ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Trash2 className="h-4 w-4" />
                      )}
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
