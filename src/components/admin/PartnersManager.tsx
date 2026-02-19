import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Plus, Building2, Users, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

type PartnerUser = {
  id: string;
  user_id: string;
  email: string;
  name: string | null;
  company_name: string | null;
  phone: string | null;
  is_active: boolean;
  created_at: string;
};

const defaultForm = {
  name: "",
  email: "",
  company_name: "",
  phone: "",
  password: "",
};

export function PartnersManager() {
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [formData, setFormData] = useState(defaultForm);
  const [selectedPartner, setSelectedPartner] = useState<PartnerUser | null>(null);

  const { data: partners, isLoading } = useQuery({
    queryKey: ["partner-users-admin"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("partner_users")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as PartnerUser[];
    },
  });

  const { data: partnerStats } = useQuery({
    queryKey: ["partner-stats"],
    queryFn: async () => {
      if (!partners?.length) return {};
      const stats: Record<string, { companies: number; registrations: number }> = {};
      await Promise.all(
        partners.map(async (p) => {
          const [{ count: companies }, { count: registrations }] = await Promise.all([
            supabase
              .from("partner_companies")
              .select("*", { count: "exact", head: true })
              .eq("partner_user_id", p.user_id),
            supabase
              .from("vida_registrations")
              .select("*", { count: "exact", head: true })
              .eq("partner_user_id", p.user_id),
          ]);
          stats[p.user_id] = { companies: companies || 0, registrations: registrations || 0 };
        })
      );
      return stats;
    },
    enabled: !!partners?.length,
  });

  const createMutation = useMutation({
    mutationFn: async (data: typeof defaultForm) => {
      // Get current user for created_by
      const { data: { session } } = await supabase.auth.getSession();

      // Create user via admin function
      const { data: result, error } = await supabase.functions.invoke("admin-manage-users", {
        body: {
          action: "create-user",
          email: data.email,
          password: data.password,
          name: data.name,
          roles: ["partner"],
        },
      });
      if (error) throw error;
      if (result?.error) throw new Error(result.error);

      const newUserId = result.user?.id;
      if (!newUserId) throw new Error("Usuário não criado");

      // Create partner_users entry
      const { error: partnerError } = await supabase.from("partner_users").insert({
        user_id: newUserId,
        email: data.email,
        name: data.name,
        company_name: data.company_name,
        phone: data.phone,
        created_by: session?.user.id,
      });
      if (partnerError) throw partnerError;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["partner-users-admin"] });
      toast.success("Parceiro criado com sucesso!");
      setDialogOpen(false);
      setFormData(defaultForm);
    },
    onError: (e: any) => toast.error(e.message || "Erro ao criar parceiro"),
  });

  const toggleActiveMutation = useMutation({
    mutationFn: async ({ id, is_active }: { id: string; is_active: boolean }) => {
      const { error } = await supabase
        .from("partner_users")
        .update({ is_active })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["partner-users-admin"] });
      toast.success("Status atualizado!");
    },
    onError: (e: any) => toast.error(e.message || "Erro ao atualizar"),
  });

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Parceiros</CardTitle>
              <CardDescription>
                Gerencie os parceiros com acesso ao Portal do Parceiro
              </CardDescription>
            </div>
            <Button onClick={() => { setFormData(defaultForm); setDialogOpen(true); }}>
              <Plus className="h-4 w-4 mr-2" />
              Novo Parceiro
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8 text-muted-foreground">Carregando...</div>
          ) : !partners?.length ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <Users className="h-12 w-12 text-muted-foreground/30 mb-4" />
              <p className="text-muted-foreground">Nenhum parceiro cadastrado.</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Parceiro</TableHead>
                  <TableHead className="hidden md:table-cell">Empresa</TableHead>
                  <TableHead className="hidden md:table-cell">Empresas</TableHead>
                  <TableHead className="hidden md:table-cell">Cadastros</TableHead>
                  <TableHead className="hidden md:table-cell">Desde</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {partners.map((partner) => {
                  const stats = partnerStats?.[partner.user_id];
                  return (
                    <TableRow key={partner.id}>
                      <TableCell>
                        <div>
                          <p className="font-medium">{partner.name || "-"}</p>
                          <p className="text-xs text-muted-foreground">{partner.email}</p>
                        </div>
                      </TableCell>
                      <TableCell className="hidden md:table-cell">
                        <div className="flex items-center gap-1 text-sm">
                          <Building2 className="h-3 w-3 text-muted-foreground" />
                          {partner.company_name || "-"}
                        </div>
                      </TableCell>
                      <TableCell className="hidden md:table-cell">
                        <Badge variant="secondary">{stats?.companies ?? "-"}</Badge>
                      </TableCell>
                      <TableCell className="hidden md:table-cell">
                        <Badge variant="secondary">{stats?.registrations ?? "-"}</Badge>
                      </TableCell>
                      <TableCell className="hidden md:table-cell text-sm text-muted-foreground">
                        {format(new Date(partner.created_at), "dd/MM/yyyy", { locale: ptBR })}
                      </TableCell>
                      <TableCell>
                        <Switch
                          checked={partner.is_active}
                          onCheckedChange={(checked) =>
                            toggleActiveMutation.mutate({ id: partner.id, is_active: checked })
                          }
                        />
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setSelectedPartner(partner)}
                        >
                          <ExternalLink className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Create Partner Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Novo Parceiro</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Nome *</Label>
              <Input
                value={formData.name}
                onChange={(e) => setFormData(p => ({ ...p, name: e.target.value }))}
                placeholder="Nome do responsável"
              />
            </div>
            <div className="space-y-2">
              <Label>Email *</Label>
              <Input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData(p => ({ ...p, email: e.target.value }))}
                placeholder="parceiro@empresa.com"
              />
            </div>
            <div className="space-y-2">
              <Label>Empresa do Parceiro</Label>
              <Input
                value={formData.company_name}
                onChange={(e) => setFormData(p => ({ ...p, company_name: e.target.value }))}
                placeholder="Nome da empresa parceira"
              />
            </div>
            <div className="space-y-2">
              <Label>Telefone</Label>
              <Input
                value={formData.phone}
                onChange={(e) => setFormData(p => ({ ...p, phone: e.target.value }))}
                placeholder="(00) 00000-0000"
              />
            </div>
            <div className="space-y-2">
              <Label>Senha Provisória *</Label>
              <Input
                type="password"
                value={formData.password}
                onChange={(e) => setFormData(p => ({ ...p, password: e.target.value }))}
                placeholder="Mínimo 8 caracteres"
              />
            </div>
            <p className="text-xs text-muted-foreground">
              O parceiro poderá alterar a senha após o primeiro acesso em{" "}
              <strong>/partner/login</strong>.
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancelar</Button>
            <Button
              onClick={() => createMutation.mutate(formData)}
              disabled={!formData.name || !formData.email || !formData.password || createMutation.isPending}
            >
              {createMutation.isPending ? "Criando..." : "Criar Parceiro"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Partner Detail Dialog */}
      <Dialog open={!!selectedPartner} onOpenChange={() => setSelectedPartner(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Detalhes do Parceiro</DialogTitle>
          </DialogHeader>
          {selectedPartner && (
            <div className="space-y-3 text-sm">
              {[
                { label: "Nome", value: selectedPartner.name },
                { label: "Email", value: selectedPartner.email },
                { label: "Empresa", value: selectedPartner.company_name },
                { label: "Telefone", value: selectedPartner.phone },
                {
                  label: "Status",
                  value: selectedPartner.is_active ? "Ativo" : "Inativo"
                },
                {
                  label: "Criado em",
                  value: format(new Date(selectedPartner.created_at), "dd/MM/yyyy", { locale: ptBR })
                },
              ].map(({ label, value }) => (
                <div key={label} className="flex justify-between">
                  <span className="text-muted-foreground">{label}</span>
                  <span className="font-medium">{value || "-"}</span>
                </div>
              ))}
              <div className="pt-2">
                <p className="text-xs text-muted-foreground mb-2">Link de acesso do parceiro:</p>
                <code className="text-xs bg-muted px-2 py-1 rounded block">
                  https://gleebem-hubgerencial.lovable.app/partner/login
                </code>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
