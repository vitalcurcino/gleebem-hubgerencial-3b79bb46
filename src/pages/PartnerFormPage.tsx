import { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { BrandLogo } from "@/components/BrandLogo";
import { supabase } from "@/integrations/supabase/client";
import { Loader2, AlertCircle, Shield, Clock, Users } from "lucide-react";

// Partner form page - handles /pf/:slug routes
// Submits registrations via the public-vida-registration edge function
// with partner_form_id for tracking

interface PartnerFormData {
  id: string;
  slug: string;
  name: string;
  partner_user_id: string;
  partner_company_id: string | null;
  welcome_message: string | null;
  allow_multiple_registrations: boolean | null;
  show_services_selection: boolean | null;
  default_action_type: string | null;
  preset_services: any;
  is_active: boolean | null;
  partner_companies?: { name: string; cnpj: string | null } | null;
}

const PartnerFormPage = () => {
  const { slug } = useParams<{ slug: string }>();
  const [form, setForm] = useState<PartnerFormData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  // Form state
  const [formValues, setFormValues] = useState({
    fullName: "",
    cpf: "",
    birthDate: "",
    motherName: "",
    gender: "",
    cellphone: "",
    email: "",
    address: "",
    neighborhood: "",
    city: "",
    state: "",
    zipCode: "",
  });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const loadForm = async () => {
      if (!slug) { setError("Formulário não encontrado."); setLoading(false); return; }

      const { data, error: formError } = await supabase
        .from("partner_forms")
        .select("*, partner_companies(name, cnpj)")
        .eq("slug", slug)
        .eq("is_active", true)
        .maybeSingle();

      if (formError || !data) {
        setError("Formulário não encontrado ou expirado.");
        setLoading(false);
        return;
      }

      setForm(data);
      setLoading(false);
    };
    loadForm();
  }, [slug]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;
    setSubmitting(true);

    try {
      const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
      const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

      const response = await fetch(`${SUPABASE_URL}/functions/v1/public-vida-registration`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "apikey": SUPABASE_ANON_KEY,
        },
        body: JSON.stringify({
          partnerFormId: form.id,
          registrations: [{
            ...formValues,
            actionType: form.default_action_type || "cadastro",
            registrationType: "individual",
            selectedServices: Array.isArray(form.preset_services) ? form.preset_services : [],
          }],
        }),
      });

      const result = await response.json();
      if (result.ok) {
        setSubmitted(true);
      } else {
        throw new Error(result.error || "Erro ao enviar cadastro");
      }
    } catch (e: any) {
      alert(e.message || "Erro ao enviar. Tente novamente.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-primary/5 via-background to-secondary/20 flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-muted-foreground font-medium">Carregando formulário...</p>
        </div>
      </div>
    );
  }

  if (error || !form) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-destructive/5 via-background to-secondary/20 flex items-center justify-center p-4">
        <div className="w-full max-w-md text-center">
          <BrandLogo className="h-10 mx-auto mb-8" />
          <div className="bg-card rounded-2xl shadow-xl p-8 border border-border">
            <AlertCircle className="h-12 w-12 text-destructive mx-auto mb-4" />
            <h2 className="text-xl font-semibold mb-2">Formulário indisponível</h2>
            <p className="text-muted-foreground">{error || "Formulário não encontrado"}</p>
          </div>
        </div>
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-primary/5 via-background to-secondary/20 flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="w-full max-w-md text-center"
        >
          <BrandLogo className="h-10 mx-auto mb-8" />
          <div className="bg-card rounded-2xl shadow-xl p-8 border border-border">
            <div className="w-16 h-16 bg-green-500/10 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="h-8 w-8 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <h2 className="text-xl font-semibold mb-2">Cadastro enviado!</h2>
            <p className="text-muted-foreground">
              Seus dados foram enviados com sucesso. Em breve você receberá uma confirmação.
            </p>
            <button
              className="mt-6 text-sm text-primary hover:underline"
              onClick={() => setSubmitted(false)}
            >
              Cadastrar outra pessoa
            </button>
          </div>
        </motion.div>
      </div>
    );
  }

  const companyName = form.partner_companies?.name || form.name;

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/5 via-background to-secondary/20">
      <header className="sticky top-0 z-50 bg-background/80 backdrop-blur-xl border-b border-border/50">
        <div className="container mx-auto px-4 py-4 flex items-center justify-center">
          <BrandLogo className="h-9" />
        </div>
      </header>

      <div className="bg-secondary/30 border-b border-border/30">
        <div className="container mx-auto px-4 py-3">
          <div className="flex items-center justify-center gap-6 text-xs text-muted-foreground">
            <div className="flex items-center gap-1.5">
              <Shield className="h-3.5 w-3.5 text-primary" />
              <span>Dados protegidos</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-primary" />
              <span>~2 minutos</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Users className="h-3.5 w-3.5 text-primary" />
              <span>Cadastro de benefícios</span>
            </div>
          </div>
        </div>
      </div>

      <main className="container mx-auto px-4 py-8 pb-24 max-w-lg">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-foreground">{form.welcome_message || "Cadastro de Benefícios"}</h1>
          {companyName && (
            <p className="text-muted-foreground mt-1 text-sm">{companyName}</p>
          )}
        </div>

        <div className="bg-card rounded-2xl shadow-xl border border-border p-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            {[
              { label: "Nome completo *", key: "fullName", type: "text", placeholder: "Seu nome completo" },
              { label: "CPF *", key: "cpf", type: "text", placeholder: "000.000.000-00" },
              { label: "Data de nascimento *", key: "birthDate", type: "date", placeholder: "" },
              { label: "Nome da mãe", key: "motherName", type: "text", placeholder: "Nome completo da mãe" },
              { label: "Celular *", key: "cellphone", type: "tel", placeholder: "(00) 00000-0000" },
              { label: "E-mail", key: "email", type: "email", placeholder: "seuemail@exemplo.com" },
              { label: "Endereço", key: "address", type: "text", placeholder: "Rua, número" },
              { label: "Bairro", key: "neighborhood", type: "text", placeholder: "Bairro" },
              { label: "Cidade", key: "city", type: "text", placeholder: "Cidade" },
              { label: "Estado", key: "state", type: "text", placeholder: "UF" },
              { label: "CEP", key: "zipCode", type: "text", placeholder: "00000-000" },
            ].map(({ label, key, type, placeholder }) => (
              <div key={key} className="space-y-1">
                <label className="text-sm font-medium text-foreground">{label}</label>
                <input
                  type={type}
                  placeholder={placeholder}
                  className="w-full border border-input rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring"
                  value={(formValues as any)[key]}
                  onChange={(e) => setFormValues(p => ({ ...p, [key]: e.target.value }))}
                  required={label.includes("*")}
                />
              </div>
            ))}

            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-primary text-primary-foreground rounded-lg py-3 font-semibold mt-4 disabled:opacity-50 hover:bg-primary/90 transition-colors"
            >
              {submitting ? "Enviando..." : "Enviar Cadastro"}
            </button>
          </form>
        </div>
      </main>

      <footer className="fixed bottom-0 left-0 right-0 bg-background/90 backdrop-blur-xl border-t border-border/50 py-3">
        <p className="text-center text-xs text-muted-foreground">
          © {new Date().getFullYear()} Gleebem • Seus dados estão seguros conosco
        </p>
      </footer>
    </div>
  );
};

export default PartnerFormPage;
