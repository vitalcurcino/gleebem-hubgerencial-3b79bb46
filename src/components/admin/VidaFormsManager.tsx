import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Plus, Link2, Copy, Trash2, Edit, ExternalLink, Loader2 } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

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
  
  // Form fields
  const [name, setName] = useState("");
  const [companyId, setCompanyId] = useState<string>("");
  const [welcomeMessage, setWelcomeMessage] = useState("Olá! Vamos cadastrar seus benefícios?");
  const [allowMultiple, setAllowMultiple] = useState(true);
  const [showServices, setShowServices] = useState(true);
  const [actionType, setActionType] = useState("ambos");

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
    // Generate a numeric ID similar to JotForm (9-12 digits)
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
    setEditingForm(null);
  };

  const openCreateDialog = () => {
    resetFormFields();
    setDialogOpen(true);
  };

  const openEditDialog = (form: VidaForm) => {
    setEditingForm(form);
    setName(form.name);
    setCompanyId(form.company_id || "");
    setWelcomeMessage(form.welcome_message || "");
    setAllowMultiple(form.allow_multiple_registrations ?? true);
    setShowServices(form.show_services_selection ?? true);
    setActionType(form.default_action_type || "ambos");
    setDialogOpen(true);
  };

  const handleSave = async () => {
    if (!name.trim()) {
      toast.error("Nome do formulário é obrigatório");
      return;
    }

    setSaving(true);
    try {
      const selectedCompany = companyId && companyId !== "none" ? companies.find(c => c.id === companyId) : null;
      
      const formData = {
        name: name.trim(),
        company_id: selectedCompany?.id || null,
        company_name: selectedCompany?.name || null,
        welcome_message: welcomeMessage.trim(),
        allow_multiple_registrations: allowMultiple,
        show_services_selection: showServices,
        default_action_type: actionType,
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
    } catch (err: any) {
      console.error('Save error:', err);
      toast.error(err.message || "Erro ao salvar");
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

  // Domínio publicado para links profissionais
  const PUBLISHED_DOMAIN = 'https://gleebem-hubgerencial.lovable.app';

  const copyLink = (slug: string) => {
    const url = `${PUBLISHED_DOMAIN}/f/${slug}`;
    navigator.clipboard.writeText(url);
    toast.success("Link copiado!");
  };

  const getFormUrl = (slug: string) => `${PUBLISHED_DOMAIN}/f/${slug}`;

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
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
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>{editingForm ? "Editar Formulário" : "Novo Formulário"}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>Nome do Formulário *</Label>
                <Input
                  placeholder="Ex: Cadastro TopConta Janeiro"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label>Empresa Vinculada</Label>
                <Select value={companyId} onValueChange={setCompanyId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione uma empresa (opcional)" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Nenhuma (genérico)</SelectItem>
                    {companies.map(c => (
                      <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Mensagem de Boas-vindas</Label>
                <Textarea
                  placeholder="Olá! Vamos cadastrar seus benefícios?"
                  value={welcomeMessage}
                  onChange={(e) => setWelcomeMessage(e.target.value)}
                  rows={2}
                />
              </div>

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

              <div className="flex items-center justify-between">
                <Label>Permitir múltiplos cadastros por sessão</Label>
                <Switch checked={allowMultiple} onCheckedChange={setAllowMultiple} />
              </div>

              <div className="flex items-center justify-between">
                <Label>Exibir seleção de serviços</Label>
                <Switch checked={showServices} onCheckedChange={setShowServices} />
              </div>
            </div>

            <div className="flex justify-end gap-2">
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
          {forms.map(form => (
            <Card key={form.id} className={!form.is_active ? "opacity-60" : ""}>
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle className="text-lg">{form.name}</CardTitle>
                    <CardDescription>
                      {form.company_name || "Sem empresa vinculada"}
                    </CardDescription>
                  </div>
                  <Badge variant={form.is_active ? "default" : "secondary"}>
                    {form.is_active ? "Ativo" : "Inativo"}
                  </Badge>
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

                <p className="text-xs text-muted-foreground">
                  Criado em {format(new Date(form.created_at), "dd/MM/yyyy", { locale: ptBR })}
                </p>

                <div className="flex items-center gap-2 pt-2 border-t">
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
          ))}
        </div>
      )}
    </div>
  );
}
