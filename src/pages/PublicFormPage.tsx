import { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { BrandLogo } from "../components/BrandLogo";
import { PublicRegistrationWizard } from "../components/public/PublicRegistrationWizard";
import { supabase } from "../integrations/supabase/client";
import { Loader2, AlertCircle, Shield, Users, Clock } from "lucide-react";
import { Alert, AlertDescription } from "../components/ui/alert";

interface VidaForm {
  id: string;
  slug: string;
  name: string;
  company_id: string | null;
  company_name: string | null;
  welcome_message: string | null;
  allow_multiple_registrations: boolean | null;
  show_services_selection: boolean | null;
  default_action_type: string | null;
  preset_services: any[] | null;
  is_active: boolean | null;
  expires_at: string | null;
}

interface Company {
  id: string;
  name: string;
  cnpj: string | null;
  public_code: string | null;
  services_telemedicina_basica: boolean | null;
  services_telemedicina_intermediaria: boolean | null;
  services_telemedicina_premium: boolean | null;
  services_rede_saude_familiar: boolean | null;
  services_seguro_ap: boolean | null;
  services_seguro_plano_funeral: boolean | null;
  services_plano_odontologico: boolean | null;
  services_checkup_medico_anual: boolean | null;
}

export default function PublicFormPage() {
  const { slug } = useParams<{ slug: string }>();
  
  const [form, setForm] = useState<VidaForm | null>(null);
  const [company, setCompany] = useState<Company | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (slug) {
      loadForm(slug);
    }
  }, [slug]);

  const loadForm = async (formSlug: string) => {
    setLoading(true);
    setError(null);
    
    try {
      const { data: formData, error: formError } = await supabase
        .from('vida_forms')
        .select('*')
        .eq('slug', formSlug)
        .eq('is_active', true)
        .maybeSingle();

      if (formError) throw formError;
      
      if (!formData) {
        setError("FormulÃƒÂ¡rio nÃƒÂ£o encontrado ou expirado.");
        setLoading(false);
        return;
      }

      if (formData.expires_at && new Date(formData.expires_at) < new Date()) {
        setError("Este formulÃƒÂ¡rio expirou.");
        setLoading(false);
        return;
      }

      const normalizedForm = {
        ...formData,
        preset_services: Array.isArray(formData.preset_services) ? formData.preset_services : []
      };
      setForm(normalizedForm);

      if (formData.company_id) {
        const { data: companyData, error: companyError } = await supabase
          .from('companies')
          .select('id, name, cnpj, public_code, services_telemedicina_basica, services_telemedicina_intermediaria, services_telemedicina_premium, services_rede_saude_familiar, services_seguro_ap, services_seguro_plano_funeral, services_plano_odontologico, services_checkup_medico_anual')
          .eq('id', formData.company_id)
          .single();

        if (!companyError && companyData) {
          setCompany(companyData);
        }
      }
    } catch (err: any) {
      console.error('Load form error:', err);
      setError("Erro ao carregar formulÃƒÂ¡rio.");
    } finally {
      setLoading(false);
    }
  };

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
              company={company}
              form={form}
              onReset={() => {}}
            />
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Footer */}
      <footer className="fixed bottom-0 left-0 right-0 bg-background/90 backdrop-blur-xl border-t border-border/50 py-3 safe-area-bottom">
        <p className="text-center text-xs text-muted-foreground">
          Ã‚Â© {new Date().getFullYear()} Gleebem Ã¢â‚¬Â¢ Seus dados estÃƒÂ£o seguros conosco
        </p>
      </footer>
    </div>
  );
}
