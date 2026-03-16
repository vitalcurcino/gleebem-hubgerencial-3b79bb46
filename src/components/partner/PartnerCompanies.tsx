import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Plus, Building2, Link2, Pencil, Copy, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

const PROD_URL = "https://hub-gerencial.gleebem.com.br";

const AVAILABLE_SERVICES = [
  { key: 'Telemedicina Básica', label: 'Telemedicina Básica' },
  { key: 'Telemedicina Intermediária', label: 'Telemedicina Intermediária' },
  { key: 'Telemedicina Premium', label: 'Telemedicina Premium' },
  { key: 'Rede Saúde Familiar', label: 'Rede Saúde Familiar' },
  { key: 'Seguro AP', label: 'Seguro AP' },
  { key: 'Plano Funeral', label: 'Plano Funeral' },
  { key: 'Plano Odontológico', label: 'Plano Odontológico' },
  { key: 'Checkup Médico Anual', label: 'Checkup Médico Anual' },
];

type PartnerCompany = {
  id: string;
  name: string;
  cnpj: string | null;
  contact_name: string | null;
  contact_email: string | null;
  contact_phone: string | null;
  is_active: boolean;
  created_at: string;
  services: string[] | null;
};

type PartnerForm = {
  id: string;
  slug: string;
  name: string;
  is_active: boolean | null;
  partner_company_id: string | null;
};

const defaultForm = {
  name: "",
  cnpj: "",
  contact_name: "",
  contact_email: "",
  contact_phone: "",
  services: [] as string[],
};

