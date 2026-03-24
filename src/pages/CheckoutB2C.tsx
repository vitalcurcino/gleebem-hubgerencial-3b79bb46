import { useState } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { CheckoutStepper } from "../components/checkout/CheckoutStepper";
import { CheckoutOrderSummary, type Dependent } from "../components/checkout/CheckoutOrderSummary";
import { CheckoutStep1Auth, type Step1Data } from "../components/checkout/CheckoutStep1Auth";
import { CheckoutStep2Buyer, type BuyerData } from "../components/checkout/CheckoutStep2Buyer";
import { CheckoutStep3Payment } from "../components/checkout/CheckoutStep3Payment";
import { useIsMobile } from "../hooks/use-mobile";
import { Skeleton } from "../components/ui/skeleton";
import { useSubscriptionPlans, mapToCheckoutPlan } from "../hooks/useSubscriptionPlans";

export default function CheckoutB2C() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const planKey = searchParams.get("plano") || "";
  const isMobile = useIsMobile();

  const { plans, loading } = useSubscriptionPlans();

  const [step, setStep] = useState(1);
  const [userData, setUserData] = useState<Step1Data | null>(null);
  const [buyerData, setBuyerData] = useState<BuyerData | null>(null);
  const [dependents, setDependents] = useState<Dependent[]>([]);

  // Resolve plan from DB data
  const selectedDbPlan = plans.find((p) => p.code === planKey) || plans[0] || null;
  const plan = selectedDbPlan ? mapToCheckoutPlan(selectedDbPlan) : null;

  const handleStep1Complete = (data: Step1Data) => {
    setUserData(data);
    setStep(2);
  };

  const handleStep2Complete = (data: BuyerData) => {
    setBuyerData(data);
    setStep(3);
  };

  const handleStep3Complete = (paymentMethod: "card" | "pix") => {
    navigate("/assinatura/b2c/checkout/sucesso", {
      state: {
        cpf: buyerData?.cpf || userData?.cpf || "",
        dependents,
        paymentMethod,
      },
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-white">
        <CheckoutStepper currentStep={1} />
        <div className="max-w-6xl mx-auto px-4 py-8">
          <div className="flex flex-col lg:flex-row gap-8">
            <div className="flex-1 lg:max-w-[60%] space-y-4">
              <Skeleton className="h-8 w-48" />
              <Skeleton className="h-4 w-64" />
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

  const sidebar = (
    <CheckoutOrderSummary plan={plan} dependents={dependents} />
  );

  return (
    <div className="min-h-screen bg-white">
      <CheckoutStepper currentStep={step} />

      <div className="max-w-6xl mx-auto px-4 py-8">
        {isMobile && sidebar}

        <div className="flex flex-col lg:flex-row gap-8">
          <main className="flex-1 lg:max-w-[60%]">
            {step === 1 && <CheckoutStep1Auth onComplete={handleStep1Complete} />}
            {step === 2 && userData && (
              <CheckoutStep2Buyer
                userData={userData}
                plan={plan}
                dependents={dependents}
                onDependentsChange={setDependents}
                onComplete={handleStep2Complete}
              />
            )}
            {step === 3 && buyerData && (
              <CheckoutStep3Payment
                buyerData={buyerData}
                onComplete={handleStep3Complete}
              />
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
