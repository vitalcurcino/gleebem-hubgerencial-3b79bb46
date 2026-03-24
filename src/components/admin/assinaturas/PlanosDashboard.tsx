import { useState, useEffect } from 'react';
import { supabase } from '../../../integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from "../../ui/card";
import { Button } from "../../ui/button";
import { Input } from "../../ui/input";
import { Label } from "../../ui/label";
import { Textarea } from "../../ui/textarea";
import { Switch } from "../../ui/switch";
import { Checkbox } from "../../ui/checkbox";
import { Badge } from "../../ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../../ui/select";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription,
} from "../../ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "../../ui/alert-dialog";
import { toast } from 'sonner';
import { Plus, Check, X, Pencil } from 'lucide-react';

interface Plan {
  id: string;
  name: string;
  code: string;
  description: string | null;
  price_holder: number;
  price_dependent: number;
  max_dependents: number;
  max_consultations: number | null;
  benefits: string[];
  is_active: boolean;
  is_featured: boolean;
  display_order: number;
  highlight_color: string | null;
  created_at: string;
  updated_at: string;
}

const STANDARD_BENEFITS = [
  'ClÃƒÂ­nico Geral',
  'Especialistas',
  'SaÃƒÂºde Mental',
  'Receitas Digitais',
  'Atestados Digitais',
  'Chat com MÃƒÂ©dico',
  'Check-up Anual',
];

const emptyForm = {
  name: '',
  code: '',
  description: '',
  is_active: true,
  price_holder: '',
  price_dependent: '',
  max_dependents: '',
  max_consultations: '',
  unlimited_consultations: false,
  benefits: [] as string[],
  is_featured: false,
  highlight_color: 'blue',
  display_order: '',
  custom_benefits: [] as string[],
};

type FormState = typeof emptyForm;

