import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Building2,
  ChevronRight,
  Construction,
  CreditCard,
  Edit,
  PlaySquare,
  Plus,
  ShieldPlus,
  Trash2,
  UserCog,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { Header } from "../components/Header";
import { CreateCompanyDialog } from "../components/admin/CreateCompanyDialog";
import { CreateUserForm } from "../components/admin/CreateUserForm";
import { EditCompanyDialog } from "../components/admin/EditCompanyDialog";
import { EditUserDialog } from "../components/admin/EditUserDialog";
import { ServicesManager } from "../components/admin/ServicesManager";
import { TutorialVideosManager } from "../components/admin/TutorialVideosManager";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "../components/ui/dialog";
import { Input } from "../components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../components/ui/table";
import { useCrmOwners } from "../hooks/useCrmOwners";
import { supabase } from "../integrations/supabase/client";

type AdminSection = {
  key: string;
  title: string;
  description: string;
  icon: typeof Users;
  iconBg: string;
  iconColor: string;
  route?: string;
};

const sections: AdminSection[] = [
  {
    key: "users",
    title: "Usuários",
    description: "Gerencie o cadastro e as permissões dos usuários do sistema.",
    icon: Users,
    iconBg: "bg-blue-100",
    iconColor: "text-blue-600",
  },
  {
    key: "crm-owners",
    title: "Vendedores CRM",
    description: "Cadastre quem pode ser selecionado como dono dos negócios.",
    icon: UserCog,
    iconBg: "bg-emerald-100",
    iconColor: "text-emerald-600",
  },
  {
    key: "companies",
    title: "Empresas",
    description: "Administre as empresas parceiras e seus dados cadastrais.",
    icon: Building2,
    iconBg: "bg-purple-100",
    iconColor: "text-purple-600",
  },
  {
    key: "services",
    title: "Serviços",
    description: "Configure os serviços de telemedicina e benefícios disponíveis.",
    icon: ShieldPlus,
    iconBg: "bg-orange-100",
    iconColor: "text-orange-600",
  },
  {
    key: "videos",
    title: "Vídeos",
    description: "Acesse a biblioteca de vídeos tutoriais e treinamentos.",
    icon: PlaySquare,
    iconBg: "bg-red-100",
    iconColor: "text-red-600",
  },
  {
    key: "assinaturas",
    title: "Assinaturas",
    description: "Gerencie vendas, assinantes, cupons e inadimplência.",
    icon: CreditCard,
    iconBg: "bg-sky-100",
    iconColor: "text-sky-600",
    route: "/admin/assinaturas",
  },
];