export function PartnerCompanies({ userId, userIds }: { userId: string; userIds?: string[] }) {
  const effectiveIds = userIds || [userId];
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingCompany, setEditingCompany] = useState<PartnerCompany | null>(null);
  const [formData, setFormData] = useState(defaultForm);
  const [generatingLinkFor, setGeneratingLinkFor] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const { data: companies, isLoading } = useQuery({
    queryKey: ["partner-companies", ...effectiveIds],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("partner_companies")
        .select("*")
        .in("partner_user_id", effectiveIds)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data.map(c => ({
        ...c,
        services: Array.isArray(c.services) ? c.services as string[] : [],
      })) as PartnerCompany[];
    },
  });

  const { data: forms } = useQuery({
    queryKey: ["partner-forms-by-company", ...effectiveIds],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("partner_forms")
        .select("id, slug, name, is_active, partner_company_id")
        .in("partner_user_id", effectiveIds);
      if (error) throw error;
      return data as PartnerForm[];
    },
  });

  const saveMutation = useMutation({
    mutationFn: async (data: typeof defaultForm) => {
      const payload = {
        name: data.name,
        cnpj: data.cnpj || null,
        contact_name: data.contact_name || null,
        contact_email: data.contact_email || null,
        contact_phone: data.contact_phone || null,
        services: data.services,
      };
      if (editingCompany) {
        const { error } = await supabase
          .from("partner_companies")
          .update({ ...payload, updated_at: new Date().toISOString() })
          .eq("id", editingCompany.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("partner_companies")
          .insert({ ...payload, partner_user_id: userId });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["partner-companies"] });
      toast.success(editingCompany ? "Empresa atualizada!" : "Empresa cadastrada!");
      setDialogOpen(false);
      setFormData(defaultForm);
      setEditingCompany(null);
    },
    onError: (e: any) => toast.error(e.message || "Erro ao salvar empresa"),
  });

  const generateLinkMutation = useMutation({
    mutationFn: async (company: PartnerCompany) => {
      setGeneratingLinkFor(company.id);
      const slug = Math.random().toString(36).substring(2, 10);
      const { data, error } = await supabase
        .from("partner_forms")
        .insert({
          partner_user_id: userId,
          partner_company_id: company.id,
          slug,
          name: `Cadastro - ${company.name}`,
          welcome_message: `Olá! Bem-vindo ao cadastro de benefícios de ${company.name}.`,
          preset_services: company.services || [],
          show_services_selection: (company.services || []).length === 0,
        })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["partner-forms-by-company"] });
      const link = `${PROD_URL}/pf/${data.slug}`;
      navigator.clipboard.writeText(link);
      toast.success("Link gerado e copiado!");
      setGeneratingLinkFor(null);
    },
    onError: (e: any) => {
      toast.error(e.message || "Erro ao gerar link");
      setGeneratingLinkFor(null);
    },
  });

  const openEdit = (company: PartnerCompany) => {
    setEditingCompany(company);
    setFormData({
      name: company.name,
      cnpj: company.cnpj || "",
      contact_name: company.contact_name || "",
      contact_email: company.contact_email || "",
      contact_phone: company.contact_phone || "",
      services: company.services || [],
    });
    setDialogOpen(true);
  };

  const copyLink = (slug: string, id: string) => {
    navigator.clipboard.writeText(`${PROD_URL}/pf/${slug}`);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
    toast.success("Link copiado!");
  };

  const getCompanyForms = (companyId: string) =>
    forms?.filter(f => f.partner_company_id === companyId && f.is_active) || [];

  const toggleService = (serviceKey: string) => {
    setFormData(prev => ({
      ...prev,
      services: prev.services.includes(serviceKey)
        ? prev.services.filter(s => s !== serviceKey)
        : [...prev.services, serviceKey],
    }));
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold">Minhas Empresas</h2>
          <p className="text-sm text-muted-foreground">
            Gerencie as empresas clientes e gere links de cadastro
          </p>
        </div>
        <Button onClick={() => { setEditingCompany(null); setFormData(defaultForm); setDialogOpen(true); }}>
          <Plus className="h-4 w-4 mr-2" />
          Nova Empresa
        </Button>
      </div>

      {isLoading ? (
        <div className="text-center py-12 text-muted-foreground">Carregando...</div>
      ) : !companies?.length ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <Building2 className="h-12 w-12 text-muted-foreground/30 mb-4" />
            <p className="text-muted-foreground">Nenhuma empresa cadastrada ainda.</p>
            <p className="text-sm text-muted-foreground mt-1">
              Clique em "Nova Empresa" para começar.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Empresa</TableHead>
                <TableHead className="hidden md:table-cell">Contato</TableHead>
                <TableHead className="hidden lg:table-cell">Serviços</TableHead>
                <TableHead>Links Ativos</TableHead>
                <TableHead className="text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {companies.map((company) => {
                const companyForms = getCompanyForms(company.id);
                return (
                  <TableRow key={company.id}>
                    <TableCell>
                      <div>
                        <p className="font-medium">{company.name}</p>
                        {company.cnpj && (
                          <p className="text-xs text-muted-foreground">{company.cnpj}</p>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="hidden md:table-cell">
                      <div className="text-sm">
                        <p>{company.contact_name || "-"}</p>
                        <p className="text-muted-foreground">{company.contact_email || ""}</p>
                      </div>
                    </TableCell>
                    <TableCell className="hidden lg:table-cell">
                      <div className="flex flex-wrap gap-1">
                        {(company.services || []).length === 0 ? (
                          <span className="text-xs text-muted-foreground">Todos</span>
                        ) : (
                          (company.services || []).slice(0, 2).map(s => (
                            <Badge key={s} variant="secondary" className="text-xs">
                              {s}
                            </Badge>
                          ))
                        )}
                        {(company.services || []).length > 2 && (
                          <Badge variant="outline" className="text-xs">
                            +{(company.services || []).length - 2}
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="space-y-1">
                        {companyForms.length === 0 ? (
                          <span className="text-xs text-muted-foreground">Nenhum link</span>
                        ) : (
                          companyForms.map((form) => (
                            <div key={form.id} className="flex items-center gap-1">
                              <Badge variant="secondary" className="text-xs font-mono">
                                /pf/{form.slug}
                              </Badge>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-5 w-5"
                                onClick={() => copyLink(form.slug, form.id)}
                              >
                                {copiedId === form.id ? (
                                  <CheckCircle2 className="h-3 w-3 text-blue-500" />
                                ) : (
                                  <Copy className="h-3 w-3" />
                                )}
                              </Button>
                            </div>
                          ))
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => openEdit(company)}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => generateLinkMutation.mutate(company)}
                          disabled={generateLinkMutation.isPending && generatingLinkFor === company.id}
                        >
                          <Link2 className="h-3.5 w-3.5 mr-1" />
                          Novo Link
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingCompany ? "Editar Empresa" : "Nova Empresa Cliente"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Nome da Empresa *</Label>
              <Input
                value={formData.name}
                onChange={(e) => setFormData(p => ({ ...p, name: e.target.value }))}
                placeholder="Nome da empresa"
              />
            </div>
            <div className="space-y-2">
              <Label>CNPJ</Label>
              <Input
                value={formData.cnpj}
                onChange={(e) => setFormData(p => ({ ...p, cnpj: e.target.value }))}
                placeholder="00.000.000/0000-00"
              />
            </div>
            <div className="space-y-2">
              <Label>Nome do Contato</Label>
              <Input
                value={formData.contact_name}
                onChange={(e) => setFormData(p => ({ ...p, contact_name: e.target.value }))}
                placeholder="Nome do responsável"
              />
            </div>
            <div className="space-y-2">
              <Label>Email do Contato</Label>
              <Input
                type="email"
                value={formData.contact_email}
                onChange={(e) => setFormData(p => ({ ...p, contact_email: e.target.value }))}
                placeholder="contato@empresa.com"
              />
            </div>
            <div className="space-y-2">
              <Label>Telefone</Label>
              <Input
                value={formData.contact_phone}
                onChange={(e) => setFormData(p => ({ ...p, contact_phone: e.target.value }))}
                placeholder="(00) 00000-0000"
              />
            </div>

            {/* Serviços */}
            <div className="space-y-3">
              <div>
                <Label>Serviços Contratados</Label>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Selecione os serviços disponíveis para esta empresa. Se nenhum for selecionado, todos serão exibidos.
                </p>
              </div>
              <div className="grid grid-cols-1 gap-2 p-3 rounded-lg border bg-muted/30">
                {AVAILABLE_SERVICES.map((service) => (
                  <div key={service.key} className="flex items-center gap-2">
                    <Checkbox
                      id={`service-${service.key}`}
                      checked={formData.services.includes(service.key)}
                      onCheckedChange={() => toggleService(service.key)}
                    />
                    <label
                      htmlFor={`service-${service.key}`}
                      className="text-sm cursor-pointer"
                    >
                      {service.label}
                    </label>
                  </div>
                ))}
              </div>
              {formData.services.length > 0 && (
                <p className="text-xs text-primary font-medium">
                  {formData.services.length} serviço(s) selecionado(s)
                </p>
              )}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancelar</Button>
            <Button
              onClick={() => saveMutation.mutate(formData)}
              disabled={!formData.name || saveMutation.isPending}
            >
              {saveMutation.isPending ? "Salvando..." : "Salvar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
