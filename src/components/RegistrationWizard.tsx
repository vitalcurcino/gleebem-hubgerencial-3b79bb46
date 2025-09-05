import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Form } from '@/components/ui/form';
import { WizardCard } from '@/components/ui/wizard-card';
import { useToast } from '@/hooks/use-toast';
import { Building2, Users, User, Stethoscope, UserMinus, CheckCircle } from 'lucide-react';
import { AppIcon } from '@/components/AppIcon';
import { CompanyStep } from './wizard-steps/CompanyStep';
import { RegistrationTypeStep } from './wizard-steps/RegistrationTypeStep';
import { IndividualStep } from './wizard-steps/IndividualStep';
import { ServicesStep } from './wizard-steps/ServicesStep';
import { CancellationStep } from './wizard-steps/CancellationStep';
import { ConfirmationStep } from './wizard-steps/ConfirmationStep';
import { isValidCPF, isValidEmail, isValidCell, sanitizeDigits } from '@/lib/validations';
import { BrandLogo } from '@/components/BrandLogo';

const steps = [
  { id: 'company', title: 'Dados da Empresa', icon: Building2 },
  { id: 'type', title: 'Tipo de Cadastro', icon: Users },
  { id: 'individual', title: 'Cadastro Individual', icon: User },
  { id: 'services', title: 'Serviços para Ativar', icon: Stethoscope },
  { id: 'cancellation', title: 'Cancelamento/Exclusão', icon: UserMinus },
  { id: 'confirmation', title: 'Confirmação', icon: CheckCircle },
];

export const formSchema = z.object({
  // Company data
  companyName: z.string().min(1, 'Nome da empresa é obrigatório'),
  companyCellphone: z.string()
    .refine((val) => isValidCell(val), 'Informe um celular válido (apenas números)'),
  companyEmail: z.string()
    .email('E-mail corporativo inválido')
    .refine((val) => isValidEmail(val), 'Informe um e-mail válido'),
  desiredAction: z.enum(['Cadastro', 'Cancelamento']),
  
  // Registration type
  registrationType: z.enum(['Individual', 'Importacao']),
  uploadFile: z.any().optional(),
  
  // Individual data
  fullName: z.string().optional(),
  cpf: z.string()
    .optional()
    .refine((val) => !val || isValidCPF(val), 'CPF inválido'),
  birthDate: z.date().optional(),
  motherName: z.string().optional(),
  gender: z.enum(['Masculino', 'Feminino', 'Outro']).optional(),
  cellphone: z.string()
    .optional()
    .refine((val) => !val || isValidCell(val), 'Informe um celular válido (apenas números)'),
  email: z.string()
    .optional()
    .refine((val) => !val || val === '' || isValidEmail(val), 'Informe um e-mail válido'),
  address: z.string().optional(),
  neighborhood: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  zipCode: z.string().optional(),
  holderType: z.enum(['Titular', 'Dependente']).optional(),
  holderCpf: z.string()
    .optional()
    .refine((val) => !val || isValidCPF(val), 'CPF inválido'),
  
  // Services
  serviceType: z.enum(['plano-completo', 'telemedicina']).optional(),
  telemedicineLevel: z.enum(['Basica', 'Intermediaria', 'Premium']).optional(),
  observations: z.string().optional(),
  
  // Cancellation
  cancellationName: z.string().optional(),
  cancellationCpf: z.string()
    .optional()
    .refine((val) => !val || isValidCPF(val), 'CPF inválido'),
  cancellationFile: z.any().optional(),
});

export type FormData = z.infer<typeof formSchema>;