const Admin = () => {
  const navigate = useNavigate();
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [users, setUsers] = useState<any[]>([]);
  const [companies, setCompanies] = useState<any[]>([]);
  const [showCreateCompany, setShowCreateCompany] = useState(false);
  const [editingUser, setEditingUser] = useState<any>(null);
  const [editingCompany, setEditingCompany] = useState<any>(null);
  const [activeSection, setActiveSection] = useState<string | null>(null);
  const [newCrmOwnerName, setNewCrmOwnerName] = useState("");
  const [newCrmOwnerEmail, setNewCrmOwnerEmail] = useState("");
  const { owners: crmOwners, addOwner, removeOwner } = useCrmOwners();

  useEffect(() => {
    void checkAuth();
  }, []);

  const checkAuth = async () => {
    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (!session) {
      navigate("/auth");
      return;
    }

    const { data: roles } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", session.user.id);

    const hasAdminRole = roles?.some((role) => role.role === "admin");
    setIsAdmin(Boolean(hasAdminRole));

    if (!hasAdminRole) {
      toast.error("Acesso negado. Apenas administradores podem acessar esta página.");
      navigate("/");
      return;
    }

    await loadCompanies();
  };

  const loadCompanies = async () => {
    try {
      const { data } = await supabase
        .from("companies")
        .select("*")
        .order("created_at", { ascending: false });

      setCompanies(data || []);
    } catch (error) {
      console.error("Erro ao carregar empresas:", error);
    }
  };

  const loadUsers = async () => {
    setLoadingUsers(true);

    try {
      const { data, error } = await supabase.functions.invoke("admin-manage-users", {
        body: { action: "list-users" },
      });

      if (error) throw new Error(error.message || "Falha ao carregar usuários");
      if (data?.error) throw new Error(data.error);

      setUsers(data?.users || []);
    } catch (error: any) {
      console.error("Erro ao carregar usuários:", error);
      toast.error(error.message || "Erro ao carregar usuários");
    } finally {
      setLoadingUsers(false);
    }
  };

  const handleAddCrmOwner = () => {
    const created = addOwner({
      name: newCrmOwnerName,
      email: newCrmOwnerEmail,
    });

    if (!created) {
      toast.error("Informe um nome válido e não duplicado.");
      return;
    }

    setNewCrmOwnerName("");
    setNewCrmOwnerEmail("");
    toast.success("Vendedor adicionado ao CRM.");
  };

  const renderSectionContent = () => {
    switch (activeSection) {
      case "users":
        return (
          <div className="space-y-6">
            <CreateUserForm companies={companies} onUserCreated={loadUsers} onCompanyCreated={loadCompanies} />

            <Card>
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <CardTitle>Lista de usuários</CardTitle>
                  <Button onClick={loadUsers} disabled={loadingUsers} variant="outline" size="sm">
                    {loadingUsers ? "Carregando..." : "Carregar usuários"}
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Nome</TableHead>
                      <TableHead>E-mail</TableHead>
                      <TableHead>Permissões</TableHead>
                      <TableHead>Criado em</TableHead>
                      <TableHead>Ações</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {users.map((user) => (
                      <TableRow key={user.id}>
                        <TableCell>{user.name || "-"}</TableCell>
                        <TableCell>{user.email}</TableCell>
                        <TableCell>{user.roles.join(", ") || "Nenhuma"}</TableCell>
                        <TableCell>{new Date(user.created_at).toLocaleDateString("pt-BR")}</TableCell>
                        <TableCell>
                          <Button variant="ghost" size="sm" onClick={() => setEditingUser(user)}>
                            <Edit className="h-4 w-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </div>
        );

      case "crm-owners":
        return (
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Adicionar vendedor</CardTitle>
                <CardDescription>
                  Esses nomes ficam disponíveis no campo Dono quando você abrir um negócio.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form
                  className="grid gap-3 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]"
                  onSubmit={(event) => {
                    event.preventDefault();
                    handleAddCrmOwner();
                  }}
                >
                  <Input
                    value={newCrmOwnerName}
                    onChange={(event) => setNewCrmOwnerName(event.target.value)}
                    placeholder="Nome do vendedor"
                    className="text-slate-900"
                  />
                  <Input
                    value={newCrmOwnerEmail}
                    onChange={(event) => setNewCrmOwnerEmail(event.target.value)}
                    placeholder="E-mail do vendedor"
                    className="text-slate-900"
                  />
                  <Button type="submit">
                    <Plus className="mr-2 h-4 w-4" />
                    Adicionar
                  </Button>
                </form>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Vendedores cadastrados</CardTitle>
                <CardDescription>
                  Gerencie quem pode ser selecionado como responsável pela negociação.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Nome</TableHead>
                      <TableHead>E-mail</TableHead>
                      <TableHead>Ações</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {crmOwners.map((owner) => (
                      <TableRow key={owner.id}>
                        <TableCell className="text-slate-900">{owner.name}</TableCell>
                        <TableCell className="text-slate-600">{owner.email || "-"}</TableCell>
                        <TableCell>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                            onClick={() => {
                              removeOwner(owner.id);
                              toast.success("Vendedor removido.");
                            }}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </div>
        );

      case "companies":
        return (
          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <CardTitle>Empresas cadastradas</CardTitle>
                  <CardDescription>Visualize todas as empresas cadastradas no sistema.</CardDescription>
                </div>
                <Dialog open={showCreateCompany} onOpenChange={setShowCreateCompany}>
                  <DialogTrigger asChild>
                    <Button>
                      <Plus className="mr-2 h-4 w-4" />
                      Nova empresa
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                      <DialogTitle>Criar nova empresa</DialogTitle>
                    </DialogHeader>
                    <CreateCompanyDialog
                      onCompanyCreated={() => {
                        setShowCreateCompany(false);
                        void loadCompanies();
                      }}
                    />
                  </DialogContent>
                </Dialog>
              </div>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Nome</TableHead>
                    <TableHead>CNPJ</TableHead>
                    <TableHead>E-mail</TableHead>
                    <TableHead>Telefone</TableHead>
                    <TableHead>Criado em</TableHead>
                    <TableHead>Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {companies.map((company) => (
                    <TableRow key={company.id}>
                      <TableCell>{company.name}</TableCell>
                      <TableCell>{company.cnpj || "-"}</TableCell>
                      <TableCell>{company.email || "-"}</TableCell>
                      <TableCell>{company.phone || "-"}</TableCell>
                      <TableCell>{new Date(company.created_at).toLocaleDateString("pt-BR")}</TableCell>
                      <TableCell>
                        <Button variant="ghost" size="sm" onClick={() => setEditingCompany(company)}>
                          <Edit className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        );

      case "services":
        return <ServicesManager />;

      case "videos":
        return <TutorialVideosManager />;

      default: {
        const info = sections.find((section) => section.key === activeSection);

        return (
          <Card>
            <CardHeader className="flex flex-col items-center justify-center py-12">
              <Construction className="mb-4 h-12 w-12 text-muted-foreground" />
              <CardTitle>{info?.title}</CardTitle>
              <CardDescription>Em construção. {info?.description}</CardDescription>
            </CardHeader>
          </Card>
        );
      }
    }
  };

  if (!isAdmin) return null;

  const activeSectionData = sections.find((section) => section.key === activeSection);

  return (
    <div className="min-h-screen bg-[hsl(var(--background))] text-foreground">
      <Header />

      <main className="container mx-auto px-4 py-8">
        {activeSection === null ? (
          <>
            <nav className="mb-6 flex items-center gap-1.5 text-sm text-muted-foreground">
              <span>Gleebem</span>
              <ChevronRight className="h-3.5 w-3.5" />
              <span>Hub Gerencial</span>
              <ChevronRight className="h-3.5 w-3.5" />
              <span className="font-medium text-primary">Painel Administrativo</span>
            </nav>

            <h1 className="mb-8 text-[1.75rem] font-medium text-foreground">Painel Administrativo</h1>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {sections.map((section) => {
                const Icon = section.icon;

                return (
                  <button
                    key={section.key}
                    onClick={() => (section.route ? navigate(section.route) : setActiveSection(section.key))}
                    className="group flex flex-col gap-5 rounded-xl border border-border/40 bg-card p-6 text-left shadow-[0_4px_24px_rgba(0,0,0,0.04)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_8px_32px_rgba(0,0,0,0.08)] active:scale-[0.98]"
                  >
                    <div className={`flex h-11 w-11 items-center justify-center rounded-full ${section.iconBg}`}>
                      <Icon className={`h-5 w-5 ${section.iconColor}`} />
                    </div>
                    <div className="flex flex-1 flex-col gap-1.5">
                      <span className="text-[15px] font-semibold text-foreground">{section.title}</span>
                      <span className="text-[13px] leading-relaxed text-muted-foreground">{section.description}</span>
                    </div>
                    <div className="flex justify-end">
                      <span className="text-[13px] font-medium text-primary opacity-0 transition-opacity duration-200 group-hover:opacity-100">
                        Acessar
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </>
        ) : (
          <>
            <div className="mb-6 flex items-center gap-3">
              <Button variant="ghost" size="sm" onClick={() => setActiveSection(null)} className="gap-1.5">
                <ArrowLeft className="h-4 w-4" />
                Voltar
              </Button>
              {activeSectionData && <h1 className="text-xl font-semibold text-foreground">{activeSectionData.title}</h1>}
            </div>

            {renderSectionContent()}
          </>
        )}

        {editingUser && (
          <EditUserDialog
            user={editingUser}
            companies={companies}
            open={Boolean(editingUser)}
            onOpenChange={(open) => !open && setEditingUser(null)}
            onUserUpdated={() => {
              setEditingUser(null);
              void loadUsers();
            }}
          />
        )}

        {editingCompany && (
          <EditCompanyDialog
            company={editingCompany}
            open={Boolean(editingCompany)}
            onOpenChange={(open) => !open && setEditingCompany(null)}
            onCompanyUpdated={() => {
              setEditingCompany(null);
              void loadCompanies();
            }}
          />
        )}
      </main>
    </div>
  );
};

export default Admin;
