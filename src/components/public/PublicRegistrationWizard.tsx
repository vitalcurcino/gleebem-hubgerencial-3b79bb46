import { useState, useCallback, useRef } from "react";
import { cn } from "../../lib/utils";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, ArrowRight, Check, Plus, List, Clock, Send, Loader2, Upload, FileSpreadsheet, X } from "lucide-react";
import { Button } from "../ui/button";
import { Progress } from "../ui/progress";
import { WizardCard } from "../ui/wizard-card";
import { toast } from "sonner";
import { supabase } from "../../integrations/supabase/client";

import { PublicActionStep } from "./steps/PublicActionStep";
import { PublicBeneficiaryStep } from "./steps/PublicBeneficiaryStep";
import { PublicServicesStep } from "./steps/PublicServicesStep";
import { PublicConfirmationStep } from "./steps/PublicConfirmationStep";
import { SessionSummary } from "./SessionSummary";

interface Company {
  id: string;
  name: string;
  cnpj: string | null;
  public_code: string | null;
  services_telemedicina_basica: boolean | null;
  services_telemedicina_intermediaria: boolean | null;
  services_telemedicina_premium: boolean | null;
  services_rede_saude_familiar: boolean | null;
  services_seguro_ap: boolean | null;
  services_seguro_plano_funeral: boolean | null;
  services_plano_odontologico: boolean | null;
  services_checkup_medico_anual: boolean | null;
}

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
  preset_services: any[] | null;
  is_active: boolean | null;
  expires_at: string | null;
  // For partner forms
  _partnerFormId?: string;
}

export interface RegistrationData {
  actionType: 'cadastro' | 'cancelamento';
  registrationType: 'individual' | 'importacao';
  fullName: string;
  cpf: string;
  birthDate: string;
  motherName: string;
  gender: string;
  cellphone: string;
  email: string;
  address: string;
  addressNumber: string;
  neighborhood: string;
  city: string;
  state: string;
  zipCode: string;
  holderType: 'titular' | 'dependente';
  holderCpf: string;
  serviceType: string;
  selectedServices: string[];
  observations: string;
}

interface PendingRegistration extends RegistrationData {
  id: string;
  submittedAt?: string;
  status: 'pending' | 'submitted' | 'error';
}

export interface PublicRegistrationWizardProps {
  company: Company | null;
  form?: VidaForm | null;
  onReset: () => void;
}

const STEPS = [
  { id: 'action', title: 'AÃƒÂ§ÃƒÂ£o', icon: List },
  { id: 'beneficiary', title: 'Dados', icon: Clock },
  { id: 'services', title: 'ServiÃƒÂ§os', icon: Check },
  { id: 'confirmation', title: 'Confirmar', icon: Send },
];

const ALLOWED_EXTENSIONS = ['.csv', '.xls', '.xlsx'];
const MODEL_URL = 'https://docs.google.com/spreadsheets/d/1wYqFpOd0mIkBlUZfLGBJ1sSDFTlrjFH1/export?format=xlsx';

const emptyRegistration: RegistrationData = {
  actionType: 'cadastro',
  registrationType: 'individual',
  fullName: '',
  cpf: '',
  birthDate: '',
  motherName: '',
  gender: '',
  cellphone: '',
  email: '',
  address: '',
  addressNumber: '',
  neighborhood: '',
  city: '',
  state: '',
  zipCode: '',
  holderType: 'titular',
  holderCpf: '',
  serviceType: 'completo',
  selectedServices: [],
  observations: '',
};