export function RegistrationWizard() {
  const [currentStep, setCurrentStep] = useState(0);
  const [completedSteps, setCompletedSteps] = useState<number[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();

  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      desiredAction: 'Cadastro',
      registrationType: 'Individual',
      gender: 'Masculino',
      holderType: 'Titular',
      serviceType: 'plano-completo',
      telemedicineLevel: 'Basica',
    },
  });

  const watchedDesiredAction = form.watch('desiredAction');
  const watchedRegistrationType = form.watch('registrationType');

  const getVisibleSteps = () => {
    const baseSteps = [0]; // Always show company step
    
    if (watchedDesiredAction === 'Cadastro') {
      baseSteps.push(1); // Registration type
      if (watchedRegistrationType === 'Individual') {
        baseSteps.push(2); // Individual form
      }
      baseSteps.push(3); // Services
    } else {
      baseSteps.push(4); // Cancellation
    }
    
    baseSteps.push(5); // Confirmation
    return baseSteps;
  };

  const visibleSteps = getVisibleSteps();
  const visibleStepIndex = visibleSteps.indexOf(currentStep);

  const nextStep = () => {
    const nextIndex = visibleStepIndex + 1;
    if (nextIndex < visibleSteps.length) {
      setCompletedSteps(prev => [...new Set([...prev, currentStep])]);
      setCurrentStep(visibleSteps[nextIndex]);
    }
  };

  const prevStep = () => {
    const prevIndex = visibleStepIndex - 1;
    if (prevIndex >= 0) {
      setCurrentStep(visibleSteps[prevIndex]);
    }
  };

  const canProceed = () => {
    const values = form.getValues();
    switch (currentStep) {
      case 0:
        return values.companyName && 
               values.companyCellphone && isValidCell(values.companyCellphone) &&
               values.companyEmail && isValidEmail(values.companyEmail) &&
               values.desiredAction;
      case 1:
        return values.registrationType;
      case 2:
        return values.fullName && values.cpf && values.birthDate;
      case 3:
        return values.serviceType;
      case 4:
        return values.cancellationName && values.cancellationCpf;
      default:
        return true;
    }
  };

  const onSubmit = async (data: FormData) => {
    if (currentStep !== visibleSteps[visibleSteps.length - 2]) return;
    
    setIsSubmitting(true);
    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      // Store data locally for now (until Supabase is connected)
      localStorage.setItem('gleebem_form_data', JSON.stringify(data));
      
      toast({
        title: "Sucesso!",
        description: "Cadastro enviado com sucesso.",
      });
      
      nextStep();
    } catch (error) {
      toast({
        title: "Erro",
        description: "Ocorreu um erro ao enviar o cadastro. Tente novamente.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderStep = () => {
    switch (currentStep) {
      case 0:
        return <CompanyStep form={form} />;
      case 1:
        return <RegistrationTypeStep form={form} />;
      case 2:
        return <IndividualStep form={form} />;
      case 3:
        return <ServicesStep form={form} />;
      case 4:
        return <CancellationStep form={form} />;
      case 5:
        return <ConfirmationStep form={form} />;
      default:
        return null;
    }
  };

  const StepIcon = steps[currentStep].icon;

  return (
    <div className="min-h-screen bg-background py-8">
      <div className="container max-w-4xl mx-auto px-4">
        {/* Header */}
        <div className="mb-8">
          {/* Desktop Layout */}
          <div className="hidden md:flex items-center justify-between mb-4">
            <div>
              <h1 className="text-4xl font-bold text-foreground mb-2">
                Formulário de Cadastro
              </h1>
              <p className="text-muted-foreground text-lg">
                Plataforma de Telemedicina
              </p>
            </div>
            <div className="flex-shrink-0">
              <BrandLogo variant="light" className="h-16" />
            </div>
          </div>
          
          {/* Mobile Layout */}
          <div className="md:hidden text-center">
            <div className="mb-4">
              <BrandLogo variant="light" className="h-12 mx-auto" />
            </div>
            <h1 className="text-3xl font-bold text-foreground mb-2">
              Formulário de Cadastro
            </h1>
            <p className="text-muted-foreground">
              Plataforma de Telemedicina
            </p>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            {visibleSteps.map((stepIndex, index) => {
              const step = steps[stepIndex];
              const Icon = step.icon;
              const isActive = currentStep === stepIndex;
              const isCompleted = completedSteps.includes(stepIndex);
              
              return (
                <div key={stepIndex} className="flex items-center">
                  <div
                    className={`flex items-center justify-center w-12 h-12 rounded-full border-2 transition-all duration-300 ${
                      isActive
                        ? 'bg-[#4fb8e6] border-transparent text-white shadow-elevated'
                        : isCompleted
                        ? 'bg-secondary border-secondary text-secondary-foreground'
                        : 'bg-background border-border text-muted-foreground'
                    }`}
                  >
                    <Icon size={20} />
                  </div>
                  {index < visibleSteps.length - 1 && (
                    <div
                      className={`w-16 h-0.5 mx-2 transition-colors duration-300 ${
                        isCompleted ? 'bg-secondary' : 'bg-border'
                      }`}
                    />
                  )}
                </div>
              );
            })}
          </div>
          <div className="text-center">
            <h2 className="text-xl font-semibold text-foreground flex items-center justify-center gap-2">
              <StepIcon size={24} />
              {steps[currentStep].title}
            </h2>
          </div>
        </div>

        {/* Form Content */}
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)}>
            <WizardCard className="mb-6">
              {renderStep()}
            </WizardCard>

            {/* Navigation Buttons */}
            {currentStep !== 5 && (
              <div className="flex justify-between">
                <Button
                  type="button"
                  variant="outline"
                  onClick={prevStep}
                disabled={visibleStepIndex === 0}
                className="flex items-center gap-2 border-[#4fb8e6] text-[#4fb8e6] hover:bg-[#4fb8e6] hover:text-white"
              >
                <AppIcon name="back" className="w-4 h-4" />
                Voltar
              </Button>

              <Button
                type={currentStep === visibleSteps[visibleSteps.length - 2] ? 'submit' : 'button'}
                onClick={currentStep === visibleSteps[visibleSteps.length - 2] ? undefined : nextStep}
                disabled={!canProceed() || isSubmitting}
                className="flex items-center gap-2 bg-[#4fb8e6] text-white hover:bg-[#4fb8e6]/80"
              >
                {isSubmitting ? 'Enviando...' : (currentStep === visibleSteps[visibleSteps.length - 2] ? 'Enviar' : 'Próximo')}
                <AppIcon name={currentStep === visibleSteps[visibleSteps.length - 2] ? 'success' : 'next'} className="w-4 h-4" />
              </Button>
            </div>
          )}
          </form>
        </Form>
      </div>
    </div>
  );
}