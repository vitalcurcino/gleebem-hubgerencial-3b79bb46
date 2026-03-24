import { useState } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { CheckoutB2BStepper } from "../components/checkout/CheckoutB2BStepper";
import { CheckoutB2BOrderSummary } from "../components/checkout/CheckoutB2BOrderSummary";
import { CheckoutB2BPayment } from "../components/checkout/CheckoutB2BPayment";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Skeleton } from "../components/ui/skeleton";
import { useIsMobile } from "../hooks/use-mobile";
import { formatCPF, formatPhone, formatDate, onlyDigits } from "../lib/validations";
import { useSubscriptionPlans, mapToCheckoutPlan } from "../hooks/useSubscriptionPlans";

const inputClass = "border-border rounded-lg focus-visible:ring-primary";

function StepEmpresa({ onComplete }: { onComplete: (data: { nomeFantasia: string; cnpj: string; lives: number }) => void }) {
  const [nomeFantasia, setNomeFantasia] = useState("Empresa Demo LTDA");
  const [cnpj, setCnpj] = useState("12.345.678/0001-90");
  const [lives, setLives] = useState("50");

  const handleSubmit = () => {
    onComplete({ nomeFantasia, cnpj, lives: parseInt(lives) || 10 });
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-foreground">Dados da Empresa</h2>
        <p className="text-sm text-muted-foreground mt-1">Informações básicas da empresa.</p>
      </div>
      <div className="space-y-4">
        <div className="space-y-1.5">
          <Label>Nome Fantasia</Label>
          <Input value={nomeFantasia} onChange={(e) => setNomeFantasia(e.target.value)} className={inputClass} />
        </div>
        <div className="space-y-1.5">
          <Label>CNPJ</Label>
          <Input value={cnpj} onChange={(e) => setCnpj(e.target.value)} className={inputClass} />
        </div>
        <div className="space-y-1.5">
          <Label>Quantidade de vidas</Label>
          <Input type="number" min={1} value={lives} onChange={(e) => setLives(e.target.value)} className={inputClass} />
        </div>
      </div>
      <Button onClick={handleSubmit} className="w-full" size="lg">Continuar</Button>
    </div>
  );
}

interface ResponsavelData {
  name: string;
  cpf: string;
  email: string;
  phone: string;
  birthDate: string;
  sex: string;
}

function StepResponsavel({ onComplete }: { onComplete: (data: ResponsavelData) => void }) {
  const [name, setName] = useState("João da Silva");
  const [cpf, setCpf] = useState("123.456.789-00");
  const [email, setEmail] = useState("joao@empresa.com");
  const [phone, setPhone] = useState("11 99999-0000");
  const [birthDate, setBirthDate] = useState("01/01/1985");
  const [sex, setSex] = useState("M");

  const handleSubmit = () => {
    onComplete({ name, cpf, email, phone, birthDate, sex });
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-foreground">Responsável pela conta</h2>
        <p className="text-sm text-muted-foreground mt-1">Dados do responsável pela contratação.</p>
      </div>
      <div className="space-y-4">
        <div className="space-y-1.5">
          <Label>Nome completo</Label>
          <Input value={name} onChange={(e) => setName(e.target.value)} className={inputClass} />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label>CPF</Label>
            <Input value={cpf} onChange={(e) => setCpf(formatCPF(e.target.value))} maxLength={14} className={inputClass} />
          </div>
          <div className="space-y-1.5">
            <Label>Data de nascimento</Label>
            <Input value={birthDate} onChange={(e) => setBirthDate(formatDate(e.target.value))} maxLength={10} className={inputClass} />
          </div>
        </div>
        <div className="space-y-1.5">
          <Label>E-mail</Label>
          <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass} />
        </div>
        <div className="space-y-1.5">
          <Label>Telefone</Label>
          <Input value={phone} onChange={(e) => setPhone(formatPhone(e.target.value))} maxLength={13} className={inputClass} />
        </div>
      </div>
      <Button onClick={handleSubmit} className="w-full" size="lg">Continuar</Button>
    </div>
  );
}

export default function CheckoutB2B() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const planKey = searchParams.get("plano") || "";
  const isMobile = useIsMobile();

  const { plans, loading } = useSubscriptionPlans();

  const [step, setStep] = useState(1);
  const [empresaData, setEmpresaData] = useState<{ nomeFantasia: string; cnpj: string; lives: number } | null>(null);
  const [responsavelData, setResponsavelData] = useState<ResponsavelData | null>(null);

  const selectedDbPlan = plans.find((p) => p.code === planKey) || plans.find((p) => p.is_featured) || plans[0] || null;
  const plan = selectedDbPlan ? mapToCheckoutPlan(selectedDbPlan) : null;

  const lives = empresaData?.lives || 50;

  const handleStep1 = (data: { nomeFantasia: string; cnpj: string; lives: number }) => {
    setEmpresaData(data);
    setStep(2);
  };

  const handleStep2 = (data: ResponsavelData) => {
    setResponsavelData(data);
    setStep(3);
  };

  const handleStep3 = (method: "card" | "pix" | "boleto") => {
    navigate("/assinatura/b2b/checkout/sucesso", {
      state: {
        nomeFantasia: empresaData?.nomeFantasia || "Empresa",
        responsavelEmail: responsavelData?.email || "",
        paymentMethod: method,
        lives,
      },
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-white">
        <CheckoutB2BStepper currentStep={1} />
        <div className="max-w-6xl mx-auto px-4 py-8">
          <div className="flex flex-col lg:flex-row gap-8">
            <div className="flex-1 lg:max-w-[60%] space-y-4">
              <Skeleton className="h-8 w-48" />
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
            <div className="lg:w-[40%]">
              <Skeleton className="h-64 w-full rounded-xl" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!plan) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <p className="text-muted-foreground">Plano não encontrado.</p>
      </div>
    );
  }

  const sidebar = <CheckoutB2BOrderSummary plan={plan} lives={lives} />;

  return (
    <div className="min-h-screen bg-white">
      <CheckoutB2BStepper currentStep={step} />

      <div className="max-w-6xl mx-auto px-4 py-8">
        {isMobile && sidebar}

        <div className="flex flex-col lg:flex-row gap-8">
          <main className="flex-1 lg:max-w-[60%]">
            {step === 1 && <StepEmpresa onComplete={handleStep1} />}
            {step === 2 && <StepResponsavel onComplete={handleStep2} />}
            {step === 3 && responsavelData && (
              <CheckoutB2BPayment responsavel={responsavelData} onComplete={handleStep3} />
            )}
          </main>

          {!isMobile && (
            <div className="lg:w-[40%]">{sidebar}</div>
          )}
        </div>
      </div>
    </div>
  );
}
