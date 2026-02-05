import { useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, ArrowRight, Check, Plus, List, Clock, Send } from "lucide-react";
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
    <div className="max-w-2xl mx-auto">
      {/* Welcome Message */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center mb-6"
      >
        <h1 className="text-xl font-bold text-foreground mb-1">
          {form?.welcome_message || `Olá, Parceiro ${company?.name || form?.company_name || ''}!`}
        </h1>
        <p className="text-sm text-muted-foreground">
          Vamos aproveitar esse benefício? É bem rápido, separe 40 segundos para cada cadastro.
        </p>
        {!form && company && (
          <Button variant="ghost" size="sm" onClick={onReset} className="mt-2 text-xs">
            Trocar empresa
          </Button>
        )}
      </motion.div>

      {/* Progress Bar */}
      <div className="mb-6">
        <div className="flex justify-between mb-2">
          {STEPS.map((step, idx) => (
            <div
              key={step.id}
              className={`flex flex-col items-center ${
                idx <= currentStep ? 'text-primary' : 'text-muted-foreground'
              }`}
            >
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                  idx < currentStep
                    ? 'bg-primary text-primary-foreground'
                    : idx === currentStep
                    ? 'bg-primary/20 border-2 border-primary text-primary'
                    : 'bg-muted text-muted-foreground'
                }`}
              >
                {idx < currentStep ? <Check className="h-4 w-4" /> : idx + 1}
              </div>
              <span className="text-xs mt-1 hidden sm:block">{step.title}</span>
            </div>
          ))}
        </div>
        <Progress value={progress} className="h-2" />
      </div>

      {/* Pending Registrations Indicator */}
      {pendingRegistrations.length > 0 && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="mb-4 p-3 bg-primary/10 rounded-lg flex items-center justify-between"
        >
          <span className="text-sm text-primary font-medium">
            {pendingRegistrations.length} cadastro(s) na sessão
          </span>
          <Button variant="ghost" size="sm" onClick={() => setShowSummary(true)}>
            Ver lista
          </Button>
        </motion.div>
      )}

      {/* Step Content */}
      <WizardCard>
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
                companyName={company.name}
              />
            )}
          </motion.div>
        </AnimatePresence>

        {/* Navigation */}
        <div className="flex items-center justify-between mt-6 pt-4 border-t border-border">
          <Button
            variant="outline"
            onClick={handleBack}
            disabled={currentStep === 0}
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Voltar
          </Button>

          <div className="flex gap-2">
            {currentStep === STEPS.length - 1 ? (
              <>
                <Button
                  variant="outline"
                  onClick={handleAddToSession}
                  disabled={!formData.fullName || !formData.cpf}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Adicionar outro
                </Button>
                <Button
                  variant="wizard"
                  onClick={handleSubmitAll}
                  disabled={isSubmitting || (!formData.fullName && pendingRegistrations.length === 0)}
                >
                  {isSubmitting ? (
                    "Enviando..."
                  ) : (
                    <>
                      <Send className="h-4 w-4 mr-2" />
                      Finalizar
                    </>
                  )}
                </Button>
              </>
            ) : (
              <Button variant="wizard" onClick={handleNext}>
                Próximo
                <ArrowRight className="h-4 w-4 ml-2" />
              </Button>
            )}
          </div>
        </div>
      </WizardCard>
    </div>
  );
}
