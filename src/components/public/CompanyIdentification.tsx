import { useState } from "react";
import { motion } from "framer-motion";
import { Building2, Search, ArrowRight, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { WizardCard } from "@/components/ui/wizard-card";
import { Alert, AlertDescription } from "@/components/ui/alert";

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

interface CompanyIdentificationProps {
  onCompanyFound: (company: Company) => void;
  error: string | null;
  onLookup: (code: string) => Promise<void>;
}

export function CompanyIdentification({ onCompanyFound, error, onLookup }: CompanyIdentificationProps) {
  const [code, setCode] = useState("");
  const [isSearching, setIsSearching] = useState(false);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim()) return;
    
    setIsSearching(true);
    await onLookup(code);
    setIsSearching(false);
  };

  return (
    <div className="max-w-lg mx-auto mt-8">
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center mb-8"
      >
        <div className="inline-flex items-center justify-center w-20 h-20 bg-primary/10 rounded-full mb-4">
          <Building2 className="h-10 w-10 text-primary" />
        </div>
        <h1 className="text-2xl font-bold text-foreground mb-2">
          Portal de Cadastro de Vidas
        </h1>
        <p className="text-muted-foreground">
          Digite o código da sua empresa ou CNPJ para começar
        </p>
      </motion.div>

      <WizardCard>
        <form onSubmit={handleSearch} className="space-y-4">
          <div className="space-y-2">
            <label htmlFor="company-code" className="text-sm font-medium text-foreground">
              Código da Empresa ou CNPJ
            </label>
            <div className="relative">
              <Input
                id="company-code"
                type="text"
                placeholder="Ex: ABC12345 ou 12.345.678/0001-90"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                className="pr-10"
                autoFocus
              />
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            </div>
          </div>

          {error && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <Button 
            type="submit" 
            className="w-full" 
            variant="wizard"
            disabled={!code.trim() || isSearching}
          >
            {isSearching ? (
              "Buscando..."
            ) : (
              <>
                Continuar
                <ArrowRight className="ml-2 h-4 w-4" />
              </>
            )}
          </Button>
        </form>

        <div className="mt-6 pt-4 border-t border-border">
          <p className="text-xs text-center text-muted-foreground">
            Não tem o código? Entre em contato com o RH da sua empresa.
          </p>
        </div>
      </WizardCard>
    </div>
  );
}
