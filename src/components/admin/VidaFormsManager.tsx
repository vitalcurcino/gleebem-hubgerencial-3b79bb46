import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";
import { Plus, Link2, Copy, Trash2, Edit, ExternalLink, Loader2, BarChart2, AlertTriangle, Clock, FlaskConical, Building2 } from "lucide-react";
import { format, formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";
import { FormRegistrationsSheet } from "./FormRegistrationsSheet";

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

interface VidaForm {
  id: string;
  slug: string;
  name: string;
  company_id: string | null;
  company_name: string | null;
  welcome_message: string | null;
  allow_multiple_registrations: boolean | null;
  show_services_selection: boolean | null;
  default_action_type: string | null;
  is_active: boolean | null;
  expires_at: string | null;
  created_at: string;
}

interface Company {
  id: string;
  name: string;
}

export function VidaFormsManager() {
  const [forms, setForms] = useState<VidaForm[]>([]);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingForm, setEditingForm] = useState<VidaForm | null>(null);
  const [saving, setSaving] = useState(false);
  const [reportForm, setReportForm] = useState<VidaForm | null>(null);
  const [reportSheetOpen, setReportSheetOpen] = useState(false);

  // Form fields
  const [name, setName] = useState("");
  const [companyId, setCompanyId] = useState<string>("");
  const [welcomeMessage, setWelcomeMessage] = useState("Olá! Vamos cadastrar seus benefícios?");
  const [allowMultiple, setAllowMultiple] = useState(true);
  const [showServices, setShowServices] = useState(true);
  const [actionType, setActionType] = useState("ambos");
  const [validityDays, setValidityDays] = useState<string>("");
  const [selectedServices, setSelectedServices] = useState<string[]>([]);
  const [isTestForm, setIsTestForm] = useState(false);
  const [newCompanyDialogOpen, setNewCompanyDialogOpen] = useState(false);
  const [newCompanyName, setNewCompanyName] = useState("");
  const [newCompanyCnpj, setNewCompanyCnpj] = useState("");
  const [newCompanyEmail, setNewCompanyEmail] = useState("");
  const [newCompanyPhone, setNewCompanyPhone] = useState("");
  const [newCompanyServices, setNewCompanyServices] = useState<Record<string, boolean>>({
    services_telemedicina_basica: false,
    services_telemedicina_intermediaria: false,
    services_telemedicina_premium: false,
    services_rede_saude_familiar: false,
    services_seguro_ap: false,
    services_seguro_plano_funeral: false,
    services_plano_odontologico: false,
    services_checkup_medico_anual: false,
  });
  const [creatingCompany, setCreatingCompany] = useState(false);

  const SERVICE_FLAGS = [
    { key: 'services_telemedicina_basica', label: 'Telemedicina Básica' },
    { key: 'services_telemedicina_intermediaria', label: 'Telemedicina Intermediária' },
    { key: 'services_telemedicina_premium', label: 'Telemedicina Premium' },
    { key: 'services_rede_saude_familiar', label: 'Rede Saúde Familiar' },
    { key: 'services_seguro_ap', label: 'Seguro AP' },
    { key: 'services_seguro_plano_funeral', label: 'Seguro Plano Funeral' },
    { key: 'services_plano_odontologico', label: 'Plano Odontológico' },
    { key: 'services_checkup_medico_anual', label: 'Checkup Médico Anual' },
  ];

  const resetNewCompanyForm = () => {
    setNewCompanyName("");
    setNewCompanyCnpj("");
    setNewCompanyEmail("");
    setNewCompanyPhone("");
    setNewCompanyServices({
      services_telemedicina_basica: false,
      services_telemedicina_intermediaria: false,
      services_telemedicina_premium: false,
      services_rede_saude_familiar: false,
      services_seguro_ap: false,
      services_seguro_plano_funeral: false,
      services_plano_odontologico: false,
      services_checkup_medico_anual: false,
    });
  };

  const formatCNPJ = (value: string) => {
    const digits = value.replace(/\D/g, '');
    return digits
      .replace(/(\d{2})(\d)/, '$1.$2')
      .replace(/(\d{3})(\d)/, '$1.$2')
      .replace(/(\d{3})(\d)/, '$1/$2')
      .replace(/(\d{4})(\d)/, '$1-$2')
      .slice(0, 18);
  };

  const formatPhone = (value: string) => {
    const digits = value.replace(/\D/g, '');
    if (digits.length <= 2) return digits.length ? `(${digits}` : '';
    if (digits.length <= 7) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7, 11)}`;
  };

  const handleQuickCreateCompany = async () => {
    if (!newCompanyName.trim()) {
      toast.error("Nome da empresa é obrigatório");
      return;
    }
    setCreatingCompany(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { toast.error("Não autenticado"); return; }

      const { data, error } = await supabase
        .from('companies')
        .insert({
          name: newCompanyName.trim(),
          cnpj: newCompanyCnpj.trim() || null,
          email: newCompanyEmail.trim() || null,
          phone: newCompanyPhone.trim() || null,
          user_id: user.id,
          ...newCompanyServices,
        })
        .select('id, name')
        .single();

      if (error) throw error;

      setCompanies(prev => [...prev, data].sort((a, b) => a.name.localeCompare(b.name)));
      setCompanyId(data.id);
      setNewCompanyDialogOpen(false);
      resetNewCompanyForm();
      toast.success(`Empresa "${data.name}" criada!`);
    } catch (err: any) {
      console.error(err);
      toast.error(err.message || "Erro ao criar empresa");
    } finally {
      setCreatingCompany(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [formsRes, companiesRes] = await Promise.all([
        supabase.from('vida_forms').select('*').order('created_at', { ascending: false }),
        supabase.from('companies').select('id, name').order('name')
      ]);

      if (formsRes.data) setForms(formsRes.data);
      if (companiesRes.data) setCompanies(companiesRes.data);
    } catch (err) {
      console.error('Load error:', err);
      toast.error("Erro ao carregar dados");
    } finally {
      setLoading(false);
    }
  };

  const generateSlug = () => {
    const timestamp = Date.now().toString().slice(-6);
    const random = Math.floor(Math.random() * 1000000).toString().padStart(6, '0');
    return timestamp + random;
  };

  const resetFormFields = () => {
    setName("");
    setCompanyId("");
    setWelcomeMessage("Olá! Vamos cadastrar seus benefícios?");
    setAllowMultiple(true);
    setShowServices(true);
    setActionType("ambos");
    setValidityDays("");
    setSelectedServices([]);
    setIsTestForm(false);
    setEditingForm(null);
  };

  const openCreateDialog = () => {
    resetFormFields();
    setDialogOpen(true);
  };

  const openEditDialog = (form: VidaForm) => {
    setEditingForm(form);
    setName(form.name);
    setCompanyId(form.company_id || "none");
    setWelcomeMessage(form.welcome_message || "");
    setAllowMultiple(form.allow_multiple_registrations ?? true);
    setShowServices(form.show_services_selection ?? true);
    setActionType(form.default_action_type || "ambos");
    setValidityDays("");
    // Load preset_services if form has them
    const preset = (form as any).preset_services;
    setSelectedServices(Array.isArray(preset) ? preset : []);
    // Pre-fill isTestForm if form has an expiry
    setIsTestForm(!!form.expires_at);
    setDialogOpen(true);
  };

  const handleSave = async () => {
    if (!name.trim()) {
      toast.error("Nome do formulário é obrigatório");
      return;
    }
    if (isTestForm && (!validityDays || parseInt(validityDays) < 1)) {
      if (!editingForm?.expires_at) {
        toast.error("Defina o prazo de vigência para formulários de teste");
        return;
      }
    }

    setSaving(true);
    try {
      const selectedCompany = companyId && companyId !== "none" ? companies.find(c => c.id === companyId) : null;
      const noCompany = !companyId || companyId === "none";

      const expiresAt = isTestForm
        ? (validityDays && validityDays.trim() !== ""
            ? new Date(Date.now() + parseInt(validityDays) * 24 * 60 * 60 * 1000).toISOString()
            : editingForm?.expires_at ?? null)
        : null;

      const formData = {
        name: name.trim(),
        company_id: selectedCompany?.id || null,
        company_name: selectedCompany?.name || null,
        welcome_message: welcomeMessage.trim(),
        allow_multiple_registrations: allowMultiple,
        show_services_selection: showServices,
        default_action_type: actionType,
        expires_at: expiresAt,
        preset_services: noCompany ? selectedServices : [],
      };

      if (editingForm) {
        const { error } = await supabase
          .from('vida_forms')
          .update(formData)
          .eq('id', editingForm.id);

        if (error) throw error;
        toast.success("Formulário atualizado!");
      } else {
        const { error } = await supabase
          .from('vida_forms')
          .insert({
            ...formData,
            slug: generateSlug(),
          });

        if (error) throw error;
        toast.success("Formulário criado!");
      }

      setDialogOpen(false);
      resetFormFields();
      loadData();
    } catch (err: unknown) {
      console.error('Save error:', err);
      toast.error((err as Error).message || "Erro ao salvar");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (form: VidaForm) => {
    try {
      const { error } = await supabase
        .from('vida_forms')
        .update({ is_active: !form.is_active })
        .eq('id', form.id);

      if (error) throw error;
      toast.success(form.is_active ? "Formulário desativado" : "Formulário ativado");
      loadData();
    } catch (err) {
      toast.error("Erro ao atualizar status");
    }
  };

  const handleDelete = async (form: VidaForm) => {
    if (!confirm(`Deletar o formulário "${form.name}"?`)) return;

    try {
      const { error } = await supabase
        .from('vida_forms')
        .delete()
        .eq('id', form.id);

      if (error) throw error;
      toast.success("Formulário deletado");
      loadData();
    } catch (err) {
      toast.error("Erro ao deletar");
    }
  };

  const handleOpenReport = (form: VidaForm) => {
    setReportForm(form);
    setReportSheetOpen(true);
  };

  const PUBLISHED_DOMAIN = 'https://gleebem-hubgerencial.lovable.app';

  const copyLink = (slug: string) => {
    const url = `${PUBLISHED_DOMAIN}/f/${slug}`;
    navigator.clipboard.writeText(url);
    toast.success("Link copiado!");
  };

  const getFormUrl = (slug: string) => `${PUBLISHED_DOMAIN}/f/${slug}`;

  // Expiry alerts
  const now = new Date();
  const threeDaysLater = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000);
  const expiredForms = forms.filter(f =>
    f.is_active && f.expires_at && new Date(f.expires_at) < now
  );
  const expiringSoonForms = forms.filter(f =>
    f.is_active && f.expires_at &&
    new Date(f.expires_at) > now &&
    new Date(f.expires_at) < threeDaysLater
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Expiry Alerts */}
      {expiredForms.length > 0 && (
        <Alert className="border-destructive/50 bg-destructive/5">
          <AlertTriangle className="h-4 w-4 text-destructive" />
          <AlertDescription>
            <p className="font-semibold text-destructive mb-2">
              {expiredForms.length} formulário(s) expirado(s) — ainda ativo(s)
            </p>
            <div className="space-y-1">
              {expiredForms.map(f => (
                <div key={f.id} className="flex items-center justify-between">
                  <span className="text-sm">
                    <strong>{f.name}</strong> — expirou {formatDistanceToNow(new Date(f.expires_at!), { locale: ptBR, addSuffix: true })}
                  </span>
                  <Button
                    size="sm"
                    variant="destructive"
                    className="h-6 text-xs px-2"
                    onClick={() => handleToggleActive(f)}
                  >
                    Inativar
                  </Button>
                </div>
              ))}
            </div>
          </AlertDescription>
        </Alert>
      )}

      {expiringSoonForms.length > 0 && (
        <Alert>
          <Clock className="h-4 w-4" />
          <AlertDescription>
            <p className="font-semibold mb-1">
              {expiringSoonForms.length} formulário(s) vence(m) em breve
            </p>
            {expiringSoonForms.map(f => (
              <p key={f.id} className="text-sm">
                <strong>{f.name}</strong> — vence {formatDistanceToNow(new Date(f.expires_at!), { locale: ptBR, addSuffix: true })}
              </p>
            ))}
          </AlertDescription>
        </Alert>
      )}

      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Formulários de Cadastro</h2>
          <p className="text-muted-foreground">Crie links de cadastro para enviar às empresas</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={openCreateDialog}>
              <Plus className="h-4 w-4 mr-2" />
              Novo Formulário
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{editingForm ? "Editar Formulário" : "Novo Formulário"}</DialogTitle>
            </DialogHeader>
            <div className="space-y-5 py-2">

              {/* Nome */}
              <div className="space-y-2">
                <Label>Nome do Formulário *</Label>
                <Input
                  placeholder="Ex: Cadastro TopConta Janeiro"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>

              <Separator />
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Configurações</p>

              {/* Empresa */}
              <div className="space-y-2">
                <Label>Empresa Vinculada</Label>
                <div className="flex gap-2">
                  <Select value={companyId || "none"} onValueChange={setCompanyId}>
                    <SelectTrigger className="flex-1">
                      <SelectValue placeholder="Selecione uma empresa (opcional)" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">Nenhuma (genérico / teste)</SelectItem>
                      {companies.map(c => (
                        <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Dialog open={newCompanyDialogOpen} onOpenChange={setNewCompanyDialogOpen}>
                    <DialogTrigger asChild>
                      <Button type="button" variant="outline" size="icon" title="Criar nova empresa">
                        <Building2 className="h-4 w-4" />
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-md max-h-[85vh] overflow-y-auto">
                      <DialogHeader>
                        <DialogTitle>Nova Empresa</DialogTitle>
                      </DialogHeader>
                      <div className="space-y-4">
                        <div className="space-y-1">
                          <Label>Nome da Empresa *</Label>
                          <Input
                            placeholder="Ex: Empresa ABC"
                            value={newCompanyName}
                            onChange={(e) => setNewCompanyName(e.target.value)}
                          />
                        </div>
                        <div className="space-y-1">
                          <Label>CNPJ</Label>
                          <Input
                            placeholder="00.000.000/0000-00"
                            value={newCompanyCnpj}
                            onChange={(e) => setNewCompanyCnpj(formatCNPJ(e.target.value))}
                          />
                        </div>
                        <div className="space-y-1">
                          <Label>E-mail</Label>
                          <Input
                            type="email"
                            placeholder="contato@empresa.com"
                            value={newCompanyEmail}
                            onChange={(e) => setNewCompanyEmail(e.target.value)}
                          />
                        </div>
                        <div className="space-y-1">
                          <Label>Telefone</Label>
                          <Input
                            placeholder="(11) 98765-4321"
                            value={newCompanyPhone}
                            onChange={(e) => setNewCompanyPhone(formatPhone(e.target.value))}
                          />
                        </div>
                        <div className="space-y-2">
                          <Label>Serviços Contratados</Label>
                          <div className="space-y-2 border rounded-lg p-3">
                            {SERVICE_FLAGS.map(s => (
                              <div key={s.key} className="flex items-center gap-2">
                                <Checkbox
                                  id={`new-co-${s.key}`}
                                  checked={newCompanyServices[s.key]}
                                  onCheckedChange={(checked) =>
                                    setNewCompanyServices(prev => ({ ...prev, [s.key]: !!checked }))
                                  }
                                />
                                <label htmlFor={`new-co-${s.key}`} className="text-sm cursor-pointer">{s.label}</label>
                              </div>
                            ))}
                          </div>
                        </div>
                        <div className="flex gap-2 pt-2">
                          <Button
                            variant="outline"
                            className="flex-1"
                            onClick={() => { setNewCompanyDialogOpen(false); resetNewCompanyForm(); }}
                          >
                            Cancelar
                          </Button>
                          <Button
                            className="flex-1"
                            onClick={handleQuickCreateCompany}
                            disabled={creatingCompany || !newCompanyName.trim()}
                          >
                            {creatingCompany ? "Criando..." : "Criar Empresa"}
                          </Button>
                        </div>
                      </div>
                    </DialogContent>
                  </Dialog>
                </div>
              </div>

              {/* Serviços — só aparece quando sem empresa */}
              {(!companyId || companyId === "none") && (
                <div className="space-y-2">
                  <Label>Serviços disponíveis neste link</Label>
                  <p className="text-xs text-muted-foreground">
                    Como não há empresa vinculada, selecione quais serviços serão exibidos no formulário
                  </p>
                  <div className="grid grid-cols-2 gap-2 p-3 rounded-lg border bg-muted/30">
                    {AVAILABLE_SERVICES.map(s => (
                      <div key={s.key} className="flex items-center gap-2">
                        <Checkbox
                          id={`svc-${s.key}`}
                          checked={selectedServices.includes(s.key)}
                          onCheckedChange={(checked) => {
                            if (checked) setSelectedServices(prev => [...prev, s.key]);
                            else setSelectedServices(prev => prev.filter(k => k !== s.key));
                          }}
                        />
                        <label htmlFor={`svc-${s.key}`} className="text-sm cursor-pointer">{s.label}</label>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Mensagem de boas-vindas */}
              <div className="space-y-2">
                <Label>Mensagem de Boas-vindas</Label>
                <Textarea
                  placeholder="Olá! Vamos cadastrar seus benefícios?"
                  value={welcomeMessage}
                  onChange={(e) => setWelcomeMessage(e.target.value)}
                  rows={2}
                />
              </div>

              {/* Tipo de Ação */}
              <div className="space-y-2">
                <Label>Tipo de Ação</Label>
                <Select value={actionType} onValueChange={setActionType}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ambos">Cadastro ou Cancelamento</SelectItem>
                    <SelectItem value="cadastro">Apenas Cadastro</SelectItem>
                    <SelectItem value="cancelamento">Apenas Cancelamento</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <Separator />
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Configurações avançadas</p>

              {/* Card de formulário de teste */}
              <div className="rounded-lg border-2 border-dashed border-muted p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <FlaskConical className="h-4 w-4 text-muted-foreground" />
                    <Label className="cursor-pointer">É um formulário de teste?</Label>
                  </div>
                  <Switch checked={isTestForm} onCheckedChange={setIsTestForm} />
                </div>

                {isTestForm && (
                  <div className="space-y-2 pt-2 border-t">
                    <Label>Prazo de Vigência (dias) *</Label>
                    <Input
                      type="number"
                      min="1"
                      placeholder="Ex: 30"
                      value={validityDays}
                      onChange={(e) => setValidityDays(e.target.value)}
                    />
                    {validityDays && parseInt(validityDays) > 0 && (
                      <p className="text-xs text-muted-foreground">
                        Expira em: {format(new Date(Date.now() + parseInt(validityDays) * 24 * 60 * 60 * 1000), "dd/MM/yyyy", { locale: ptBR })}
                      </p>
                    )}
                    {!validityDays && editingForm?.expires_at && (
                      <p className="text-xs text-muted-foreground">
                        Expiração atual: {format(new Date(editingForm.expires_at), "dd/MM/yyyy", { locale: ptBR })}. Preencha para redefini-la.
                      </p>
                    )}
                  </div>
                )}
              </div>

              {/* Toggles */}
              <div className="flex items-center justify-between">
                <Label>Permitir múltiplos cadastros por sessão</Label>
                <Switch checked={allowMultiple} onCheckedChange={setAllowMultiple} />
              </div>

              <div className="flex items-center justify-between">
                <Label>Exibir seleção de serviços</Label>
                <Switch checked={showServices} onCheckedChange={setShowServices} />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancelar</Button>
              <Button onClick={handleSave} disabled={saving}>
                {saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                {editingForm ? "Salvar" : "Criar Formulário"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {forms.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Link2 className="h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-muted-foreground">Nenhum formulário criado ainda</p>
            <Button className="mt-4" onClick={openCreateDialog}>
              <Plus className="h-4 w-4 mr-2" />
              Criar Primeiro Formulário
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {forms.map(form => {
            const isExpired = form.expires_at && new Date(form.expires_at) < now;
            const isExpiringSoon = !isExpired && form.expires_at && new Date(form.expires_at) < threeDaysLater;

            return (
              <Card key={form.id} className={!form.is_active ? "opacity-60" : ""}>
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <CardTitle className="text-lg">{form.name}</CardTitle>
                      <CardDescription>
                        {form.company_name || "Formulário genérico / teste"}
                      </CardDescription>
                    </div>
                    <div className="flex flex-col gap-1 items-end">
                      <Badge variant={form.is_active ? "default" : "secondary"}>
                        {form.is_active ? "Ativo" : "Inativo"}
                      </Badge>
                      {isExpired && (
                        <Badge variant="destructive" className="text-xs">Expirado</Badge>
                      )}
                      {isExpiringSoon && (
                        <Badge variant="secondary" className="text-xs">Vence em breve</Badge>
                      )}
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-center gap-2 p-2 bg-muted rounded-md">
                    <code className="text-xs flex-1 truncate">/f/{form.slug}</code>
                    <Button size="icon" variant="ghost" className="h-6 w-6" onClick={() => copyLink(form.slug)}>
                      <Copy className="h-3 w-3" />
                    </Button>
                    <Button size="icon" variant="ghost" className="h-6 w-6" asChild>
                      <a href={getFormUrl(form.slug)} target="_blank" rel="noopener noreferrer">
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </Button>
                  </div>

                  <div className="text-xs text-muted-foreground space-y-0.5">
                    <p>Criado em {format(new Date(form.created_at), "dd/MM/yyyy", { locale: ptBR })}</p>
                    {form.expires_at && (
                      <p className={isExpired ? "text-destructive font-medium" : isExpiringSoon ? "text-muted-foreground font-medium" : ""}>
                        {isExpired ? "⚠ Expirou" : "Expira"} em {format(new Date(form.expires_at), "dd/MM/yyyy", { locale: ptBR })}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t">
                    <Button size="sm" variant="outline" onClick={() => handleOpenReport(form)}>
                      <BarChart2 className="h-3 w-3 mr-1" />
                      Relatório
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => openEditDialog(form)}>
                      <Edit className="h-3 w-3 mr-1" />
                      Editar
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => handleToggleActive(form)}>
                      {form.is_active ? "Desativar" : "Ativar"}
                    </Button>
                    <Button size="sm" variant="ghost" className="text-destructive ml-auto" onClick={() => handleDelete(form)}>
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <FormRegistrationsSheet
        form={reportForm}
        open={reportSheetOpen}
        onOpenChange={setReportSheetOpen}
      />
    </div>
  );
}
