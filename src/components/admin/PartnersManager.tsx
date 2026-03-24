import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "../../integrations/supabase/client";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "../ui/card";
import { Badge } from "../ui/badge";
import { Switch } from "../ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "../ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../ui/table";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "../ui/alert-dialog";
import { Plus, Building2, Users, ChevronRight, ArrowLeft, UserPlus, Shield, Eye, Pencil, Copy, ExternalLink, CheckCircle2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

type PartnerOrg = {
  id: string;
  name: string;
  cnpj: string | null;
  phone: string | null;
  email: string | null;
  is_active: boolean;
  created_at: string;
};

type PartnerUser = {
  id: string;
  user_id: string;
  email: string;
  name: string | null;
  company_name: string | null;
  phone: string | null;
  is_active: boolean;
  partner_role: string;
  organization_id: string | null;
  created_at: string;
};

const PARTNER_ROLES = [
  { value: "admin", label: "Administrador", description: "Acesso total: gerencia empresas, links e cadastros" },
  { value: "member", label: "Membro", description: "Pode criar cadastros e ver empresas" },
  { value: "viewer", label: "Visualizador", description: "Apenas visualiza dados" },
];

const PARTNER_LOGIN_URL = "https://hub-gerencial.gleebem.com.br/partner/login";
const defaultOrgForm = { name: "", cnpj: "", phone: "", email: "" };
const defaultUserForm = { name: "", email: "", phone: "", password: "", partner_role: "member" };

export function PartnersManager() {
  const queryClient = useQueryClient();
  const [selectedOrg, setSelectedOrg] = useState<PartnerOrg | null>(null);
  const [orgDialogOpen, setOrgDialogOpen] = useState(false);
  const [userDialogOpen, setUserDialogOpen] = useState(false);
  const [editOrgDialogOpen, setEditOrgDialogOpen] = useState(false);
  const [orgForm, setOrgForm] = useState(defaultOrgForm);
  const [userForm, setUserForm] = useState(defaultUserForm);
  const [copiedLogin, setCopiedLogin] = useState(false);
  const [deleteUserTarget, setDeleteUserTarget] = useState<PartnerUser | null>(null);
  const [deleteOrgTarget, setDeleteOrgTarget] = useState<PartnerOrg | null>(null);

  const copyLoginLink = () => {
    navigator.clipboard.writeText(PARTNER_LOGIN_URL);
    setCopiedLogin(true);
    toast.success("Link copiado!");
    setTimeout(() => setCopiedLogin(false), 2000);
  };


  // List organizations
  const { data: orgs, isLoading: orgsLoading } = useQuery({
    queryKey: ["partner-organizations"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("partner_organizations")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as PartnerOrg[];
    },
  });

  // List users for selected org
  const { data: orgUsers, isLoading: usersLoading } = useQuery({
    queryKey: ["partner-org-users", selectedOrg?.id],
    queryFn: async () => {
      if (!selectedOrg) return [];
      const { data, error } = await supabase
        .from("partner_users")
        .select("*")
        .eq("organization_id", selectedOrg.id)
        .order("created_at", { ascending: true });
      if (error) throw error;
      return data as PartnerUser[];
    },
    enabled: !!selectedOrg,
  });

  // Stats per org (count users)
  const { data: orgStats } = useQuery({
    queryKey: ["partner-org-stats"],
    queryFn: async () => {
      if (!orgs?.length) return {};
      const stats: Record<string, { users: number; companies: number }> = {};
      await Promise.all(
        orgs.map(async (org) => {
          const [{ count: users }, { count: companies }] = await Promise.all([
            supabase
              .from("partner_users")
              .select("*", { count: "exact", head: true })
              .eq("organization_id", org.id),
            supabase
              .from("partner_companies")
              .select("*", { count: "exact", head: true })
              .in("partner_user_id", 
                (await supabase
                  .from("partner_users")
                  .select("user_id")
                  .eq("organization_id", org.id)
                ).data?.map(u => u.user_id) || []
              ),
          ]);
          stats[org.id] = { users: users || 0, companies: companies || 0 };
        })
      );
      return stats;
    },
    enabled: !!orgs?.length,
  });

  // Create organization
  const createOrgMutation = useMutation({
    mutationFn: async (data: typeof defaultOrgForm) => {
      const { data: { session } } = await supabase.auth.getSession();
      const { error } = await supabase.from("partner_organizations").insert({
        name: data.name,
        cnpj: data.cnpj || null,
        phone: data.phone || null,
        email: data.email || null,
        created_by: session?.user.id,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["partner-organizations"] });
      toast.success("OrganizaÃƒÂ§ÃƒÂ£o parceira criada!");
      setOrgDialogOpen(false);
      setOrgForm(defaultOrgForm);
    },
    onError: (e: any) => toast.error(e.message || "Erro ao criar organizaÃƒÂ§ÃƒÂ£o"),
  });

  // Update organization
  const updateOrgMutation = useMutation({
    mutationFn: async (data: typeof defaultOrgForm & { id: string }) => {
      const { error } = await supabase
        .from("partner_organizations")
        .update({
          name: data.name,
          cnpj: data.cnpj || null,
          phone: data.phone || null,
          email: data.email || null,
        })
        .eq("id", data.id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["partner-organizations"] });
      toast.success("OrganizaÃƒÂ§ÃƒÂ£o atualizada!");
      setEditOrgDialogOpen(false);
      if (selectedOrg) {
        setSelectedOrg({
          ...selectedOrg,
          name: orgForm.name,
          cnpj: orgForm.cnpj,
          phone: orgForm.phone,
          email: orgForm.email,
        });
      }
    },
    onError: (e: any) => toast.error(e.message || "Erro ao atualizar"),
  });

  // Toggle org active
  const toggleOrgMutation = useMutation({
    mutationFn: async ({ id, is_active }: { id: string; is_active: boolean }) => {
      const { error } = await supabase
        .from("partner_organizations")
        .update({ is_active })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["partner-organizations"] });
      toast.success("Status atualizado!");
    },
    onError: (e: any) => toast.error(e.message),
  });

  // Add user to org
  const addUserMutation = useMutation({
    mutationFn: async (data: typeof defaultUserForm) => {
      if (!selectedOrg) throw new Error("Nenhuma organizaÃƒÂ§ÃƒÂ£o selecionada");
      const { data: { session } } = await supabase.auth.getSession();

      // Create auth user via edge function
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
      if (!newUserId) throw new Error("UsuÃƒÂ¡rio nÃƒÂ£o criado");

      // Create partner_users entry linked to org
      const { error: partnerError } = await supabase.from("partner_users").insert({
        user_id: newUserId,
        email: data.email,
        name: data.name,
        company_name: selectedOrg.name,
        phone: data.phone || null,
        partner_role: data.partner_role,
        organization_id: selectedOrg.id,
        created_by: session?.user.id,
      });
      if (partnerError) throw partnerError;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["partner-org-users", selectedOrg?.id] });
      queryClient.invalidateQueries({ queryKey: ["partner-org-stats"] });
      toast.success("UsuÃƒÂ¡rio adicionado ao parceiro!");
      setUserDialogOpen(false);
      setUserForm(defaultUserForm);
    },
    onError: (e: any) => toast.error(e.message || "Erro ao criar usuÃƒÂ¡rio"),
  });

  // Toggle user active
  const toggleUserMutation = useMutation({
    mutationFn: async ({ id, is_active }: { id: string; is_active: boolean }) => {
      const { error } = await supabase
        .from("partner_users")
        .update({ is_active })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["partner-org-users", selectedOrg?.id] });
      toast.success("Status do usuÃƒÂ¡rio atualizado!");
    },
    onError: (e: any) => toast.error(e.message),
  });

  // Update user role
  const updateRoleMutation = useMutation({
    mutationFn: async ({ id, partner_role }: { id: string; partner_role: string }) => {
      const { error } = await supabase
        .from("partner_users")
        .update({ partner_role })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["partner-org-users", selectedOrg?.id] });
      toast.success("PermissÃƒÂ£o atualizada!");
    },
    onError: (e: any) => toast.error(e.message),
  });

  // Delete user from org
  const deleteUserMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("partner_users").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["partner-org-users", selectedOrg?.id] });
      queryClient.invalidateQueries({ queryKey: ["partner-org-stats"] });
      toast.success("Membro removido!");
      setDeleteUserTarget(null);
    },
    onError: (e: any) => toast.error(e.message || "Erro ao remover membro"),
  });

  // Delete organization
  const deleteOrgMutation = useMutation({
    mutationFn: async (id: string) => {
      // First delete all users in this org
      const { error: usersError } = await supabase.from("partner_users").delete().eq("organization_id", id);
      if (usersError) throw usersError;
      // Then delete the org
      const { error } = await supabase.from("partner_organizations").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["partner-organizations"] });
      queryClient.invalidateQueries({ queryKey: ["partner-org-stats"] });
      toast.success("OrganizaÃƒÂ§ÃƒÂ£o removida!");
      setDeleteOrgTarget(null);
      setSelectedOrg(null);
    },
    onError: (e: any) => toast.error(e.message || "Erro ao remover organizaÃƒÂ§ÃƒÂ£o"),
  });

  const roleLabel = (role: string) => PARTNER_ROLES.find(r => r.value === role)?.label || role;
  const roleColor = (role: string) => {
    if (role === "admin") return "default";
    if (role === "member") return "secondary";
    return "outline";
  };

  // Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ Detail View (selected org) Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬
  if (selectedOrg) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" onClick={() => setSelectedOrg(null)}>
            <ArrowLeft className="h-4 w-4 mr-1" /> Voltar
          </Button>
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-bold">{selectedOrg.name}</h2>
              <Badge variant={selectedOrg.is_active ? "default" : "secondary"}>
                {selectedOrg.is_active ? "Ativo" : "Inativo"}
              </Badge>
            </div>
            <div className="flex items-center gap-4 text-sm text-muted-foreground">
              {selectedOrg.email && <span>{selectedOrg.email}</span>}
              {selectedOrg.phone && <span>{selectedOrg.phone}</span>}
              {selectedOrg.cnpj && <span>CNPJ: {selectedOrg.cnpj}</span>}
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setOrgForm({
                name: selectedOrg.name,
                cnpj: selectedOrg.cnpj || "",
                phone: selectedOrg.phone || "",
                email: selectedOrg.email || "",
              });
              setEditOrgDialogOpen(true);
            }}
          >
            <Pencil className="h-4 w-4 mr-1" /> Editar
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="text-destructive hover:text-destructive"
            onClick={() => setDeleteOrgTarget(selectedOrg)}
          >
            <Trash2 className="h-4 w-4 mr-1" /> Excluir
          </Button>
        </div>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-base">UsuÃƒÂ¡rios com Acesso</CardTitle>
                <CardDescription>
                  Gerencie quem tem acesso ao Portal do Parceiro desta organizaÃƒÂ§ÃƒÂ£o
                </CardDescription>
              </div>
              <Button onClick={() => { setUserForm(defaultUserForm); setUserDialogOpen(true); }}>
                <UserPlus className="h-4 w-4 mr-2" /> Novo UsuÃƒÂ¡rio
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {usersLoading ? (
              <div className="text-center py-8 text-muted-foreground">Carregando...</div>
            ) : !orgUsers?.length ? (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <Users className="h-12 w-12 text-muted-foreground/30 mb-4" />
                <p className="text-muted-foreground">Nenhum usuÃƒÂ¡rio cadastrado nesta organizaÃƒÂ§ÃƒÂ£o.</p>
                <Button className="mt-4" onClick={() => { setUserForm(defaultUserForm); setUserDialogOpen(true); }}>
                  <UserPlus className="h-4 w-4 mr-2" /> Adicionar Primeiro UsuÃƒÂ¡rio
                </Button>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>UsuÃƒÂ¡rio</TableHead>
                    <TableHead>PermissÃƒÂ£o</TableHead>
                    <TableHead className="hidden md:table-cell">Desde</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="w-10"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {orgUsers.map((user) => (
                    <TableRow key={user.id}>
                      <TableCell>
                        <p className="font-medium">{user.name || "-"}</p>
                        <p className="text-xs text-muted-foreground">{user.email}</p>
                        {user.phone && <p className="text-xs text-muted-foreground">{user.phone}</p>}
                      </TableCell>
                      <TableCell>
                        <Select
                          value={user.partner_role}
                          onValueChange={(val) => updateRoleMutation.mutate({ id: user.id, partner_role: val })}
                        >
                          <SelectTrigger className="w-[150px] h-8">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {PARTNER_ROLES.map((role) => (
                              <SelectItem key={role.value} value={role.value}>
                                <div className="flex items-center gap-2">
                                  {role.value === "admin" && <Shield className="h-3 w-3" />}
                                  {role.value === "member" && <Users className="h-3 w-3" />}
                                  {role.value === "viewer" && <Eye className="h-3 w-3" />}
                                  {role.label}
                                </div>
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </TableCell>
                      <TableCell className="hidden md:table-cell text-sm text-muted-foreground">
                        {format(new Date(user.created_at), "dd/MM/yyyy", { locale: ptBR })}
                      </TableCell>
                      <TableCell>
                        <Switch
                          checked={user.is_active}
                          onCheckedChange={(checked) =>
                            toggleUserMutation.mutate({ id: user.id, is_active: checked })
                          }
                        />
                      </TableCell>
                      <TableCell>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-destructive hover:text-destructive"
                          onClick={() => setDeleteUserTarget(user)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        {/* Add User Dialog */}
        <Dialog open={userDialogOpen} onOpenChange={setUserDialogOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Novo UsuÃƒÂ¡rio</DialogTitle>
              <DialogDescription>Adicionar usuÃƒÂ¡rio ÃƒÂ  organizaÃƒÂ§ÃƒÂ£o {selectedOrg.name}</DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Nome *</Label>
                <Input
                  value={userForm.name}
                  onChange={(e) => setUserForm(p => ({ ...p, name: e.target.value }))}
                  placeholder="Nome completo"
                />
              </div>
              <div className="space-y-2">
                <Label>Email *</Label>
                <Input
                  type="email"
                  value={userForm.email}
                  onChange={(e) => setUserForm(p => ({ ...p, email: e.target.value }))}
                  placeholder="usuario@empresa.com"
                />
              </div>
              <div className="space-y-2">
                <Label>Telefone</Label>
                <Input
                  value={userForm.phone}
                  onChange={(e) => setUserForm(p => ({ ...p, phone: e.target.value }))}
                  placeholder="(00) 00000-0000"
                />
              </div>
              <div className="space-y-2">
                <Label>Senha ProvisÃƒÂ³ria *</Label>
                <Input
                  type="password"
                  value={userForm.password}
                  onChange={(e) => setUserForm(p => ({ ...p, password: e.target.value }))}
                  placeholder="MÃƒÂ­nimo 8 caracteres"
                />
              </div>
              <div className="space-y-2">
                <Label>NÃƒÂ­vel de Acesso</Label>
                <Select
                  value={userForm.partner_role}
                  onValueChange={(val) => setUserForm(p => ({ ...p, partner_role: val }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PARTNER_ROLES.map((role) => (
                      <SelectItem key={role.value} value={role.value}>
                        <div>
                          <span className="font-medium">{role.label}</span>
                          <span className="ml-2 text-xs text-muted-foreground">{role.description}</span>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <p className="text-xs text-muted-foreground">
                O usuÃƒÂ¡rio poderÃƒÂ¡ acessar em <strong>/partner/login</strong>.
              </p>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setUserDialogOpen(false)}>Cancelar</Button>
              <Button
                onClick={() => addUserMutation.mutate(userForm)}
                disabled={!userForm.name || !userForm.email || !userForm.password || addUserMutation.isPending}
              >
                {addUserMutation.isPending ? "Criando..." : "Adicionar UsuÃƒÂ¡rio"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Edit Org Dialog */}
        <Dialog open={editOrgDialogOpen} onOpenChange={setEditOrgDialogOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Editar OrganizaÃƒÂ§ÃƒÂ£o</DialogTitle>
              <DialogDescription>Atualize os dados da organizaÃƒÂ§ÃƒÂ£o parceira</DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Nome da OrganizaÃƒÂ§ÃƒÂ£o *</Label>
                <Input value={orgForm.name} onChange={(e) => setOrgForm(p => ({ ...p, name: e.target.value }))} />
              </div>
              <div className="space-y-2">
                <Label>CNPJ</Label>
                <Input value={orgForm.cnpj} onChange={(e) => setOrgForm(p => ({ ...p, cnpj: e.target.value }))} />
              </div>
              <div className="space-y-2">
                <Label>Email</Label>
                <Input type="email" value={orgForm.email} onChange={(e) => setOrgForm(p => ({ ...p, email: e.target.value }))} />
              </div>
              <div className="space-y-2">
                <Label>Telefone</Label>
                <Input value={orgForm.phone} onChange={(e) => setOrgForm(p => ({ ...p, phone: e.target.value }))} />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setEditOrgDialogOpen(false)}>Cancelar</Button>
              <Button
                onClick={() => updateOrgMutation.mutate({ ...orgForm, id: selectedOrg.id })}
                disabled={!orgForm.name || updateOrgMutation.isPending}
              >
                {updateOrgMutation.isPending ? "Salvando..." : "Salvar"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Delete User Confirmation */}
        <AlertDialog open={!!deleteUserTarget} onOpenChange={(open) => !open && setDeleteUserTarget(null)}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Remover membro</AlertDialogTitle>
              <AlertDialogDescription>
                Tem certeza que deseja remover <strong>{deleteUserTarget?.name || deleteUserTarget?.email}</strong> desta organizaÃƒÂ§ÃƒÂ£o? Esta aÃƒÂ§ÃƒÂ£o nÃƒÂ£o pode ser desfeita.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancelar</AlertDialogCancel>
              <AlertDialogAction
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                onClick={() => deleteUserTarget && deleteUserMutation.mutate(deleteUserTarget.id)}
              >
                {deleteUserMutation.isPending ? "Removendo..." : "Remover"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        {/* Delete Org Confirmation */}
        <AlertDialog open={!!deleteOrgTarget} onOpenChange={(open) => !open && setDeleteOrgTarget(null)}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Excluir organizaÃƒÂ§ÃƒÂ£o</AlertDialogTitle>
              <AlertDialogDescription>
                Tem certeza que deseja excluir a organizaÃƒÂ§ÃƒÂ£o <strong>{deleteOrgTarget?.name}</strong>? Todos os membros vinculados tambÃƒÂ©m serÃƒÂ£o removidos. Esta aÃƒÂ§ÃƒÂ£o nÃƒÂ£o pode ser desfeita.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancelar</AlertDialogCancel>
              <AlertDialogAction
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                onClick={() => deleteOrgTarget && deleteOrgMutation.mutate(deleteOrgTarget.id)}
              >
                {deleteOrgMutation.isPending ? "Excluindo..." : "Excluir OrganizaÃƒÂ§ÃƒÂ£o"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    );
  }

  // Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ Organizations List Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬
  return (
    <div className="space-y-4">
      {/* Partner Login Link Shortcut */}
      <div className="flex items-center gap-3 rounded-lg border bg-card p-3">
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-foreground">Portal do Parceiro</p>
          <code className="text-xs text-muted-foreground truncate block">{PARTNER_LOGIN_URL}</code>
        </div>
        <Button variant="outline" size="sm" onClick={copyLoginLink}>
          {copiedLogin ? <CheckCircle2 className="h-4 w-4 text-green-500" /> : <Copy className="h-4 w-4" />}
          {copiedLogin ? "Copiado" : "Copiar"}
        </Button>
        <Button variant="outline" size="sm" asChild>
          <a href={PARTNER_LOGIN_URL} target="_blank" rel="noopener noreferrer">
            <ExternalLink className="h-4 w-4" /> Abrir
          </a>
        </Button>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>OrganizaÃƒÂ§ÃƒÂµes Parceiras</CardTitle>
              <CardDescription>
                Cada organizaÃƒÂ§ÃƒÂ£o pode ter mÃƒÂºltiplos usuÃƒÂ¡rios com diferentes nÃƒÂ­veis de acesso
              </CardDescription>
            </div>
            <Button onClick={() => { setOrgForm(defaultOrgForm); setOrgDialogOpen(true); }}>
              <Plus className="h-4 w-4 mr-2" /> Nova OrganizaÃƒÂ§ÃƒÂ£o
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {orgsLoading ? (
            <div className="text-center py-8 text-muted-foreground">Carregando...</div>
          ) : !orgs?.length ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <Building2 className="h-12 w-12 text-muted-foreground/30 mb-4" />
              <p className="text-muted-foreground">Nenhuma organizaÃƒÂ§ÃƒÂ£o parceira cadastrada.</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>OrganizaÃƒÂ§ÃƒÂ£o</TableHead>
                  <TableHead className="hidden md:table-cell">UsuÃƒÂ¡rios</TableHead>
                  <TableHead className="hidden md:table-cell">Empresas Clientes</TableHead>
                  <TableHead className="hidden md:table-cell">Desde</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">AÃƒÂ§ÃƒÂµes</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {orgs.map((org) => {
                  const stats = orgStats?.[org.id];
                  return (
                    <TableRow key={org.id} className="cursor-pointer" onClick={() => setSelectedOrg(org)}>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Building2 className="h-4 w-4 text-muted-foreground" />
                          <div>
                            <p className="font-medium">{org.name}</p>
                            {org.email && <p className="text-xs text-muted-foreground">{org.email}</p>}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="hidden md:table-cell">
                        <Badge variant="secondary">
                          <Users className="h-3 w-3 mr-1" />
                          {stats?.users ?? "-"}
                        </Badge>
                      </TableCell>
                      <TableCell className="hidden md:table-cell">
                        <Badge variant="secondary">{stats?.companies ?? "-"}</Badge>
                      </TableCell>
                      <TableCell className="hidden md:table-cell text-sm text-muted-foreground">
                        {format(new Date(org.created_at), "dd/MM/yyyy", { locale: ptBR })}
                      </TableCell>
                      <TableCell onClick={(e) => e.stopPropagation()}>
                        <Switch
                          checked={org.is_active}
                          onCheckedChange={(checked) =>
                            toggleOrgMutation.mutate({ id: org.id, is_active: checked })
                          }
                        />
                      </TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" size="sm">
                          <ChevronRight className="h-4 w-4" />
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

      {/* Create Org Dialog */}
      <Dialog open={orgDialogOpen} onOpenChange={setOrgDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Nova OrganizaÃƒÂ§ÃƒÂ£o Parceira</DialogTitle>
            <DialogDescription>Crie uma organizaÃƒÂ§ÃƒÂ£o e depois adicione os usuÃƒÂ¡rios com acesso</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Nome da OrganizaÃƒÂ§ÃƒÂ£o *</Label>
              <Input
                value={orgForm.name}
                onChange={(e) => setOrgForm(p => ({ ...p, name: e.target.value }))}
                placeholder="Nome do parceiro ou empresa"
              />
            </div>
            <div className="space-y-2">
              <Label>CNPJ</Label>
              <Input
                value={orgForm.cnpj}
                onChange={(e) => setOrgForm(p => ({ ...p, cnpj: e.target.value }))}
                placeholder="00.000.000/0000-00"
              />
            </div>
            <div className="space-y-2">
              <Label>Email</Label>
              <Input
                type="email"
                value={orgForm.email}
                onChange={(e) => setOrgForm(p => ({ ...p, email: e.target.value }))}
                placeholder="contato@parceiro.com"
              />
            </div>
            <div className="space-y-2">
              <Label>Telefone</Label>
              <Input
                value={orgForm.phone}
                onChange={(e) => setOrgForm(p => ({ ...p, phone: e.target.value }))}
                placeholder="(00) 00000-0000"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOrgDialogOpen(false)}>Cancelar</Button>
            <Button
              onClick={() => createOrgMutation.mutate(orgForm)}
              disabled={!orgForm.name || createOrgMutation.isPending}
            >
              {createOrgMutation.isPending ? "Criando..." : "Criar OrganizaÃƒÂ§ÃƒÂ£o"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
