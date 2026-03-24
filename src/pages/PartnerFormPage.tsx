import { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { BrandLogo } from "../components/BrandLogo";
import { PublicRegistrationWizard } from "../components/public/PublicRegistrationWizard";
import { supabase } from "../integrations/supabase/client";
import { Loader2, AlertCircle, Shield, Clock, Users } from "lucide-react";

// Partner form page - handles /pf/:slug routes
// Uses the same PublicRegistrationWizard as /f/:slug for a consistent UX.
// Registrations are submitted via the public-vida-registration edge function
// with partnerFormId so company_id stays null (FK safe) while partner tracking fields are populated.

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
  partner_companies?: { name: string; cnpj: string | null; services: any } | null;
}

// Build a VidaForm-compatible object from partner_form data
function buildVidaForm(pf: PartnerFormData) {
  return {
    id: pf.id,
    slug: pf.slug,
    name: pf.name,
    company_id: null,
    company_name: pf.partner_companies?.name || pf.name,
    welcome_message: pf.welcome_message,
    allow_multiple_registrations: pf.allow_multiple_registrations,
    show_services_selection: pf.show_services_selection,
    default_action_type: pf.default_action_type,
    preset_services: Array.isArray(pf.preset_services) ? pf.preset_services : [],
    is_active: pf.is_active,
    expires_at: null,
    // Carry the partnerFormId so the wizard sends it to the edge function
    _partnerFormId: pf.id,
  };
}

const PartnerFormPage = () => {
  const { slug } = useParams<{ slug: string }>();
  const [form, setForm] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadForm = async () => {
      if (!slug) { setError("FormulÃƒÂ¡rio nÃƒÂ£o encontrado."); setLoading(false); return; }

      const { data, error: formError } = await supabase
        .from("partner_forms")
        .select("*, partner_companies(name, cnpj, services)")
        .eq("slug", slug)
        .eq("is_active", true)
        .maybeSingle();

      if (formError || !data) {
        setError("FormulÃƒÂ¡rio nÃƒÂ£o encontrado ou expirado.");
        setLoading(false);
        return;
      }

      setForm(buildVidaForm(data as PartnerFormData));
      setLoading(false);
    };
    loadForm();
  }, [slug]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f6f7f9] text-slate-800 dark:bg-slate-950 dark:text-slate-100 flex items-center justify-center">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="flex flex-col items-center gap-4"
        >
          <div className="relative">
            <div className="absolute inset-0 bg-primary/20 rounded-full blur-xl animate-pulse" />
            <div className="relative bg-card p-6 rounded-full shadow-lg">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          </div>
          <p className="text-muted-foreground font-medium">Carregando formulÃƒÂ¡rio...</p>
        </motion.div>
      </div>
    );
  }

  if (error || !form) {
    return (
      <div className="min-h-screen bg-[#f6f7f9] text-slate-800 dark:bg-slate-950 dark:text-slate-100 flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md"
        >
          <div className="text-center mb-8">
            <BrandLogo className="h-10 mx-auto" />
          </div>
          <div className="bg-card rounded-2xl shadow-xl p-8 border border-border">
            <div className="flex items-center justify-center w-16 h-16 bg-destructive/10 rounded-full mx-auto mb-4">
              <AlertCircle className="h-8 w-8 text-destructive" />
            </div>
            <h2 className="text-xl font-semibold text-center mb-2">Ops!</h2>
            <p className="text-muted-foreground text-center">
              {error || "FormulÃƒÂ¡rio nÃƒÂ£o encontrado"}
            </p>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f6f7f9] text-slate-800 dark:bg-slate-950 dark:text-slate-100">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-background/80 backdrop-blur-xl border-b border-border/50">
        <div className="container mx-auto px-4 py-4 flex items-center justify-center">
          <BrandLogo className="h-9" />
        </div>
      </header>

      {/* Trust Badges */}
      <div className="bg-secondary/30 border-b border-border/30">
        <div className="container mx-auto px-4 py-3">
          <div className="flex items-center justify-center gap-6 text-xs text-muted-foreground">
            <div className="flex items-center gap-1.5">
              <Shield className="h-3.5 w-3.5 text-primary" />
              <span>Dados protegidos</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-primary" />
              <span>~40 segundos</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Users className="h-3.5 w-3.5 text-primary" />
              <span>MÃƒÂºltiplos cadastros</span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8 pb-24">
        <AnimatePresence mode="wait">
          <motion.div
            key="wizard"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
          >
            <PublicRegistrationWizard
              company={null}
              form={form}
              onReset={() => {}}
            />
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Footer */}
      <footer className="fixed bottom-0 left-0 right-0 bg-background/90 backdrop-blur-xl border-t border-border/50 py-3">
        <p className="text-center text-xs text-muted-foreground">
          Ã‚Â© {new Date().getFullYear()} Gleebem Ã¢â‚¬Â¢ Seus dados estÃƒÂ£o seguros conosco
        </p>
      </footer>
    </div>
  );
};

export default PartnerFormPage;

