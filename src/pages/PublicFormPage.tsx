import { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { BrandLogo } from "@/components/BrandLogo";
import { PublicRegistrationWizard } from "@/components/public/PublicRegistrationWizard";
import { supabase } from "@/integrations/supabase/client";
import { Loader2, AlertCircle } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";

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
      // Buscar formulário pelo slug
      const { data: formData, error: formError } = await supabase
        .from('vida_forms')
        .select('*')
        .eq('slug', formSlug)
        .eq('is_active', true)
        .maybeSingle();

      if (formError) throw formError;

      
      if (!formData) {
        setError("Formulário não encontrado ou expirado.");
        setLoading(false);
        return;
      }

      // Verificar expiração
      if (formData.expires_at && new Date(formData.expires_at) < new Date()) {
        setError("Este formulário expirou.");
        setLoading(false);
        return;
      }

      // Normalizar preset_services
      const normalizedForm = {
        ...formData,
        preset_services: Array.isArray(formData.preset_services) ? formData.preset_services : []
      };
      setForm(normalizedForm);

      // Buscar empresa vinculada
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
      setError("Erro ao carregar formulário.");
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-secondary/10 to-background flex items-center justify-center">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="flex flex-col items-center"
        >
          <Loader2 className="h-12 w-12 animate-spin text-primary mb-4" />
          <p className="text-muted-foreground">Carregando formulário...</p>
        </motion.div>
      </div>
    );
  }

  if (error || !form) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-secondary/10 to-background">
        <header className="fixed top-0 left-0 right-0 z-50 bg-background/80 backdrop-blur-md border-b border-border">
          <div className="container mx-auto px-4 py-3 flex items-center justify-center">
            <BrandLogo className="h-8" />
          </div>
        </header>
        <main className="container mx-auto px-4 pt-24 pb-24 flex items-center justify-center min-h-screen">
          <Alert variant="destructive" className="max-w-md">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error || "Formulário não encontrado"}</AlertDescription>
          </Alert>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-secondary/10 to-background">
      {/* Header */}
      <header className="fixed top-0 left-0 right-0 z-50 bg-background/80 backdrop-blur-md border-b border-border">
        <div className="container mx-auto px-4 py-3 flex items-center justify-center">
          <BrandLogo className="h-8" />
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 pt-20 pb-24">
        <AnimatePresence mode="wait">
          <motion.div
            key="wizard"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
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
      <footer className="fixed bottom-0 left-0 right-0 bg-background/80 backdrop-blur-md border-t border-border py-2">
        <p className="text-center text-xs text-muted-foreground">
          © {new Date().getFullYear()} Gleebem • Portal de Cadastro de Vidas
        </p>
      </footer>
    </div>
  );
}
