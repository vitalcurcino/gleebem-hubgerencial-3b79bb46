import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Phone, MessageCircle, Users, Trash2 } from "lucide-react";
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
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

const contactTypeIcons = {
  presencial: Users,
  ligacao: Phone,
  whatsapp: MessageCircle,
};

const contactTypeLabels = {
  presencial: "Presencial",
  ligacao: "Ligação",
  whatsapp: "WhatsApp",
};

const sentimentConfig = {
  muito_positivo: { label: "Muito Positivo", emoji: "😄", color: "bg-green-600" },
  positivo: { label: "Positivo", emoji: "🙂", color: "bg-green-500" },
  neutro: { label: "Neutro", emoji: "😐", color: "bg-yellow-500" },
  negativo: { label: "Negativo", emoji: "😟", color: "bg-orange-500" },
  muito_negativo: { label: "Muito Negativo", emoji: "😢", color: "bg-red-500" },
};

export function ContactHistory() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  const { data: contacts, isLoading } = useQuery({
    queryKey: ["contact-logs"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("cs_contact_logs")
        .select("*")
        .order("happened_at", { ascending: false });

      if (error) throw error;
      return data;
    },
  });

  const deleteContactMutation = useMutation({
    mutationFn: async (contactId: string) => {
      const { error } = await supabase
        .from("cs_contact_logs")
        .delete()
        .eq("id", contactId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["contact-logs"] });
      queryClient.invalidateQueries({ queryKey: ["cisc-dashboard-stats"] });
      toast({
        title: "Contato excluído",
        description: "O registro de contato foi removido com sucesso.",
      });
    },
    onError: () => {
      toast({
        title: "Erro ao excluir",
        description: "Não foi possível excluir o contato. Tente novamente.",
        variant: "destructive",
      });
    },
  });

  const bulkDeleteMutation = useMutation({
    mutationFn: async (ids: string[]) => {
      const { error } = await supabase
        .from("cs_contact_logs")
        .delete()
        .in("id", ids);

      if (error) throw error;
    },
    onSuccess: (_, ids) => {
      queryClient.invalidateQueries({ queryKey: ["contact-logs"] });
      queryClient.invalidateQueries({ queryKey: ["cisc-dashboard-stats"] });
      setSelectedIds(new Set());
      toast({
        title: "Contatos excluídos",
        description: `${ids.length} registro(s) removido(s) com sucesso.`,
      });
    },
    onError: () => {
      toast({
        title: "Erro ao excluir",
        description: "Não foi possível excluir os contatos. Tente novamente.",
        variant: "destructive",
      });
    },
  });

  const handleSelectAll = (checked: boolean) => {
    if (checked && contacts) {
      setSelectedIds(new Set(contacts.map((c) => c.id)));
    } else {
      setSelectedIds(new Set());
    }
  };

  const handleSelectOne = (id: string, checked: boolean) => {
    const newSelected = new Set(selectedIds);
    if (checked) {
      newSelected.add(id);
    } else {
      newSelected.delete(id);
    }
    setSelectedIds(newSelected);
  };

  const isAllSelected = contacts && contacts.length > 0 && selectedIds.size === contacts.length;
  const isSomeSelected = selectedIds.size > 0;

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Histórico de Contatos</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">Carregando contatos...</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Histórico de Contatos</CardTitle>
            <p className="text-sm text-muted-foreground">
              Todos os contatos registrados com empresas
            </p>
          </div>
          {isSomeSelected && (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="destructive" size="sm" className="gap-2">
                  <Trash2 className="h-4 w-4" />
                  Excluir {selectedIds.size} selecionado(s)
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Excluir contatos</AlertDialogTitle>
                  <AlertDialogDescription>
                    Tem certeza que deseja excluir{" "}
                    <span className="font-medium">{selectedIds.size} registro(s)</span>?
                    Esta ação não pode ser desfeita.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancelar</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={() => bulkDeleteMutation.mutate(Array.from(selectedIds))}
                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  >
                    Excluir
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
        </div>
      </CardHeader>
      <CardContent>
        {contacts && contacts.length > 0 ? (
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[50px]">
                    <Checkbox
                      checked={isAllSelected}
                      onCheckedChange={handleSelectAll}
                      aria-label="Selecionar todos"
                    />
                  </TableHead>
                  <TableHead>Data</TableHead>
                  <TableHead>Empresa</TableHead>
                  <TableHead>Tipo</TableHead>
                  <TableHead>Sentimento</TableHead>
                  <TableHead>CS</TableHead>
                  <TableHead>Observações</TableHead>
                  <TableHead className="w-[60px]"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {contacts.map((contact) => {
                  const Icon = contact.contact_type
                    ? contactTypeIcons[contact.contact_type as keyof typeof contactTypeIcons]
                    : null;
                  const sentiment = contact.contact_sentiment
                    ? sentimentConfig[contact.contact_sentiment as keyof typeof sentimentConfig]
                    : null;

                  return (
                    <TableRow key={contact.id} className={selectedIds.has(contact.id) ? "bg-muted/50" : ""}>
                      <TableCell>
                        <Checkbox
                          checked={selectedIds.has(contact.id)}
                          onCheckedChange={(checked) => handleSelectOne(contact.id, !!checked)}
                          aria-label={`Selecionar contato com ${contact.company_name}`}
                        />
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        {format(new Date(contact.happened_at), "dd/MM/yyyy HH:mm", {
                          locale: ptBR,
                        })}
                      </TableCell>
                      <TableCell className="font-medium">
                        {contact.company_name}
                      </TableCell>
                      <TableCell>
                        {Icon && contact.contact_type && (
                          <div className="flex items-center gap-2">
                            <Icon className="h-4 w-4" />
                            <span className="text-sm">
                              {contactTypeLabels[contact.contact_type as keyof typeof contactTypeLabels]}
                            </span>
                          </div>
                        )}
                      </TableCell>
                      <TableCell>
                        {sentiment && (
                          <Badge variant="outline" className="gap-1">
                            <span>{sentiment.emoji}</span>
                            <span className="text-xs">{sentiment.label}</span>
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col">
                          <span className="text-sm font-medium">
                            {contact.cs_user_name}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            {contact.cs_user_email}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="max-w-xs">
                        {contact.feedback_notes && (
                          <p className="text-sm text-muted-foreground truncate">
                            {contact.feedback_notes}
                          </p>
                        )}
                      </TableCell>
                      <TableCell>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 text-muted-foreground hover:text-destructive"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Excluir contato</AlertDialogTitle>
                              <AlertDialogDescription>
                                Tem certeza que deseja excluir este registro de contato com{" "}
                                <span className="font-medium">{contact.company_name}</span>?
                                Esta ação não pode ser desfeita.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancelar</AlertDialogCancel>
                              <AlertDialogAction
                                onClick={() => deleteContactMutation.mutate(contact.id)}
                                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                              >
                                Excluir
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        ) : (
          <p className="text-center text-muted-foreground py-8">
            Nenhum contato registrado ainda
          </p>
        )}
      </CardContent>
    </Card>
  );
}