const PlanosDashboard = () => {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [loading, setLoading] = useState(true);

  // Dialog
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Plan | null>(null);
  const [form, setForm] = useState<FormState>({ ...emptyForm });
  const [saving, setSaving] = useState(false);
  const [newBenefit, setNewBenefit] = useState('');
  const [addingBenefit, setAddingBenefit] = useState(false);

  // Alert dialogs
  const [deactivatePlan, setDeactivatePlan] = useState<Plan | null>(null);
  const [deletePlan, setDeletePlan] = useState<Plan | null>(null);

  const fetchPlans = async () => {
    const { data, error } = await supabase
      .from('subscription_plans')
      .select('*')
      .order('is_active', { ascending: false })
      .order('display_order', { ascending: true });
    if (error) {
      toast.error('Erro ao carregar planos');
    } else {
      setPlans((data || []).map((p: any) => ({
        ...p,
        benefits: Array.isArray(p.benefits) ? p.benefits : [],
      })));
    }
    setLoading(false);
  };

  useEffect(() => { fetchPlans(); }, []);

  const openCreate = () => {
    setEditing(null);
    setForm({ ...emptyForm, display_order: String(plans.length + 1) });
    setDialogOpen(true);
  };

  const openEdit = (plan: Plan) => {
    const standardBens = plan.benefits.filter(b => STANDARD_BENEFITS.includes(b));
    const customBens = plan.benefits.filter(b => !STANDARD_BENEFITS.includes(b));
    setEditing(plan);
    setForm({
      name: plan.name,
      code: plan.code,
      description: plan.description || '',
      is_active: plan.is_active,
      price_holder: String(plan.price_holder),
      price_dependent: String(plan.price_dependent),
      max_dependents: String(plan.max_dependents),
      max_consultations: plan.max_consultations != null ? String(plan.max_consultations) : '',
      unlimited_consultations: plan.max_consultations == null,
      benefits: standardBens,
      is_featured: plan.is_featured,
      highlight_color: plan.highlight_color || 'blue',
      display_order: String(plan.display_order),
      custom_benefits: customBens,
    });
    setDialogOpen(true);
  };

  const handleSave = async () => {
    if (!form.name.trim() || !form.code.trim()) {
      toast.error('Nome e cÃƒÂ³digo sÃƒÂ£o obrigatÃƒÂ³rios');
      return;
    }
    if (!form.price_holder || !form.price_dependent) {
      toast.error('PreÃƒÂ§os sÃƒÂ£o obrigatÃƒÂ³rios');
      return;
    }

    setSaving(true);

    const allBenefits = [...form.benefits, ...form.custom_benefits];

    // If marking as featured, unset others first
    if (form.is_featured) {
      await supabase
        .from('subscription_plans')
        .update({ is_featured: false } as any)
        .eq('is_featured', true);
    }

    const payload = {
      name: form.name.trim(),
      code: form.code.trim().toLowerCase().replace(/[^a-z0-9-]/g, ''),
      description: form.description.trim() || null,
      is_active: form.is_active,
      price_holder: parseFloat(form.price_holder),
      price_dependent: parseFloat(form.price_dependent),
      max_dependents: parseInt(form.max_dependents) || 0,
      max_consultations: form.unlimited_consultations ? null : (parseInt(form.max_consultations) || 0),
      benefits: allBenefits,
      is_featured: form.is_featured,
      highlight_color: form.highlight_color || null,
      display_order: parseInt(form.display_order) || 0,
    };

    let error;
    if (editing) {
      const { code, ...updatePayload } = payload;
      ({ error } = await supabase
        .from('subscription_plans')
        .update(updatePayload as any)
        .eq('id', editing.id));
    } else {
      ({ error } = await supabase
        .from('subscription_plans')
        .insert(payload as any));
    }

    setSaving(false);
    if (error) {
      toast.error(error.message);
    } else {
      toast.success(editing ? 'Plano atualizado!' : 'Plano criado!');
      setDialogOpen(false);
      fetchPlans();
    }
  };

  const handleDeactivate = async () => {
    if (!deactivatePlan) return;
    const newStatus = !deactivatePlan.is_active;
    const { error } = await supabase
      .from('subscription_plans')
      .update({ is_active: newStatus } as any)
      .eq('id', deactivatePlan.id);
    if (error) toast.error(error.message);
    else {
      toast.success(newStatus ? 'Plano ativado!' : 'Plano desativado!');
      fetchPlans();
    }
    setDeactivatePlan(null);
  };

  const handleDelete = async () => {
    if (!deletePlan) return;
    const { error } = await supabase
      .from('subscription_plans')
      .delete()
      .eq('id', deletePlan.id);
    if (error) toast.error(error.message);
    else {
      toast.success('Plano excluÃƒÂ­do!');
      setDialogOpen(false);
      fetchPlans();
    }
    setDeletePlan(null);
  };

  const toggleBenefit = (b: string) => {
    setForm(prev => ({
      ...prev,
      benefits: prev.benefits.includes(b)
        ? prev.benefits.filter(x => x !== b)
        : [...prev.benefits, b],
    }));
  };

  const addCustomBenefit = () => {
    if (!newBenefit.trim()) return;
    setForm(prev => ({
      ...prev,
      custom_benefits: [...prev.custom_benefits, newBenefit.trim()],
    }));
    setNewBenefit('');
    setAddingBenefit(false);
  };

  const removeCustomBenefit = (idx: number) => {
    setForm(prev => ({
      ...prev,
      custom_benefits: prev.custom_benefits.filter((_, i) => i !== idx),
    }));
  };

  const formatPrice = (v: number) =>
    v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

  // Mock subscriber count (no subscribers table yet)
  const getSubscriberCount = (_planId: string) => 0;

  if (loading) {
    return <div className="flex items-center justify-center py-20 text-muted-foreground">Carregando planos...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Top bar */}
      <div className="flex items-center justify-between">
        <Badge variant="secondary" className="text-sm">{plans.length} planos cadastrados</Badge>
        <Button onClick={openCreate} className="gap-2">
          <Plus className="h-4 w-4" /> Criar novo plano
        </Button>
      </div>

      {/* Plan cards */}
      <div className="space-y-4">
        {plans.map((plan) => {
          const subCount = getSubscriberCount(plan.id);
          return (
            <Card
              key={plan.id}
              className={`transition-all duration-200 ${!plan.is_active ? 'opacity-60 bg-muted/30' : ''}`}
            >
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <CardTitle className="text-xl">{plan.name}</CardTitle>
                    <Badge variant={plan.is_active ? 'default' : 'secondary'}
                      className={plan.is_active ? 'bg-emerald-500 hover:bg-emerald-600' : ''}>
                      {plan.is_active ? 'Ativo' : 'Inativo'}
                    </Badge>
                    {plan.is_featured && (
                      <Badge className="bg-amber-500 hover:bg-amber-600">Recomendado</Badge>
                    )}
                  </div>
                  <code className="text-xs text-muted-foreground font-mono">{plan.code}</code>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Left column */}
                  <div className="space-y-2">
                    <div className="text-2xl font-bold text-foreground">
                      {formatPrice(plan.price_holder)}<span className="text-sm font-normal text-muted-foreground">/mÃƒÂªs</span>
                    </div>
                    <div className="text-base text-muted-foreground">
                      Dependente: {formatPrice(plan.price_dependent)}/mÃƒÂªs
                    </div>
                    <div className="text-sm text-muted-foreground">
                      Limite dependentes: {plan.max_dependents}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      Consultas/mÃƒÂªs: {plan.max_consultations == null ? 'Ilimitadas' : plan.max_consultations}
                    </div>
                    <Badge variant="outline" className="mt-1 text-sky-600 border-sky-300">
                      {subCount} assinantes ativos
                    </Badge>
                  </div>

                  {/* Right column Ã¢â‚¬â€ benefits */}
                  <div className="space-y-1.5">
                    {plan.benefits.map((b, i) => (
                      <div key={i} className="flex items-center gap-2 text-sm">
                        <Check className="h-4 w-4 text-sky-500 shrink-0" />
                        <span>{b}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Footer */}
                <div className="mt-4 pt-4 border-t border-border/40 flex items-center justify-between">
                  <p className="text-sm text-muted-foreground truncate max-w-md">
                    {plan.description || 'Ã¢â‚¬â€'}
                  </p>
                  <div className="flex items-center gap-2 shrink-0">
                    <Button variant="outline" size="sm" onClick={() => openEdit(plan)} className="gap-1.5 text-sky-600 border-sky-300 hover:bg-sky-50">
                      <Pencil className="h-3.5 w-3.5" /> Editar
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => plan.is_active ? setDeactivatePlan(plan) : handleDeactivateDirectly(plan)}
                    >
                      {plan.is_active ? 'Desativar' : 'Ativar'}
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
        {plans.length === 0 && (
          <div className="text-center py-12 text-muted-foreground">
            Nenhum plano cadastrado. Clique em "Criar novo plano" para comeÃƒÂ§ar.
          </div>
        )}
      </div>

      {/* ===== CREATE / EDIT DIALOG ===== */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing ? 'Editar Plano' : 'Criar Novo Plano'}</DialogTitle>
            <DialogDescription>
              {editing ? 'Altere as informaÃƒÂ§ÃƒÂµes do plano.' : 'Preencha os dados para criar um novo plano de assinatura.'}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6 py-2">
            {/* Section: InformaÃƒÂ§ÃƒÂµes BÃƒÂ¡sicas */}
            <fieldset className="space-y-4">
              <legend className="text-sm font-semibold text-foreground mb-2">InformaÃƒÂ§ÃƒÂµes BÃƒÂ¡sicas</legend>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label>Nome do plano *</Label>
                  <Input value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} placeholder="Ex: BÃƒÂ¡sico" />
                </div>
                <div className="space-y-1.5">
                  <Label>CÃƒÂ³digo interno *</Label>
                  <Input
                    value={form.code}
                    onChange={e => setForm(p => ({ ...p, code: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '') }))}
                    placeholder="Ex: basic"
                    readOnly={!!editing}
                    className={editing ? 'bg-muted cursor-not-allowed' : ''}
                  />
                  {!editing && <p className="text-xs text-muted-foreground">SerÃƒÂ¡ usado internamente. NÃƒÂ£o poderÃƒÂ¡ ser alterado depois.</p>}
                </div>
              </div>
              <div className="space-y-1.5">
                <Label>DescriÃƒÂ§ÃƒÂ£o para a landing page</Label>
                <Textarea
                  value={form.description}
                  onChange={e => setForm(p => ({ ...p, description: e.target.value }))}
                  placeholder="Plano ideal para quem busca..."
                  rows={2}
                />
              </div>
              <div className="flex items-center gap-3">
                <Switch checked={form.is_active} onCheckedChange={v => setForm(p => ({ ...p, is_active: v }))} />
                <Label>Ativo</Label>
              </div>
            </fieldset>

            {/* Section: PreÃƒÂ§os */}
            <fieldset className="space-y-4">
              <legend className="text-sm font-semibold text-foreground mb-2">PreÃƒÂ§os</legend>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label>PreÃƒÂ§o mensal titular (R$) *</Label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">R$</span>
                    <Input
                      type="number"
                      step="0.01"
                      min="0"
                      value={form.price_holder}
                      onChange={e => setForm(p => ({ ...p, price_holder: e.target.value }))}
                      className="pl-10"
                      placeholder="29.90"
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label>PreÃƒÂ§o mensal dependente (R$) *</Label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">R$</span>
                    <Input
                      type="number"
                      step="0.01"
                      min="0"
                      value={form.price_dependent}
                      onChange={e => setForm(p => ({ ...p, price_dependent: e.target.value }))}
                      className="pl-10"
                      placeholder="19.90"
                    />
                  </div>
                </div>
              </div>
            </fieldset>

            {/* Section: Limites */}
            <fieldset className="space-y-4">
              <legend className="text-sm font-semibold text-foreground mb-2">Limites</legend>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label>MÃƒÂ¡ximo de dependentes *</Label>
                  <Input type="number" min="0" value={form.max_dependents} onChange={e => setForm(p => ({ ...p, max_dependents: e.target.value }))} placeholder="3" />
                </div>
                <div className="space-y-1.5">
                  <Label>Consultas por mÃƒÂªs</Label>
                  <Input
                    type="number"
                    min="0"
                    value={form.unlimited_consultations ? '' : form.max_consultations}
                    onChange={e => setForm(p => ({ ...p, max_consultations: e.target.value }))}
                    disabled={form.unlimited_consultations}
                    placeholder={form.unlimited_consultations ? 'Ilimitadas' : '2'}
                  />
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Switch
                  checked={form.unlimited_consultations}
                  onCheckedChange={v => setForm(p => ({ ...p, unlimited_consultations: v, max_consultations: '' }))}
                />
                <Label>Consultas ilimitadas</Label>
              </div>
            </fieldset>

            {/* Section: BenefÃƒÂ­cios */}
            <fieldset className="space-y-3">
              <legend className="text-sm font-semibold text-foreground mb-2">BenefÃƒÂ­cios Inclusos</legend>
              <div className="grid grid-cols-2 gap-2">
                {STANDARD_BENEFITS.map(b => (
                  <label key={b} className="flex items-center gap-2 cursor-pointer text-sm">
                    <Checkbox
                      checked={form.benefits.includes(b)}
                      onCheckedChange={() => toggleBenefit(b)}
                    />
                    {b}
                  </label>
                ))}
              </div>
              {/* Custom benefits */}
              {form.custom_benefits.map((b, i) => (
                <div key={i} className="flex items-center gap-2 text-sm">
                  <Check className="h-4 w-4 text-sky-500" />
                  <span>{b}</span>
                  <button onClick={() => removeCustomBenefit(i)} className="ml-auto text-muted-foreground hover:text-destructive">
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
              {addingBenefit ? (
                <div className="flex items-center gap-2">
                  <Input
                    value={newBenefit}
                    onChange={e => setNewBenefit(e.target.value)}
                    placeholder="Nome do benefÃƒÂ­cio"
                    className="h-8 text-sm"
                    onKeyDown={e => e.key === 'Enter' && addCustomBenefit()}
                    autoFocus
                  />
                  <Button size="sm" variant="outline" onClick={addCustomBenefit}>Adicionar</Button>
                  <Button size="sm" variant="ghost" onClick={() => { setAddingBenefit(false); setNewBenefit(''); }}>
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              ) : (
                <Button variant="outline" size="sm" onClick={() => setAddingBenefit(true)} className="gap-1.5">
                  <Plus className="h-3.5 w-3.5" /> Adicionar benefÃƒÂ­cio personalizado
                </Button>
              )}
            </fieldset>

            {/* Section: Destaque */}
            <fieldset className="space-y-4">
              <legend className="text-sm font-semibold text-foreground mb-2">Destaque</legend>
              <div className="flex items-center gap-3">
                <Switch checked={form.is_featured} onCheckedChange={v => setForm(p => ({ ...p, is_featured: v }))} />
                <Label>Marcar como recomendado</Label>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label>Cor do destaque</Label>
                  <Select value={form.highlight_color} onValueChange={v => setForm(p => ({ ...p, highlight_color: v }))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="blue">Azul padrÃƒÂ£o</SelectItem>
                      <SelectItem value="green">Verde</SelectItem>
                      <SelectItem value="purple">Roxo</SelectItem>
                      <SelectItem value="orange">Laranja</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Ordem de exibiÃƒÂ§ÃƒÂ£o</Label>
                  <Input type="number" min="1" value={form.display_order} onChange={e => setForm(p => ({ ...p, display_order: e.target.value }))} placeholder="1" />
                </div>
              </div>
            </fieldset>
          </div>

          <DialogFooter className="flex items-center justify-between sm:justify-between">
            {editing && (
              <button
                onClick={() => setDeletePlan(editing)}
                className="text-sm text-destructive hover:underline"
              >
                Excluir plano
              </button>
            )}
            <div className="flex gap-2 ml-auto">
              <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancelar</Button>
              <Button onClick={handleSave} disabled={saving}>
                {saving ? 'Salvando...' : 'Salvar plano'}
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ===== DEACTIVATE ALERT ===== */}
      <AlertDialog open={!!deactivatePlan} onOpenChange={o => !o && setDeactivatePlan(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Desativar plano {deactivatePlan?.name}?</AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-2">
                <p>Este plano tem {getSubscriberCount(deactivatePlan?.id || '')} assinantes ativos. Desativar o plano vai:</p>
                <ul className="space-y-1 text-sm">
                  <li>Ã¢â€ â€™ Remover o plano da landing page e do checkout</li>
                  <li>Ã¢â€ â€™ Impedir novas contrataÃƒÂ§ÃƒÂµes</li>
                  <li>Ã¢â€ â€™ Assinantes atuais <strong>MANTÃƒÅ M</strong> o plano e nÃƒÂ£o sÃƒÂ£o afetados</li>
                </ul>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Manter ativo</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeactivate} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Desativar plano
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* ===== DELETE ALERT ===== */}
      <AlertDialog open={!!deletePlan} onOpenChange={o => !o && setDeletePlan(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {getSubscriberCount(deletePlan?.id || '') > 0
                ? `NÃƒÂ£o ÃƒÂ© possÃƒÂ­vel excluir ${deletePlan?.name}`
                : `Excluir ${deletePlan?.name} permanentemente?`}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {getSubscriberCount(deletePlan?.id || '') > 0
                ? `O plano ${deletePlan?.name} tem ${getSubscriberCount(deletePlan?.id || '')} assinantes ativos. Desative o plano em vez de excluir.`
                : 'Esta aÃƒÂ§ÃƒÂ£o nÃƒÂ£o pode ser desfeita.'}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            {getSubscriberCount(deletePlan?.id || '') > 0 ? (
              <AlertDialogAction onClick={() => { setDeletePlan(null); if (deletePlan) setDeactivatePlan(deletePlan); }}>
                Desativar em vez de excluir
              </AlertDialogAction>
            ) : (
              <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                Excluir
              </AlertDialogAction>
            )}
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );

  // Direct activate (no confirmation needed)
  function handleDeactivateDirectly(plan: Plan) {
    supabase
      .from('subscription_plans')
      .update({ is_active: true } as any)
      .eq('id', plan.id)
      .then(({ error }) => {
        if (error) toast.error(error.message);
        else { toast.success('Plano ativado!'); fetchPlans(); }
      });
  }
};

export default PlanosDashboard;
