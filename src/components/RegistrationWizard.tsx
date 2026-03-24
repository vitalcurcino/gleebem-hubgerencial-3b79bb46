import React, { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "./ui/button";
import { Form } from "./ui/form";
import { WizardCard } from "./ui/wizard-card";
import { useToast } from "../hooks/use-toast";
import { supabase } from "../integrations/supabase/client";

import { AppIcon } from "./AppIcon";
import { CompanyStep } from "./wizard-steps/CompanyStep";
import { RegistrationTypeStep } from "./wizard-steps/RegistrationTypeStep";
import { IndividualStep } from "./wizard-steps/IndividualStep";
import { ServicesActivationStep } from "./wizard-steps/ServicesActivationStep";
import { CancellationStep } from "./wizard-steps/CancellationStep";
import { ConfirmationStep } from "./wizard-steps/ConfirmationStep";
import { isValidCPF, isValidEmail, isValidCell } from "../lib/validations";
import { BrandLogo } from "./BrandLogo";

// Step definitions
type StepId =
  | "empresa" // dados da empresa (etapa 1)
  | "tipoCadastro" // individual x importaÃƒÂ§ÃƒÂ£o
  | "cadastroIndividual" // formulÃƒÂ¡rio pessoa (se individual)
  | "servicos" // escolha do plano/telemedicina (SEMPRE para aÃƒÂ§ÃƒÂ£o 'cadastro')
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
  { id: "servicos", title: "ServiÃƒÂ§os para Ativar", icon: "stethoscope" },
  { id: "cancelamento", title: "Cancelamento/ExclusÃƒÂ£o", icon: "error" },
  { id: "confirmacao", title: "ConfirmaÃƒÂ§ÃƒÂ£o", icon: "success" },
];

