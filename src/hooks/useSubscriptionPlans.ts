import { useState, useEffect } from "react";
import { supabase } from "../integrations/supabase/client";
import { CHECKOUT_PLANS, type CheckoutPlan } from "../lib/checkoutPlans";
import type { Json } from "../integrations/supabase/types";

export interface SubscriptionPlan {
  id: string;
  name: string;
  code: string;
  description: string | null;
  price_holder: number;
  price_dependent: number;
  max_dependents: number;
  max_consultations: number | null;
  benefits: string[];
  is_active: boolean;
  is_featured: boolean;
  display_order: number;
  highlight_color: string | null;
  created_at: string;
  updated_at: string;
}

function formatBRL(value: number): string {
  return `R$ ${value.toFixed(2).replace(".", ",")}`;
}

function castBenefits(raw: Json | null): string[] {
  if (Array.isArray(raw)) return raw.filter((b): b is string => typeof b === "string");
  return [];
}

function rowToSubscriptionPlan(row: any): SubscriptionPlan {
  return {
    ...row,
    price_holder: Number(row.price_holder),
    price_dependent: Number(row.price_dependent),
    benefits: castBenefits(row.benefits),
  };
}

export function mapToCheckoutPlan(p: SubscriptionPlan): CheckoutPlan {
  return {
    key: p.code,
    name: p.name,
    price: p.price_holder,
    priceLabel: formatBRL(p.price_holder),
    depPrice: p.price_dependent,
    depPriceLabel: formatBRL(p.price_dependent),
    maxDependents: p.max_dependents,
    highlight: p.is_featured,
    features: p.benefits,
  };
}

const fallbackPlans: SubscriptionPlan[] = Object.values(CHECKOUT_PLANS).map((p) => ({
  id: p.key,
  name: p.name,
  code: p.key,
  description: null,
  price_holder: p.price,
  price_dependent: p.depPrice,
  max_dependents: p.maxDependents,
  max_consultations: null,
  benefits: p.features,
  is_active: true,
  is_featured: !!p.highlight,
  display_order: p.key === "basic" ? 1 : p.key === "intermediate" ? 2 : 3,
  highlight_color: null,
  created_at: "",
  updated_at: "",
}));

export function useSubscriptionPlans(includeInactive = false) {
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function fetch() {
      setLoading(true);
      try {
        let query = supabase
          .from("subscription_plans")
          .select("*")
          .order("display_order", { ascending: true });

        if (!includeInactive) {
          query = query.eq("is_active", true);
        }

        const { data, error: err } = await query;

        if (cancelled) return;

        if (err) {
          console.error("Error fetching plans:", err);
          setError(err.message);
          setPlans(fallbackPlans.filter((p) => includeInactive || p.is_active));
        } else if (data && data.length > 0) {
          setPlans(data.map(rowToSubscriptionPlan));
          setError(null);
        } else {
          // Empty table Ã¢â‚¬â€ use fallback
          setPlans(fallbackPlans.filter((p) => includeInactive || p.is_active));
          setError(null);
        }
      } catch (e: any) {
        if (!cancelled) {
          setError(e.message);
          setPlans(fallbackPlans.filter((p) => includeInactive || p.is_active));
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    fetch();
    return () => { cancelled = true; };
  }, [includeInactive]);

  return { plans, loading, error };
}
