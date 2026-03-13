import { useState } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { getPlan } from "@/lib/checkoutPlans";
import { CheckoutStepper } from "@/components/checkout/CheckoutStepper";
import { CheckoutOrderSummary, type Dependent } from "@/components/checkout/CheckoutOrderSummary";
import { CheckoutStep1Auth, type Step1Data } from "@/components/checkout/CheckoutStep1Auth";
import { CheckoutStep2Buyer, type BuyerData } from "@/components/checkout/CheckoutStep2Buyer";
import { CheckoutStep3Payment } from "@/components/checkout/CheckoutStep3Payment";
import { useIsMobile } from "@/hooks/use-mobile";

export default function CheckoutB2C() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const planKey = searchParams.get("plano") || "basic";
  const plan = getPlan(planKey);

  const [step, setStep] = useState(1);
  const [userData, setUserData] = useState<Step1Data | null>(null);
  const [buyerData, setBuyerData] = useState<BuyerData | null>(null);
  const [dependents, setDependents] = useState<Dependent[]>([]);
  const isMobile = useIsMobile();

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
