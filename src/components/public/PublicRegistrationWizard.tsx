import { useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, ArrowRight, Check, Plus, List, Clock, Send, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { WizardCard } from "@/components/ui/wizard-card";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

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
  { id: 'action', title: 'Ação', icon: List },
  { id: 'beneficiary', title: 'Dados', icon: Clock },
  { id: 'services', title: 'Serviços', icon: Check },
  { id: 'confirmation', title: 'Confirmar', icon: Send },
];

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
  const [showSummary, setShowSummary] = useState(false);

  const progress = ((currentStep + 1) / STEPS.length) * 100;

  const updateFormData = useCallback((updates: Partial<RegistrationData>) => {
    setFormData(prev => ({ ...prev, ...updates }));
  }, []);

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
    setCurrentStep(0);
    toast.success("Cadastro adicionado à sessão!");
  };

  const handleRemoveFromSession = (id: string) => {
    setPendingRegistrations(prev => prev.filter(r => r.id !== id));
  };

  const handleSubmitAll = async () => {
    // Adicionar registro atual se houver dados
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

    setIsSubmitting(true);
    
    try {
      const response = await supabase.functions.invoke('public-vida-registration', {
        body: {
          companyCode: company?.public_code || company?.cnpj || form?.company_id,
          formId: form?.id,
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
        },
      });

      if (response.error) throw response.error;

      const data = response.data;
      
      // Atualizar status dos registros
      const updatedRegs = registrationsToSubmit.map((reg, idx) => ({
        ...reg,
        status: data.results[idx]?.success ? 'submitted' : 'error',
        submittedAt: new Date().toISOString(),
      } as PendingRegistration));

      setPendingRegistrations(updatedRegs);
      setFormData(emptyRegistration);
      setShowSummary(true);
      
      toast.success(`${data.summary.success} cadastro(s) enviado(s) com sucesso!`);
    } catch (err: any) {
      console.error('Submit error:', err);
      toast.error("Erro ao enviar cadastros. Tente novamente.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleStartNew = () => {
    setPendingRegistrations([]);
    setFormData(emptyRegistration);
    setCurrentStep(0);
    setShowSummary(false);
  };

  // Obter serviços contratados da empresa
  const companyServices = company ? [
    company.services_telemedicina_basica && 'Telemedicina Básica',
    company.services_telemedicina_intermediaria && 'Telemedicina Intermediária',
    company.services_telemedicina_premium && 'Telemedicina Premium',
    company.services_rede_saude_familiar && 'Rede Saúde Familiar',
    company.services_seguro_ap && 'Seguro AP',
    company.services_seguro_plano_funeral && 'Plano Funeral',
    company.services_plano_odontologico && 'Plano Odontológico',
    company.services_checkup_medico_anual && 'Checkup Médico Anual',
  ].filter(Boolean) as string[] : (form?.preset_services as string[] || []);
  
  // Identificador para a edge function
  const companyIdentifier = company?.public_code || company?.cnpj || form?.company_id;

  if (showSummary) {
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
          Cadastro rápido e seguro
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold text-foreground mb-2">
          {form?.welcome_message || `Olá, Parceiro ${company?.name || form?.company_name || ''}!`}
        </h1>
        <p className="text-muted-foreground">
          Cadastre os beneficiários de forma simples e rápida
        </p>
        {!form && company && (
          <Button variant="ghost" size="sm" onClick={onReset} className="mt-3 text-xs">
            Trocar empresa
          </Button>
        )}
      </motion.div>

      {/* Progress Steps */}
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
          <Button variant="ghost" size="sm" onClick={() => setShowSummary(true)} className="text-primary hover:text-primary/80">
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
              key={currentStep}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.2 }}
            >
              {currentStep === 0 && (
                <PublicActionStep
                  data={formData}
                  onUpdate={updateFormData}
                />
              )}
              {currentStep === 1 && (
                <PublicBeneficiaryStep
                  data={formData}
                  onUpdate={updateFormData}
                />
              )}
              {currentStep === 2 && (
                <PublicServicesStep
                  data={formData}
                  onUpdate={updateFormData}
                  availableServices={companyServices}
                />
              )}
              {currentStep === 3 && (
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
            {currentStep === STEPS.length - 1 ? (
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
                className="gap-2 bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary/70 shadow-lg shadow-primary/25"
              >
                <span>Próximo</span>
                <ArrowRight className="h-4 w-4" />
              </Button>
            )}
          </div>
        </div>
      </motion.div>
    </div>
  );
}
