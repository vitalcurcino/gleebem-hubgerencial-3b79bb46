export interface CheckoutPlan {
  key: string;
  name: string;
  price: number;
  priceLabel: string;
  depPrice: number;
  depPriceLabel: string;
  maxDependents: number;
  highlight?: boolean;
  features: string[];
}

export const CHECKOUT_PLANS: Record<string, CheckoutPlan> = {
  basic: {
    key: "basic",
    name: "Básico",
    price: 29.9,
    priceLabel: "R$ XX,90",
    depPrice: 19.9,
    depPriceLabel: "R$ XX,90",
    maxDependents: 3,
    features: [
      "Clínico geral",
      "2 consultas/mês",
      "Até 3 dependentes",
      "Receitas digitais",
      "Atestados digitais",
    ],
  },
  intermediate: {
    key: "intermediate",
    name: "Intermediário",
    price: 49.9,
    priceLabel: "R$ XX,90",
    depPrice: 29.9,
    depPriceLabel: "R$ XX,90",
    maxDependents: 5,
    highlight: true,
    features: [
      "Clínico geral",
      "Especialistas",
      "4 consultas/mês",
      "Até 5 dependentes",
      "Chat com médico",
      "Receitas digitais",
      "Atestados digitais",
    ],
  },
  premium: {
    key: "premium",
    name: "Premium",
    price: 79.9,
    priceLabel: "R$ XX,90",
    depPrice: 39.9,
    depPriceLabel: "R$ XX,90",
    maxDependents: 5,
    features: [
      "Clínico geral",
      "Especialistas",
      "Saúde Mental",
      "Consultas ilimitadas",
      "Até 5 dependentes",
      "Chat com médico",
      "Check-up anual",
      "Receitas digitais",
      "Atestados digitais",
    ],
  },
};

export const getPlan = (key: string): CheckoutPlan =>
  CHECKOUT_PLANS[key] || CHECKOUT_PLANS.basic;
