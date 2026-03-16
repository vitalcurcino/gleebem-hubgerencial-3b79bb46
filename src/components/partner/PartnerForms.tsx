import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Switch } from "@/components/ui/switch";
import { Copy, CheckCircle2, Link2, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

const PROD_URL = "https://hub-gerencial.gleebem.com.br";

type PartnerForm = {
  id: string;
  slug: string;
  name: string;
  is_active: boolean | null;
  partner_company_id: string | null;
  created_at: string;
  partner_companies?: { name: string } | null;
};

export function PartnerForms({ userId, userIds }: { userId: string; userIds?: string[] }) {
  const effectiveIds = userIds || [userId];
  const queryClient = useQueryClient();
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const { data: forms, isLoading } = useQuery({
    queryKey: ["partner-forms", ...effectiveIds],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("partner_forms")
        .select("*, partner_companies(name)")
        .in("partner_user_id", effectiveIds)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as PartnerForm[];
    },
  });

  const toggleMutation = useMutation({
    mutationFn: async ({ id, is_active }: { id: string; is_active: boolean }) => {
      const { error } = await supabase
        .from("partner_forms")
        .update({ is_active })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["partner-forms"] });
      queryClient.invalidateQueries({ queryKey: ["partner-forms-by-company"] });
    },
    onError: (e: any) => toast.error(e.message || "Erro ao atualizar"),
  });

  const copyLink = (slug: string, id: string) => {
    navigator.clipboard.writeText(`${PROD_URL}/pf/${slug}`);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
    toast.success("Link copiado!");
  };

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold">Links de Cadastro</h2>
        <p className="text-sm text-muted-foreground">
          Todos os links de cadastro gerados para suas empresas clientes
        </p>
      </div>

      {isLoading ? (
        <div className="text-center py-12 text-muted-foreground">Carregando...</div>
      ) : !forms?.length ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <Link2 className="h-12 w-12 text-muted-foreground/30 mb-4" />
            <p className="text-muted-foreground">Nenhum link gerado ainda.</p>
            <p className="text-sm text-muted-foreground mt-1">
              Acesse "Minhas Empresas" e clique em "Novo Link" para gerar.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nome / Empresa</TableHead>
                <TableHead>Link</TableHead>
                <TableHead className="hidden md:table-cell">Criado em</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {forms.map((form) => (
                <TableRow key={form.id}>
                  <TableCell>
                    <div>
                      <p className="font-medium text-sm">{form.name}</p>
                      {form.partner_companies && (
                        <p className="text-xs text-muted-foreground">
                          {form.partner_companies.name}
                        </p>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <code className="text-xs bg-muted px-2 py-1 rounded font-mono">
                        /pf/{form.slug}
                      </code>
                    </div>
                  </TableCell>
                  <TableCell className="hidden md:table-cell text-sm text-muted-foreground">
                    {format(new Date(form.created_at), "dd/MM/yyyy", { locale: ptBR })}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={form.is_active ? "default" : "secondary"}
                      className={form.is_active
                        ? "bg-blue-500/20 text-blue-700 border-blue-500/30"
                        : ""}
                    >
                      {form.is_active ? "Ativo" : "Inativo"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-2">
                      <Switch
                        checked={form.is_active ?? false}
                        onCheckedChange={(checked) =>
                          toggleMutation.mutate({ id: form.id, is_active: checked })
                        }
                      />
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => copyLink(form.slug, form.id)}
                      >
                        {copiedId === form.id ? (
                          <CheckCircle2 className="h-4 w-4 text-blue-500" />
                        ) : (
                          <Copy className="h-4 w-4" />
                        )}
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        asChild
                      >
                        <a href={`${PROD_URL}/pf/${form.slug}`} target="_blank" rel="noopener noreferrer">
                          <ExternalLink className="h-4 w-4" />
                        </a>
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
