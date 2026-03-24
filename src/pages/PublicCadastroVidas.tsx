import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { BrandLogo } from "../components/BrandLogo";
import { PublicRegistrationWizard } from "../components/public/PublicRegistrationWizard";
import { CompanyIdentification } from "../components/public/CompanyIdentification";
import { supabase } from "../integrations/supabase/client";
import { Loader2 } from "lucide-react";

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

export default function PublicCadastroVidas() {
  const [searchParams] = useSearchParams();
  const empresaParam = searchParams.get("empresa");
  
  const [company, setCompany] = useState<Company | null>(null);
  const [loading, setLoading] = useState(!!empresaParam);
  const [error, setError] = useState<string | null>(null);

  // Se veio cÃƒÂ³digo na URL, buscar empresa automaticamente
  useEffect(() => {
    if (empresaParam) {
      lookupCompany(empresaParam);
    }
  }, [empresaParam]);

  const lookupCompany = async (code: string) => {
    setLoading(true);
    setError(null);
    
    try {
      const cleanCode = code.trim().toUpperCase();
      const cleanCnpj = code.replace(/\D/g, '');
      
      const { data, error: fetchError } = await supabase
        .from('companies')
        .select('id, name, cnpj, public_code, services_telemedicina_basica, services_telemedicina_intermediaria, services_telemedicina_premium, services_rede_saude_familiar, services_seguro_ap, services_seguro_plano_funeral, services_plano_odontologico, services_checkup_medico_anual')
        .or(`public_code.eq.${cleanCode},cnpj.eq.${cleanCnpj}`)
        .maybeSingle();

      if (fetchError) throw fetchError;
      
      if (!data) {
        setError("Empresa nÃƒÂ£o encontrada. Verifique o cÃƒÂ³digo ou CNPJ digitado.");
        setCompany(null);
      } else {
        setCompany(data);
        setError(null);
      }
    } catch (err: any) {
      console.error('Lookup error:', err);
      setError("Erro ao buscar empresa. Tente novamente.");
    } finally {
      setLoading(false);
    }
  };

  const handleCompanyReset = () => {
    setCompany(null);
    setError(null);
  };

  return (
    <div className="min-h-screen bg-[#f6f7f9] text-slate-800 dark:bg-slate-950 dark:text-slate-100">
      {/* Header */}
      <header className="fixed top-0 left-0 right-0 z-50 bg-background/80 backdrop-blur-md border-b border-border">
        <div className="container mx-auto px-4 py-3 flex items-center justify-center">
          <BrandLogo className="h-8" />
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 pt-20 pb-24">
        <AnimatePresence mode="wait">
          {loading ? (
            <motion.div
              key="loading"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col items-center justify-center min-h-[60vh]"
            >
              <Loader2 className="h-12 w-12 animate-spin text-primary mb-4" />
              <p className="text-muted-foreground">Buscando empresa...</p>
            </motion.div>
          ) : !company ? (
            <motion.div
              key="identification"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              <CompanyIdentification 
                onCompanyFound={setCompany} 
                error={error}
                onLookup={lookupCompany}
              />
            </motion.div>
          ) : (
            <motion.div
              key="wizard"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              <PublicRegistrationWizard 
                company={company} 
                onReset={handleCompanyReset}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Footer */}
      <footer className="fixed bottom-0 left-0 right-0 bg-background/80 backdrop-blur-md border-t border-border py-2">
        <p className="text-center text-xs text-muted-foreground">
          Ã‚Â© {new Date().getFullYear()} Gleebem Ã¢â‚¬Â¢ Portal de Cadastro de Vidas
        </p>
      </footer>
    </div>
  );
}