export function PublicRegistrationWizard({ company, form, onReset }: PublicRegistrationWizardProps) {
  const [currentStep, setCurrentStep] = useState(0);
  const [formData, setFormData] = useState<RegistrationData>(emptyRegistration);
  const [pendingRegistrations, setPendingRegistrations] = useState<PendingRegistration[]>([]);
  const [sessionId] = useState(() => crypto.randomUUID());
  const [isSubmitting, setIsSubmitting] = useState(false);
  type WizardScreen = 'wizard' | 'import-confirm' | 'summary';
  const [currentScreen, setCurrentScreen] = useState<WizardScreen>('wizard');

  // File import state
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const progress = ((currentStep + 1) / STEPS.length) * 100;

  const isImportMode = formData.registrationType === 'importacao' && formData.actionType === 'cadastro';

  const updateFormData = useCallback((updates: Partial<RegistrationData>) => {
    setFormData(prev => ({ ...prev, ...updates }));
  }, []);

  // When switching away from import mode, clear file
  const handleUpdate = useCallback((updates: Partial<RegistrationData>) => {
    if (updates.registrationType === 'individual') setSelectedFile(null);
    updateFormData(updates);
  }, [updateFormData]);

  const handleNext = () => {
    if (currentStep < STEPS.length - 1) {
      setCurrentStep(prev => prev + 1);
    }
  };

  const handleBack = () => {
    if (currentStep > 0) {
      setCurrentStep(prev => prev - 1);
    }
  };

  const handleAddToSession = () => {
    const newReg: PendingRegistration = {
      ...formData,
      id: crypto.randomUUID(),
      status: 'pending',
    };
    setPendingRegistrations(prev => [...prev, newReg]);
    setFormData(emptyRegistration);
    setSelectedFile(null);
    setCurrentStep(0);
    toast.success("Cadastro adicionado ÃƒÂ  sessÃƒÂ£o!");
  };

  const handleRemoveFromSession = (id: string) => {
    setPendingRegistrations(prev => prev.filter(r => r.id !== id));
  };

  // File drag/drop handlers
  const handleFileDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) validateAndSetFile(file);
  };

  const validateAndSetFile = (file: File) => {
    const ext = '.' + file.name.split('.').pop()?.toLowerCase();
    if (!ALLOWED_EXTENSIONS.includes(ext)) {
      toast.error("Formato nÃƒÂ£o suportado. Use .xls, .xlsx ou .csv.");
      return;
    }
    setSelectedFile(file);
  };

  const handleSubmitAll = async () => {
    setIsSubmitting(true);

    try {
      // Import mode: send file via multipart/form-data
      if (isImportMode && selectedFile) {
        const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
        const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY;

        if (!SUPABASE_URL) throw new Error("ConfiguraÃƒÂ§ÃƒÂ£o de servidor nÃƒÂ£o encontrada");

        const payload: Record<string, unknown> = { sessionId };
        if (form?._partnerFormId) {
          payload.partnerFormId = form._partnerFormId;
        } else if (form?.id) {
          payload.formId = form.id;
        } else {
          payload.companyCode = company?.public_code || company?.cnpj;
        }
        payload.registrations = [];

        const fd = new FormData();
        fd.append("payload", JSON.stringify(payload));
        fd.append("file", selectedFile, selectedFile.name);

        const headers: Record<string, string> = {};
        if (SUPABASE_ANON_KEY) headers["apikey"] = SUPABASE_ANON_KEY;

        const resp = await fetch(`${SUPABASE_URL}/functions/v1/upload-and-forward`, {
          method: "POST",
          headers,
          body: fd,
        });

        let result: { ok: boolean; error?: string } = { ok: false };
        const contentType = resp.headers.get("content-type") || "";
        if (contentType.includes("application/json")) {
          result = await resp.json();
        } else {
          const text = await resp.text();
          if (resp.ok) {
            result = { ok: true };
          } else {
            throw new Error(`Erro do servidor (${resp.status}): ${text.slice(0, 200)}`);
          }
        }

        if (!resp.ok || !result.ok) throw new Error(result.error || "Erro ao enviar planilha");

        toast.success("Planilha enviada com sucesso! Os cadastros serÃƒÂ£o processados em breve.");
        setCurrentScreen('summary');
        setPendingRegistrations([]);
        setSelectedFile(null);
        setFormData(emptyRegistration);
        return;
      }

      // Individual mode
      const registrationsToSubmit = [...pendingRegistrations];
      if (formData.fullName && formData.cpf) {
        registrationsToSubmit.push({
          ...formData,
          id: crypto.randomUUID(),
          status: 'pending',
        });
      }

      if (registrationsToSubmit.length === 0) {
        toast.error("Nenhum cadastro para enviar");
        return;
      }

      const body: any = {
        sessionId,
        registrations: registrationsToSubmit.map(r => ({
          actionType: r.actionType,
          registrationType: r.registrationType,
          fullName: r.fullName,
          cpf: r.cpf,
          birthDate: r.birthDate,
          motherName: r.motherName,
          gender: r.gender,
          cellphone: r.cellphone,
          email: r.email,
          address: r.address,
          neighborhood: r.neighborhood,
          city: r.city,
          state: r.state,
          zipCode: r.zipCode,
          holderType: r.holderType,
          holderCpf: r.holderCpf,
          serviceType: r.serviceType,
          selectedServices: r.selectedServices,
          observations: r.observations,
        })),
      };

      // Use partnerFormId (for /pf/:slug) or formId (for /f/:slug) or companyCode
      if (form?._partnerFormId) {
        body.partnerFormId = form._partnerFormId;
      } else if (form?.id) {
        body.formId = form.id;
        body.companyCode = company?.public_code || company?.cnpj || form?.company_id;
      } else {
        body.companyCode = company?.public_code || company?.cnpj;
      }

      const response = await supabase.functions.invoke('public-vida-registration', { body });

      if (response.error) throw response.error;

      const data = response.data;

      const updatedRegs = registrationsToSubmit.map((reg, idx) => ({
        ...reg,
        status: data.results[idx]?.success ? 'submitted' : 'error',
        submittedAt: new Date().toISOString(),
      } as PendingRegistration));

      setPendingRegistrations(updatedRegs);
      setFormData(emptyRegistration);
      setCurrentScreen('summary');

      toast.success(`${data.summary.success} cadastro(s) enviado(s) com sucesso!`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error('Submit error:', msg, err);
      toast.error(`Erro ao enviar: ${msg.slice(0, 120)}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleStartNew = () => {
    setPendingRegistrations([]);
    setFormData(emptyRegistration);
    setSelectedFile(null);
    setCurrentStep(0);
    setCurrentScreen('wizard');
  };

  // Obter serviÃƒÂ§os contratados da empresa
  const companyServices = company ? [
    company.services_telemedicina_basica && 'Telemedicina BÃƒÂ¡sica',
    company.services_telemedicina_intermediaria && 'Telemedicina IntermediÃƒÂ¡ria',
    company.services_telemedicina_premium && 'Telemedicina Premium',
    company.services_rede_saude_familiar && 'Rede SaÃƒÂºde Familiar',
    company.services_seguro_ap && 'Seguro AP',
    company.services_seguro_plano_funeral && 'Plano Funeral',
    company.services_plano_odontologico && 'Plano OdontolÃƒÂ³gico',
    company.services_checkup_medico_anual && 'Checkup MÃƒÂ©dico Anual',
  ].filter(Boolean) as string[] : (form?.preset_services as string[] || []);

  const hasOdonto = company
    ? !!company.services_plano_odontologico
    : (form?.preset_services as string[] || []).some(s => /odonto/i.test(s));

  if (currentScreen === 'summary') {
    return (
      <SessionSummary
        company={company}
        companyName={form?.company_name || undefined}
        registrations={pendingRegistrations}
        onStartNew={handleStartNew}
        onReset={onReset}
      />
    );
  }

  // Import confirmation screen
  if (currentScreen === 'import-confirm' && selectedFile) {
    const companyDisplayName = company?.name || form?.company_name || 'Empresa';
    const formDisplayName = form?.name || 'FormulÃƒÂ¡rio';
    return (
      <div className="max-w-xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-8"
        >
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-primary/10 rounded-full text-primary text-sm font-medium mb-4">
            <FileSpreadsheet className="h-4 w-4" />
            Confirmar envio
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground mb-2">
            Tudo certo?
          </h1>
          <p className="text-muted-foreground">
            Revise os dados antes de enviar a planilha
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-card rounded-2xl shadow-xl border border-border/50 overflow-hidden"
        >
          <div className="p-6 sm:p-8 space-y-4">
            {/* File info */}
            <div className="flex items-center gap-4 p-4 bg-primary/5 rounded-xl border border-primary/20">
              <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
                <FileSpreadsheet className="h-6 w-6 text-primary" />
              </div>
              <div className="min-w-0">
                <p className="font-semibold text-foreground truncate">{selectedFile.name}</p>
                <p className="text-sm text-muted-foreground">{(selectedFile.size / 1024).toFixed(1)} KB</p>
              </div>
            </div>

            {/* Destination */}
            <div className="space-y-2">
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Destino</p>
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 bg-muted/50 rounded-lg">
                  <p className="text-xs text-muted-foreground">Empresa</p>
                  <p className="font-medium text-foreground text-sm">{companyDisplayName}</p>
                </div>
                {form && (
                  <div className="p-3 bg-muted/50 rounded-lg">
                    <p className="text-xs text-muted-foreground">FormulÃƒÂ¡rio</p>
                    <p className="font-medium text-foreground text-sm truncate">{formDisplayName}</p>
                  </div>
                )}
              </div>
            </div>

            <div className="p-3 bg-muted border border-border rounded-lg text-sm text-muted-foreground">
              Os cadastros serÃƒÂ£o processados em breve apÃƒÂ³s o envio.
            </div>
          </div>

          <div className="flex items-center justify-between p-4 sm:p-6 bg-muted/30 border-t border-border/50">
            <Button
              variant="ghost"
              onClick={() => setCurrentScreen('wizard')}
              className="gap-2"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Voltar</span>
            </Button>

            <Button
              onClick={handleSubmitAll}
              disabled={isSubmitting}
              className="gap-2 bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary/70 shadow-lg shadow-primary/25"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Enviando...</span>
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" />
                  <span>Confirmar e Enviar</span>
                </>
              )}
            </Button>
          </div>
        </motion.div>
      </div>
    );
  }

  // Determine if Next button should be enabled on step 0 for import mode
  const canProceedStep0 = currentStep === 0 && isImportMode;

  return (
    <div className="max-w-xl mx-auto">
      {/* Welcome Message */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center mb-8"
      >
        <div className="inline-flex items-center gap-2 px-4 py-2 bg-primary/10 rounded-full text-primary text-sm font-medium mb-4">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-primary"></span>
          </span>
          Cadastro rÃƒÂ¡pido e seguro
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold text-foreground mb-2">
          {form?.welcome_message || `OlÃƒÂ¡, Parceiro ${company?.name || form?.company_name || ''}!`}
        </h1>
        <p className="text-muted-foreground">
          Cadastre os beneficiÃƒÂ¡rios de forma simples e rÃƒÂ¡pida
        </p>
        {!form && company && (
          <Button variant="ghost" size="sm" onClick={onReset} className="mt-3 text-xs">
            Trocar empresa
          </Button>
        )}
      </motion.div>

      {/* Progress Steps Ã¢â‚¬â€ hide steps 2-4 when in import mode on step 0 */}
      {!isImportMode && (
        <div className="mb-8">
          <div className="flex justify-between items-center mb-4">
            {STEPS.map((step, idx) => {
              const StepIcon = step.icon;
              const isCompleted = idx < currentStep;
              const isCurrent = idx === currentStep;

              return (
                <div key={step.id} className="flex flex-col items-center flex-1">
                  <div className="relative">
                    <motion.div
                      className={`w-10 h-10 sm:w-12 sm:h-12 rounded-full flex items-center justify-center transition-all duration-300 ${
                        isCompleted
                          ? 'bg-primary text-primary-foreground shadow-lg shadow-primary/30'
                          : isCurrent
                          ? 'bg-primary/20 border-2 border-primary text-primary'
                          : 'bg-muted text-muted-foreground'
                      }`}
                      animate={isCurrent ? { scale: [1, 1.05, 1] } : {}}
                      transition={{ duration: 1, repeat: Infinity }}
                    >
                      {isCompleted ? (
                        <Check className="h-5 w-5" />
                      ) : (
                        <StepIcon className="h-4 w-4 sm:h-5 sm:w-5" />
                      )}
                    </motion.div>
                    {idx < STEPS.length - 1 && (
                      <div
                        className={`absolute top-1/2 left-full w-full h-0.5 -translate-y-1/2 transition-colors duration-300 ${
                          isCompleted ? 'bg-primary' : 'bg-border'
                        }`}
                        style={{ width: 'calc(100% - 3rem)' }}
                      />
                    )}
                  </div>
                  <span className={`text-xs mt-2 font-medium hidden sm:block ${
                    isCurrent ? 'text-primary' : 'text-muted-foreground'
                  }`}>
                    {step.title}
                  </span>
                </div>
              );
            })}
          </div>
          <Progress value={progress} className="h-1.5 bg-muted" />
        </div>
      )}

      {/* Pending Registrations Indicator */}
      {pendingRegistrations.length > 0 && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="mb-6 p-4 bg-gradient-to-r from-primary/10 to-primary/5 rounded-xl flex items-center justify-between border border-primary/20"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center">
              <span className="text-primary font-bold">{pendingRegistrations.length}</span>
            </div>
            <span className="text-sm text-foreground font-medium">
              cadastro(s) prontos para enviar
            </span>
          </div>
          <Button variant="ghost" size="sm" onClick={() => setCurrentScreen('summary')} className="text-primary hover:text-primary/80">
            Ver lista
          </Button>
        </motion.div>
      )}

      {/* Step Content Card */}
      <motion.div
        className="bg-card rounded-2xl shadow-xl border border-border/50 overflow-hidden"
        layout
      >
        <div className="p-6 sm:p-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={`${currentStep}-${isImportMode}`}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.2 }}
            >
              {currentStep === 0 && (
                <PublicActionStep
                  data={formData}
                  onUpdate={handleUpdate}
                />
              )}

              {/* Import mode: show file uploader instead of steps 1-3 */}
              {isImportMode && currentStep === 0 && (
                <div className="mt-6 space-y-4">
                  <div
                    onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                    onDragLeave={() => setIsDragging(false)}
                    onDrop={handleFileDrop}
                    onClick={() => fileInputRef.current?.click()}
                    className={`border-2 border-dashed rounded-xl p-8 flex flex-col items-center gap-3 cursor-pointer transition-all ${
                      isDragging
                        ? 'border-primary bg-primary/10'
                        : selectedFile
                        ? 'border-primary bg-primary/5'
                        : 'border-border hover:border-primary/50 hover:bg-muted/30'
                    }`}
                  >
                    {selectedFile ? (
                      <>
                        <FileSpreadsheet className="h-10 w-10 text-primary" />
                        <p className="font-medium text-foreground">{selectedFile.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {(selectedFile.size / 1024).toFixed(1)} KB
                        </p>
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); setSelectedFile(null); }}
                          className="flex items-center gap-1 text-xs text-destructive hover:underline"
                        >
                          <X className="h-3 w-3" />
                          Remover arquivo
                        </button>
                      </>
                    ) : (
                      <>
                        <Upload className="h-10 w-10 text-muted-foreground" />
                        <p className="font-medium text-foreground">Arraste ou clique para selecionar</p>
                        <p className="text-xs text-muted-foreground">Formatos aceitos: .xls, .xlsx, .csv</p>
                      </>
                    )}
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".csv,.xls,.xlsx"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) validateAndSetFile(f);
                      }}
                    />
                  </div>
                  <p className="text-center text-xs text-muted-foreground">
                    NÃƒÂ£o tem o modelo?{" "}
                    <a
                      href={MODEL_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-primary hover:underline"
                    >
                      Baixar planilha modelo
                    </a>
                  </p>
                </div>
              )}

              {!isImportMode && currentStep === 1 && (
                <PublicBeneficiaryStep
                  data={formData}
                  onUpdate={updateFormData}
                  requireMotherName={hasOdonto}
                />
              )}
              {!isImportMode && currentStep === 2 && (
                <PublicServicesStep
                  data={formData}
                  onUpdate={updateFormData}
                  availableServices={companyServices}
                />
              )}
              {!isImportMode && currentStep === 3 && (
                <PublicConfirmationStep
                  data={formData}
                  companyName={company?.name || form?.company_name || ''}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Navigation Footer */}
        <div className="flex items-center justify-between p-4 sm:p-6 bg-muted/30 border-t border-border/50">
          <Button
            variant="ghost"
            onClick={handleBack}
            disabled={currentStep === 0}
            className="gap-2"
          >
            <ArrowLeft className="h-4 w-4" />
            <span className="hidden sm:inline">Voltar</span>
          </Button>

          <div className="flex gap-2">
            {/* Import mode: go to confirmation screen first */}
            {isImportMode ? (
              <Button
                onClick={() => setCurrentScreen('import-confirm')}
                disabled={!selectedFile || isSubmitting}
                className={cn(
                  "gap-2 shadow-lg",
                  selectedFile
                    ? "bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary/70 shadow-primary/25"
                    : "bg-muted text-muted-foreground cursor-not-allowed"
                )}
              >
                <FileSpreadsheet className="h-4 w-4" />
                <span>Revisar e Enviar</span>
              </Button>
            ) : currentStep === STEPS.length - 1 ? (
              <>
                <Button
                  variant="outline"
                  onClick={handleAddToSession}
                  disabled={!formData.fullName || !formData.cpf}
                  className="gap-2"
                >
                  <Plus className="h-4 w-4" />
                  <span className="hidden sm:inline">Adicionar outro</span>
                </Button>
                <Button
                  onClick={handleSubmitAll}
                  disabled={isSubmitting || (!formData.fullName && pendingRegistrations.length === 0)}
                  className="gap-2 bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary/70 shadow-lg shadow-primary/25"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Enviando...</span>
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4" />
                      <span>Finalizar</span>
                    </>
                  )}
                </Button>
              </>
            ) : (
              <Button
                onClick={handleNext}
                disabled={
                  // On beneficiary step, require email + cellphone for individual cadastro
                  currentStep === 1 &&
                  formData.actionType === 'cadastro' &&
                  (!formData.email || !formData.cellphone || (hasOdonto && !formData.motherName.trim()))
                }
                className="gap-2 bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary/70 shadow-lg shadow-primary/25"
              >
                <span>PrÃƒÂ³ximo</span>
                <ArrowRight className="h-4 w-4" />
              </Button>
            )}
          </div>
        </div>
      </motion.div>
    </div>
  );
}