export const formSchema = z
  .object({
    // Company data
    companyName: z.string().min(1, "Nome da empresa ÃƒÂ© obrigatÃƒÂ³rio"),
    companyCellphone: z.string().refine((val) => isValidCell(val), "Informe um celular vÃƒÂ¡lido (apenas nÃƒÂºmeros)"),
    companyEmail: z
      .string()
      .email("E-mail corporativo invÃƒÂ¡lido")
      .refine((val) => isValidEmail(val), "Informe um e-mail vÃƒÂ¡lido"),
    desiredAction: z.enum(["Cadastro", "Cancelamento"]),

    // Registration type
    registrationType: z.enum(["Individual", "Importacao"]),
    uploadFile: z.any().optional(),

    // Individual data
    fullName: z.string().optional(),
    cpf: z
      .string()
      .optional()
      .refine((val) => !val || isValidCPF(val), "CPF invÃƒÂ¡lido"),
    birthDate: z.date().optional(),
    motherName: z.string().optional(),
    gender: z.enum(["Masculino", "Feminino", "Outro"]).optional(),
    cellphone: z
      .string()
      .optional()
      .refine((val) => !val || isValidCell(val), "Informe um celular vÃƒÂ¡lido (apenas nÃƒÂºmeros)"),
    email: z
      .string()
      .optional()
      .refine((val) => !val || val === "" || isValidEmail(val), "Informe um e-mail vÃƒÂ¡lido"),
    address: z.string().optional(),
    neighborhood: z.string().optional(),
    city: z.string().optional(),
    state: z.string().optional(),
    zipCode: z.string().optional(),
    holderType: z.enum(["Titular", "Dependente"]).optional(),
    holderCpf: z
      .string()
      .optional()
      .refine((val) => !val || isValidCPF(val), "CPF invÃƒÂ¡lido"),

    // Services
    serviceType: z.enum(["plano-completo", "telemedicina"]).optional(),
    telemedicineLevel: z.enum(["Basica", "Intermediaria", "Premium"]).optional(),
    observations: z.string().optional(),

    // Cancellation
    cancellationName: z.string().optional(),
    cancellationCpf: z
      .string()
      .optional()
      .refine((val) => !val || isValidCPF(val), "CPF invÃƒÂ¡lido"),
    cancellationFile: z.any().optional(),
  })
  // Ã°Å¸â€â€™ Regra: arquivo obrigatÃƒÂ³rio quando Cadastro + Importacao
  .superRefine((values, ctx) => {
    if (values.desiredAction === "Cadastro" && values.registrationType === "Importacao") {
      const raw = (values as any).uploadFile;
      const hasFile =
        raw instanceof File || (raw instanceof FileList && raw.length > 0) || (Array.isArray(raw) && raw.length > 0);
      if (!hasFile) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["uploadFile"],
          message: "Selecione o arquivo de importaÃƒÂ§ÃƒÂ£o.",
        });
      }
    }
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
      companyName: "",
      companyCellphone: "",
      companyEmail: "",
      desiredAction: undefined as any,
      registrationType: undefined as any,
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
        if (!session) {
          setLoadingCompanyData(false);
          return;
        }

        // Primeiro, buscar o perfil do usuÃƒÂ¡rio para obter o company_id
        const { data: profile, error: profileError } = await supabase
          .from("profiles")
          .select("company_id")
          .eq("id", session.user.id)
          .single();

        if (profileError) {
          console.error("Erro ao buscar perfil:", profileError);
          setLoadingCompanyData(false);
          return;
        }

        // Se o usuÃƒÂ¡rio tem uma empresa vinculada, buscar os dados dela
        if (profile?.company_id) {
          const { data: company, error: companyError } = await supabase
            .from("companies")
            .select("*")
            .eq("id", profile.company_id)
            .single();

          if (companyError) {
            console.error("Erro ao buscar empresa:", companyError);
          } else if (company) {
            form.setValue("companyName", company.name || "");
            form.setValue("companyEmail", company.email || "");
            form.setValue("companyCellphone", company.phone || "");
          }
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
  const currentStep = stepMapping[currentStepId];

  // Navigation functions - NEVER skip steps
  const goNext = () => {
    if (!isStepValid(currentStepId)) {
      console.debug(`Cannot advance from ${currentStepId} - validation failed`);
      toast({
        title: "AtenÃƒÂ§ÃƒÂ£o",
        description: "Preencha todos os campos obrigatÃƒÂ³rios antes de continuar.",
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

  const canProceed = () => isStepValid(currentStepId);

  // Debug info
  console.debug({
    currentStepId,
    currentStepIndex,
    stepSequence,
    currentStep: currentStep,
    canProceed: canProceed(),
    formValues: form.getValues(),
  });

  const onSubmit = async (data: FormData) => {
    // SÃƒÂ³ permite submit nas etapas corretas
    if (currentStepId !== "servicos" && currentStepId !== "cancelamento") return;

    setIsSubmitting(true);
    try {
      // Helper para extrair primeiro File (File | FileList | File[])
      const firstFile = (raw?: unknown): File | undefined => {
        if (!raw) return undefined;
        if (raw instanceof File) return raw;
        if (raw instanceof FileList) return raw.length ? raw[0] : undefined;
        if (Array.isArray(raw)) return raw.length ? (raw[0] as File) : undefined;
        return undefined;
      };

      // Buscar serviÃƒÂ§os contratados pela empresa
      let contractedServices: string[] = [];
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (session) {
          const { data: profile } = await supabase
            .from("profiles")
            .select("company_id")
            .eq("id", session.user.id)
            .single();

          if (profile?.company_id) {
            const { data: company } = await supabase
              .from("companies")
              .select("*")
              .eq("id", profile.company_id)
              .single();

            if (company) {
              const { data: allServices } = await supabase
                .from("services")
                .select("name")
                .eq("is_active", true)
                .neq("name", "Plano Completo");

              const serviceFieldMapping: Record<string, string> = {
                "Telemedicina BÃƒÂ¡sica": "services_telemedicina_basica",
                "Telemedicina IntermediÃƒÂ¡ria": "services_telemedicina_intermediaria",
                "Telemedicina Premium": "services_telemedicina_premium",
                "Rede SaÃƒÂºde Familiar": "services_rede_saude_familiar",
                "Seguro AP": "services_seguro_ap",
                "Seguro Plano Funeral": "services_seguro_plano_funeral",
                "Plano OdontolÃƒÂ³gico": "services_plano_odontologico",
                "Checkup MÃƒÂ©dico Anual": "services_checkup_medico_anual",
              };

              contractedServices = (allServices || [])
                .filter((service) => {
                  const fieldName = serviceFieldMapping[service.name];
                  return fieldName && company[fieldName] === true;
                })
                .map((service) => service.name);
            }
          }
        }
      } catch (error) {
        console.error("Erro ao buscar serviÃƒÂ§os contratados:", error);
      }

      // Payload JSON que acompanha o arquivo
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
        contractedServices: contractedServices,
      };

      // Extrai arquivos
      const mainFile = firstFile((data as any).uploadFile);
      const cancelFile = firstFile((data as any).cancellationFile);

      // Regra de obrigatoriedade jÃƒÂ¡ no schema; aqui sÃƒÂ³ reforÃƒÂ§amos UX
      if (data.desiredAction === "Cadastro" && data.registrationType === "Importacao" && !mainFile) {
        toast({
          title: "Arquivo obrigatÃƒÂ³rio",
          description: "Selecione o arquivo de importaÃƒÂ§ÃƒÂ£o antes de enviar.",
          variant: "destructive",
        });
        setIsSubmitting(false);
        return;
      }

      // Monta MULTIPART para a funÃƒÂ§ÃƒÂ£o
      const fd = new FormData();
      fd.append("payload", JSON.stringify(formDataForWebhook));
      if (mainFile) fd.append("file", mainFile, mainFile.name);
      if (cancelFile) fd.append("cancellation_file", cancelFile, cancelFile.name);

      // Construir URL absoluta para a Edge Function
      const functionsUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/upload-and-forward`;

      // Obter token de autenticaÃƒÂ§ÃƒÂ£o
      const { data: { session } } = await supabase.auth.getSession();
      
      // Chamada ÃƒÂ  Edge Function com fetch
      const res = await fetch(functionsUrl, {
        method: "POST",
        headers: session?.access_token
          ? { Authorization: `Bearer ${session.access_token}` }
          : undefined,
        body: fd,
      });

      // Verificar se a resposta ÃƒÂ© JSON (e nÃƒÂ£o HTML)
      const contentType = res.headers.get("content-type") || "";
      if (!contentType.includes("application/json")) {
        const text = await res.text();
        console.error("Resposta inesperada da funÃƒÂ§ÃƒÂ£o:", text.slice(0, 300));
        throw new Error("FunÃƒÂ§ÃƒÂ£o nÃƒÂ£o respondeu JSON Ã¢â‚¬â€ verifique o caminho da rota.");
      }

      // Parsear resposta JSON
      const responseData = await res.json();
      if (!responseData?.ok) {
        throw new Error(responseData?.error || "Falha desconhecida na funÃƒÂ§ÃƒÂ£o");
      }

      // Backup local e sucesso
      localStorage.setItem("gleebem_form_data", JSON.stringify(data));
      toast({ title: "Sucesso!", description: "Cadastro enviado com sucesso." });
      goNext();
    } catch (error) {
      console.error("Erro ao enviar cadastro:", error);
      toast({
        title: "Erro",
        description: error instanceof Error ? error.message : "Ocorreu um erro ao enviar o cadastro. Tente novamente.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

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

  return (
    <div className="min-h-screen bg-background py-8">
      <div className="container max-w-4xl mx-auto px-4">
        {/* Header */}
        <div className="mb-8">
          {/* Desktop Layout */}
          <div className="hidden md:flex items-center justify-between mb-4">
            <div>
              <h1 className="text-4xl font-bold text-foreground mb-2">FormulÃƒÂ¡rio de Cadastro</h1>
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
            <h1 className="text-3xl font-bold text-foreground mb-2">FormulÃƒÂ¡rio de Cadastro</h1>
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
                        ? "bg-[#0966ff] border-transparent text-white shadow-elevated"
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
            <div className="flex justify-between">
              {currentStepIndex > 0 && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={goBack}
                  className="flex items-center gap-2 border-[#0966ff] text-[#0966ff] hover:bg-[#0966ff] hover:text-white"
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
                  className="flex items-center gap-2 bg-[#0966ff] text-white hover:bg-[#0966ff]/80 disabled:opacity-50 disabled:cursor-not-allowed"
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
                  className="flex items-center gap-2 bg-[#0966ff] text-white hover:bg-[#0966ff]/80"
                >
                  Novo Cadastro
                  <AppIcon name="success" className="w-4 h-4" />
                </Button>
              ) : (
                <Button
                  type="button"
                  onClick={goNext}
                  disabled={!canProceed()}
                  className="flex items-center gap-2 bg-[#0966ff] text-white hover:bg-[#0966ff]/80 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  PrÃƒÂ³ximo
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
