import React, { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Form } from "@/components/ui/form";
import { WizardCard } from "@/components/ui/wizard-card";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";

import { AppIcon } from "@/components/AppIcon";
import { CompanyStep } from "./wizard-steps/CompanyStep";
import { RegistrationTypeStep } from "./wizard-steps/RegistrationTypeStep";
import { IndividualStep } from "./wizard-steps/IndividualStep";
import { ServicesActivationStep } from "./wizard-steps/ServicesActivationStep";
import { CancellationStep } from "./wizard-steps/CancellationStep";
import { ConfirmationStep } from "./wizard-steps/ConfirmationStep";
import { isValidCPF, isValidEmail, isValidCell, sanitizeDigits } from "@/lib/validations";
import { BrandLogo } from "@/components/BrandLogo";

// Step definitions
type StepId =
  | "empresa" // dados da empresa (etapa 1)
  | "tipoCadastro" // individual x importação
  | "cadastroIndividual" // formulário pessoa (se individual)
  | "servicos" // escolha do plano/telemedicina (SEMPRE para ação 'cadastro')
  | "cancelamento" // dados de cancelamento
  | "confirmacao"; // tela final

const stepMapping = {
  empresa: 0,
  tipoCadastro: 1,
  cadastroIndividual: 2,
  servicos: 3,
  cancelamento: 4,
  confirmacao: 5,
} as const;

const steps = [
  { id: "empresa", title: "Dados da Empresa", icon: "company" },
  { id: "tipoCadastro", title: "Tipo de Cadastro", icon: "users" },
  { id: "cadastroIndividual", title: "Cadastro Individual", icon: "user" },
  { id: "servicos", title: "Serviços para Ativar", icon: "stethoscope" },
  { id: "cancelamento", title: "Cancelamento/Exclusão", icon: "error" },
  { id: "confirmacao", title: "Confirmação", icon: "success" },
];

export const formSchema = z.object({
  // Company data
  companyName: z.string().min(1, "Nome da empresa é obrigatório"),
  companyCellphone: z.string().refine((val) => isValidCell(val), "Informe um celular válido (apenas números)"),
  companyEmail: z
    .string()
    .email("E-mail corporativo inválido")
    .refine((val) => isValidEmail(val), "Informe um e-mail válido"),
  desiredAction: z.enum(["Cadastro", "Cancelamento"]),

  // Registration type
  registrationType: z.enum(["Individual", "Importacao"]),
  uploadFile: z.any().optional(),

  // Individual data
  fullName: z.string().optional(),
  cpf: z
    .string()
    .optional()
    .refine((val) => !val || isValidCPF(val), "CPF inválido"),
  birthDate: z.date().optional(),
  motherName: z.string().optional(),
  gender: z.enum(["Masculino", "Feminino", "Outro"]).optional(),
  cellphone: z
    .string()
    .optional()
    .refine((val) => !val || isValidCell(val), "Informe um celular válido (apenas números)"),
  email: z
    .string()
    .optional()
    .refine((val) => !val || val === "" || isValidEmail(val), "Informe um e-mail válido"),
  address: z.string().optional(),
  neighborhood: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  zipCode: z.string().optional(),
  holderType: z.enum(["Titular", "Dependente"]).optional(),
  holderCpf: z
    .string()
    .optional()
    .refine((val) => !val || isValidCPF(val), "CPF inválido"),

  // Services
  serviceType: z.enum(["plano-completo", "telemedicina"]).optional(),
  telemedicineLevel: z.enum(["Basica", "Intermediaria", "Premium"]).optional(),
  observations: z.string().optional(),

  // Cancellation
  cancellationName: z.string().optional(),
  cancellationCpf: z
    .string()
    .optional()
    .refine((val) => !val || isValidCPF(val), "CPF inválido"),
  cancellationFile: z.any().optional(),
}).refine((data) => {
  // Require uploadFile when desiredAction is "Cadastro" and registrationType is "Importacao"
  if (data.desiredAction === "Cadastro" && data.registrationType === "Importacao") {
    const hasFile = data.uploadFile && (
      data.uploadFile instanceof File ||
      (data.uploadFile instanceof FileList && data.uploadFile.length > 0) ||
      (Array.isArray(data.uploadFile) && data.uploadFile.length > 0)
    );
    return hasFile;
  }
  return true;
}, {
  message: "Arquivo de importação é obrigatório para o tipo Importação",
  path: ["uploadFile"],
});

