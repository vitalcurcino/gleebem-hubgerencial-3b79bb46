import { useState, useEffect } from 'react';
import { UseFormReturn } from 'react-hook-form';
import { FormData } from '../RegistrationWizard';
import { FormField, FormItem, FormLabel, FormControl, FormMessage } from "../ui/form";
import { RadioGroup, RadioGroupItem } from "../ui/radio-group";
import { Checkbox } from "../ui/checkbox";
import { Textarea } from "../ui/textarea";
import { supabase } from '../../integrations/supabase/client';
import { toast } from 'sonner';

interface ServicesActivationStepProps {
  form: UseFormReturn<FormData>;
}

export const ServicesActivationStep = ({ form }: ServicesActivationStepProps) => {
  const [services, setServices] = useState<any[]>([]);
  const [selectedServices, setSelectedServices] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const serviceType = form.watch('serviceType');

  useEffect(() => {
    loadContractedServices();
  }, []);

  const loadContractedServices = async () => {
    try {
      setLoading(true);
      
      // Buscar sessÃƒÂ£o do usuÃƒÂ¡rio
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        toast.error('UsuÃƒÂ¡rio nÃƒÂ£o autenticado');
        return;
      }

      // Buscar perfil para obter company_id
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', session.user.id)
        .single();

      if (profileError) throw profileError;
      if (!profile?.company_id) {
        toast.error('Empresa nÃƒÂ£o encontrada');
        return;
      }

      // Buscar dados da empresa
      const { data: company, error: companyError } = await supabase
        .from('companies')
        .select('*')
        .eq('id', profile.company_id)
        .single();

      if (companyError) throw companyError;

      // Buscar todos os serviÃƒÂ§os ativos
      const { data: allServices, error: servicesError } = await supabase
        .from('services')
        .select('*')
        .eq('is_active', true)
        .neq('name', 'Plano Completo')
        .order('name');

      if (servicesError) throw servicesError;

      // Mapear nomes de serviÃƒÂ§os para os campos da tabela companies
      const serviceFieldMapping: Record<string, string> = {
        'Telemedicina BÃƒÂ¡sica': 'services_telemedicina_basica',
        'Telemedicina IntermediÃƒÂ¡ria': 'services_telemedicina_intermediaria',
        'Telemedicina Premium': 'services_telemedicina_premium',
        'Rede SaÃƒÂºde Familiar': 'services_rede_saude_familiar',
        'Seguro AP': 'services_seguro_ap',
        'Seguro Plano Funeral': 'services_seguro_plano_funeral',
        'Plano OdontolÃƒÂ³gico': 'services_plano_odontologico',
        'Checkup MÃƒÂ©dico Anual': 'services_checkup_medico_anual',
      };

      // Filtrar apenas os serviÃƒÂ§os contratados pela empresa
      const contractedServices = (allServices || []).filter(service => {
        const fieldName = serviceFieldMapping[service.name];
        return fieldName && company[fieldName] === true;
      });

      setServices(contractedServices);
    } catch (error: any) {
      console.error('Erro ao carregar serviÃƒÂ§os contratados:', error);
      toast.error('Erro ao carregar serviÃƒÂ§os contratados');
    } finally {
      setLoading(false);
    }
  };

  const handleServiceToggle = (serviceId: string) => {
    setSelectedServices(prev => 
      prev.includes(serviceId)
        ? prev.filter(id => id !== serviceId)
        : [...prev, serviceId]
    );
  };

  return (
    <div className="space-y-6">
      <div className="text-center mb-6">
        <h3 className="text-2xl font-bold text-foreground mb-2">ServiÃƒÂ§os para Ativar</h3>
        <p className="text-muted-foreground">
          Escolha o plano ou serviÃƒÂ§os que deseja contratar
        </p>
      </div>

      <FormField
        control={form.control}
        name="serviceType"
        render={({ field }) => (
          <FormItem>
            <FormLabel className="text-base font-semibold">Tipo de ServiÃƒÂ§o</FormLabel>
            <FormControl>
              <RadioGroup
                onValueChange={field.onChange}
                value={field.value}
                className="space-y-3"
              >
                <div className="space-y-2">
                  <FormItem className="flex items-center space-x-3 space-y-0">
                    <FormControl>
                      <RadioGroupItem value="plano-completo" />
                    </FormControl>
                    <FormLabel className="font-normal cursor-pointer">
                      Ativar Plano Completo Contratado
                    </FormLabel>
                  </FormItem>
                  {!loading && services.length > 0 && (
                    <div className="ml-9 text-xs text-muted-foreground space-y-0.5">
                      <p className="font-medium">ServiÃƒÂ§os contratados:</p>
                      <ul className="list-disc list-inside">
                        {services.map((service) => (
                          <li key={service.id}>{service.name}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
                <FormItem className="flex items-center space-x-3 space-y-0">
                  <FormControl>
                    <RadioGroupItem value="telemedicina" />
                  </FormControl>
                  <FormLabel className="font-normal cursor-pointer">
                    Ativar ServiÃƒÂ§os EspecÃƒÂ­ficos
                  </FormLabel>
                </FormItem>
              </RadioGroup>
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      {serviceType === 'telemedicina' && (
        <div className="space-y-3 mt-4">
          <FormLabel className="text-base font-semibold">Selecione os ServiÃƒÂ§os</FormLabel>
          {loading ? (
            <div className="border rounded-lg p-4 text-center text-muted-foreground">
              Carregando serviÃƒÂ§os contratados...
            </div>
          ) : services.length === 0 ? (
            <div className="border rounded-lg p-4 text-center text-muted-foreground">
              Nenhum serviÃƒÂ§o contratado pela empresa. Entre em contato com o administrador.
            </div>
          ) : (
            <div className="space-y-2 border rounded-lg p-4">
              {services.map((service) => (
                <div key={service.id} className="flex items-start space-x-3">
                  <Checkbox
                    id={service.id}
                    checked={selectedServices.includes(service.id)}
                    onCheckedChange={() => handleServiceToggle(service.id)}
                  />
                  <div className="grid gap-1.5 leading-none">
                    <label
                      htmlFor={service.id}
                      className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
                    >
                      {service.name}
                    </label>
                    <p className="text-sm text-muted-foreground">
                      {service.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <FormField
        control={form.control}
        name="observations"
        render={({ field }) => (
          <FormItem>
            <FormLabel>ObservaÃƒÂ§ÃƒÂµes (Opcional)</FormLabel>
            <FormControl>
              <Textarea
                placeholder="Adicione observaÃƒÂ§ÃƒÂµes sobre os serviÃƒÂ§os..."
                className="min-h-[100px]"
                {...field}
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      <div className="bg-muted/50 p-4 rounded-lg">
        <h4 className="font-semibold mb-2">InformaÃƒÂ§ÃƒÂµes sobre os ServiÃƒÂ§os</h4>
        {serviceType === 'plano-completo' ? (
          <p className="text-sm text-muted-foreground">
            O Plano Completo inclui acesso a todos os serviÃƒÂ§os de telemedicina disponÃƒÂ­veis.
          </p>
        ) : serviceType === 'telemedicina' && selectedServices.length > 0 ? (
          <div className="text-sm text-muted-foreground">
            <p className="mb-2">ServiÃƒÂ§os selecionados:</p>
            <ul className="list-disc list-inside space-y-1">
              {selectedServices.map((serviceId) => {
                const service = services.find(s => s.id === serviceId);
                return service ? <li key={serviceId}>{service.name}</li> : null;
              })}
            </ul>
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">
            Selecione os serviÃƒÂ§os que deseja contratar acima.
          </p>
        )}
      </div>
    </div>
  );
};