export type FormData = z.infer<typeof formSchema>;

export function RegistrationWizard() {
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [completedSteps, setCompletedSteps] = useState<number[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [loadingCompanyData, setLoadingCompanyData] = useState(true);
  const { toast } = useToast();

  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      // Remove defaults to avoid auto-selection
      companyName: "",
      companyCellphone: "",
      companyEmail: "",
      desiredAction: undefined as any, // No default selection
      registrationType: undefined as any, // No default selection
      gender: undefined,
      holderType: undefined,
      serviceType: undefined,
      telemedicineLevel: undefined,
    },
  });

  // Buscar dados da empresa ao montar o componente
  useEffect(() => {
    const loadCompanyData = async () => {
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();
        if (!session) return;

        const { data: companies, error } = await supabase
          .from("companies")
          .select("*")
          .eq("user_id", session.user.id)
          .limit(1)
          .single();

        if (error) {
          console.error("Erro ao buscar empresa:", error);
          toast({
            title: "Erro",
            description: "Não foi possível carregar os dados da empresa.",
            variant: "destructive",
          });
          return;
        }

        if (companies) {
          // Preencher automaticamente os campos da empresa
          form.setValue("companyName", companies.name || "");
          form.setValue("companyEmail", companies.email || "");
          form.setValue("companyCellphone", companies.phone || "");
        }
      } catch (error) {
        console.error("Erro ao carregar dados da empresa:", error);
      } finally {
        setLoadingCompanyData(false);
      }
    };

    loadCompanyData();
  }, [form, toast]);

  const watchedDesiredAction = form.watch("desiredAction");
  const watchedRegistrationType = form.watch("registrationType");

  // Validation helpers
  const onlyDigits = (v: string) => (v || "").replace(/\D/g, "");
  const isValidEmailHelper = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i.test(v || "");
  const isValidCellHelper = (v: string) => {
    const d = onlyDigits(v);
    return d.length >= 10 && d.length <= 11;
  };

  // Dynamic step sequence based on form state
  function getStepSequence(): StepId[] {
    const sequence: StepId[] = ["empresa"];

    if (watchedDesiredAction === "Cadastro") {
      sequence.push("tipoCadastro");

      if (watchedRegistrationType === "Individual") {
        sequence.push("cadastroIndividual");
      }

      // ALWAYS include services for registration
      sequence.push("servicos");
    } else if (watchedDesiredAction === "Cancelamento") {
      sequence.push("cancelamento");
    }

    sequence.push("confirmacao");
    return sequence;
  }

  // Step validation
  function isStepValid(stepId: StepId): boolean {
    const values = form.getValues();

    switch (stepId) {
      case "empresa":
        return (
          Boolean(values.companyName) &&
          Boolean(values.companyCellphone) &&
          isValidCellHelper(values.companyCellphone) &&
          Boolean(values.companyEmail) &&
          isValidEmailHelper(values.companyEmail) &&
          Boolean(values.desiredAction)
        );

      case "tipoCadastro":
        return Boolean(values.registrationType);

      case "cadastroIndividual":
        return (
          Boolean(values.fullName) &&
          Boolean(values.cpf) &&
          isValidCPF(values.cpf) &&
          Boolean(values.birthDate) &&
          Boolean(values.cellphone) &&
          isValidCell(values.cellphone)
        );

      case "servicos":
        // Only validate services for registration flow
        if (watchedDesiredAction !== "Cadastro") return true;
        if (!values.serviceType) return false;
        if (values.serviceType === "telemedicina") {
          return Boolean(values.telemedicineLevel);
        }
        return true;

      case "cancelamento":
        return Boolean(values.cancellationName) && Boolean(values.cancellationCpf);

      case "confirmacao":
        return true;

      default:
        return true;
    }
  }

  const stepSequence = getStepSequence();
  const currentStepId = stepSequence[currentStepIndex];
  const currentStep = stepMapping[currentStepId]; // for compatibility with existing components

  // Navigation functions - NEVER skip steps
  const goNext = () => {
    if (!isStepValid(currentStepId)) {
      console.debug(`Cannot advance from ${currentStepId} - validation failed`);
      toast({
        title: "Atenção",
        description: "Preencha todos os campos obrigatórios antes de continuar.",
        variant: "destructive",
      });
      return;
    }

    const nextIndex = currentStepIndex + 1;
    if (nextIndex < stepSequence.length) {
      setCompletedSteps((prev) => [...new Set([...prev, currentStep])]);
      setCurrentStepIndex(nextIndex);
      console.debug(`Advanced to step ${nextIndex}: ${stepSequence[nextIndex]}`);
    }
  };

  const goBack = () => {
    const prevIndex = currentStepIndex - 1;
    if (prevIndex >= 0) {
      setCurrentStepIndex(prevIndex);
      console.debug(`Went back to step ${prevIndex}: ${stepSequence[prevIndex]}`);
    }
  };

  const canProceed = () => {
    return isStepValid(currentStepId);
  };

  // Debug info
  console.debug({
    currentStepId,
    currentStepIndex,
    stepSequence,
    currentStep: currentStep,
    canProceed: canProceed(),
    formValues: form.getValues(),
  });

  // Helper to extract first file from various formats
  const getFirstFile = (raw: unknown): File | undefined => {
    if (!raw) return undefined;
    if (raw instanceof File) return raw;
    if (raw instanceof FileList) return raw.length ? raw[0] : undefined;
    if (Array.isArray(raw)) return raw.length ? (raw[0] as File) : undefined;
    return undefined;
  };

  const onSubmit = async (data: FormData) => {
    // Only allow submission from services or cancellation steps
    if (currentStepId !== "servicos" && currentStepId !== "cancelamento") return;

    setIsSubmitting(true);
    try {
      // Validate importacao requires file
      const isImportacao = data.desiredAction === "Cadastro" && data.registrationType === "Importacao";
      const mainFile = getFirstFile(data.uploadFile);
      
      if (isImportacao && !mainFile) {
        toast({
          title: "Arquivo obrigatório",
          description: "Selecione o arquivo de importação para continuar.",
          variant: "destructive",
        });
        setIsSubmitting(false);
        return;
      }

      // Prepare form data for webhook
      const formDataForWebhook = {
        companyName: data.companyName,
        companyCellphone: data.companyCellphone,
        companyEmail: data.companyEmail,
        desiredAction: data.desiredAction,
        registrationType: data.registrationType,
        fullName: data.fullName,
        cpf: data.cpf,
        birthDate: data.birthDate?.toISOString(),
        motherName: data.motherName,
        gender: data.gender,
        cellphone: data.cellphone,
        email: data.email,
        address: data.address,
        neighborhood: data.neighborhood,
        city: data.city,
        state: data.state,
        zipCode: data.zipCode,
        holderType: data.holderType,
        holderCpf: data.holderCpf,
        serviceType: data.serviceType,
        telemedicineLevel: data.telemedicineLevel,
        observations: data.observations,
        cancellationName: data.cancellationName,
        cancellationCpf: data.cancellationCpf,
      };

      console.log("🚀 Enviando dados para n8n:", formDataForWebhook);

      // Extract files
      const cancelFile = getFirstFile(data.cancellationFile);

      // Validate file requirement for Importacao
      if (isImportacao && !mainFile) {
        toast({
          title: "Arquivo obrigatório",
          description: "Selecione o arquivo de importação para continuar.",
          variant: "destructive",
        });
        setIsSubmitting(false);
        return;
      }

      // Create FormData for upload-and-forward function
      const uploadFormData = new FormData();
      uploadFormData.append('payload', JSON.stringify(formDataForWebhook));

      if (mainFile) {
        uploadFormData.append('file', mainFile);
        console.log(`📎 Attached main file: ${mainFile.name} (${mainFile.size} bytes)`);
      }

      if (cancelFile) {
        uploadFormData.append('cancellation_file', cancelFile);
        console.log(`📎 Attached cancellation file: ${cancelFile.name} (${cancelFile.size} bytes)`);
      }

      // Get Supabase URL and anon key from environment
      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
      const supabaseAnonKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

      if (!supabaseUrl || !supabaseAnonKey) {
        throw new Error('Configuração do Supabase não encontrada');
      }

      // Call upload-and-forward edge function directly with fetch
      const functionUrl = `${supabaseUrl}/functions/v1/upload-and-forward`;
      console.log('📡 Calling upload-and-forward function...');

      const response = await fetch(functionUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${supabaseAnonKey}`,
        },
        body: uploadFormData,
      });

      const responseData = await response.json();
      console.log('📥 Function response:', responseData);

      if (!response.ok || !responseData.ok) {
        const errorMsg = responseData.error || `Erro na comunicação (status ${response.status})`;
        console.error('❌ Function error:', errorMsg);
        
        // Provide specific error messages
        if (response.status === 404 || errorMsg.includes('404')) {
          throw new Error('Webhook n8n não encontrado. Verifique se o workflow está ativo.');
        } else if (errorMsg.includes('Missing N8N_WEBHOOK_URL')) {
          throw new Error('Webhook n8n não configurado. Configure a variável N8N_WEBHOOK_URL.');
        } else if (errorMsg.includes('timeout') || response.status === 504) {
          throw new Error('Timeout na conexão com n8n. Verifique se o serviço está acessível.');
        } else {
          throw new Error(errorMsg);
        }
      }

      console.log('✅ Upload e envio concluídos com sucesso!', responseData);

      // Store data locally as backup
      localStorage.setItem("gleebem_form_data", JSON.stringify(data));

      toast({
        title: "Sucesso!",
        description: "Cadastro enviado com sucesso.",
      });

      goNext();
    } catch (error: any) {
      console.error("❌ Error submitting form:", error);
      
      let errorMessage = "Ocorreu um erro ao enviar o cadastro.";
      let errorTitle = "Erro ao enviar cadastro";
      
      if (error.message?.includes("404") || error.message?.includes("não encontrado")) {
        errorTitle = "Webhook N8N não encontrado";
        errorMessage = "A URL do webhook configurada não existe ou está inativa. Verifique se:\n\n1. O workflow está ativo no n8n\n2. A URL do webhook está correta\n3. O webhook está publicamente acessível";
      } else if (error.message?.includes("Webhook URL not configured") || error.message?.includes("não está configurada")) {
        errorTitle = "Configuração ausente";
        errorMessage = "A variável N8N_WEBHOOK_URL não está configurada. Configure-a nas configurações do projeto.";
      } else if (error.message?.includes("timeout") || error.message?.includes("Timeout")) {
        errorTitle = "Timeout na conexão";
        errorMessage = "O n8n não respondeu a tempo. Verifique se o serviço está rodando e acessível.";
      } else if (error.message) {
        errorMessage = error.message;
      }
      
      toast({
        title: errorTitle,
        description: errorMessage,
        variant: "destructive",
        duration: 10000,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  // sempre dentro do componente, antes do return
  const renderStep = () => {
    switch (currentStep) {
      case 0:
        return <CompanyStep form={form} loadingCompanyData={loadingCompanyData} />;
      case 1:
        return <RegistrationTypeStep form={form} />;
      case 2:
        return <IndividualStep form={form} />;
      case 3:
        return <ServicesActivationStep form={form} />;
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
              <h1 className="text-4xl font-bold text-foreground mb-2">Formulário de Cadastro</h1>
              <p className="text-muted-foreground text-lg">Plataforma de Telemedicina</p>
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
            <h1 className="text-3xl font-bold text-foreground mb-2">Formulário de Cadastro</h1>
            <p className="text-muted-foreground">Plataforma de Telemedicina</p>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            {stepSequence.map((stepId, index) => {
              const step = steps[stepMapping[stepId]];
              const isActive = index === currentStepIndex;
              const isCompleted = completedSteps.includes(stepMapping[stepId]);

              return (
                <div key={stepId} className="flex items-center">
                  <div
                    className={`flex items-center justify-center w-12 h-12 rounded-full border-2 transition-all duration-300 ${
                      isActive
                        ? "bg-[#4fb8e6] border-transparent text-white shadow-elevated"
                        : isCompleted
                          ? "bg-secondary border-secondary text-secondary-foreground"
                          : "bg-background border-border text-muted-foreground"
                    }`}
                  >
                    <AppIcon name={step.icon as any} className="w-5 h-5" />
                  </div>
                  {index < stepSequence.length - 1 && (
                    <div
                      className={`w-16 h-0.5 mx-2 transition-colors duration-300 ${
                        isCompleted ? "bg-secondary" : "bg-border"
                      }`}
                    />
                  )}
                </div>
              );
            })}
          </div>
          <div className="text-center">
            <h2 className="text-xl font-semibold text-foreground flex items-center justify-center gap-2">
              <AppIcon name={steps[currentStep].icon as any} className="w-6 h-6" />
              {steps[currentStep].title}
            </h2>
          </div>
        </div>

        {/* Form Content */}
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)}>
            <WizardCard className="mb-6">{renderStep()}</WizardCard>

            {/* Navigation Buttons */}
            {/* Navigation Buttons */}
            <div className="flex justify-between">
              {currentStepIndex > 0 && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={goBack}
                  className="flex items-center gap-2 border-[#4fb8e6] text-[#4fb8e6] hover:bg-[#4fb8e6] hover:text-white"
                >
                  <AppIcon name="back" className="w-4 h-4" />
                  Voltar
                </Button>
              )}

              {currentStepIndex === 0 && <div />}

              {currentStepId === "servicos" || currentStepId === "cancelamento" ? (
                <Button
                  type="submit"
                  disabled={!canProceed() || isSubmitting}
                  className="flex items-center gap-2 bg-[#4fb8e6] text-white hover:bg-[#4fb8e6]/80 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isSubmitting ? "Enviando..." : "Enviar"}
                  <AppIcon name="success" className="w-4 h-4" />
                </Button>
              ) : currentStepId === "confirmacao" ? (
                <Button
                  type="button"
                  onClick={() => {
                    form.reset();
                    setCurrentStepIndex(0);
                    setCompletedSteps([]);
                  }}
                  className="flex items-center gap-2 bg-[#4fb8e6] text-white hover:bg-[#4fb8e6]/80"
                >
                  Novo Cadastro
                  <AppIcon name="success" className="w-4 h-4" />
                </Button>
              ) : (
                <Button
                  type="button"
                  onClick={goNext}
                  disabled={!canProceed()}
                  className="flex items-center gap-2 bg-[#4fb8e6] text-white hover:bg-[#4fb8e6]/80 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Próximo
                  <AppIcon name="next" className="w-4 h-4" />
                </Button>
              )}
            </div>
          </form>
        </Form>
      </div>
    </div>
  );
}
