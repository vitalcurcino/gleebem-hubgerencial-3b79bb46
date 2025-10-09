import { useState, useEffect } from 'react';
import { UseFormReturn } from 'react-hook-form';
import { FormData } from '../RegistrationWizard';
import { FormField, FormItem, FormLabel, FormControl, FormMessage } from '@/components/ui/form';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Checkbox } from '@/components/ui/checkbox';
import { Textarea } from '@/components/ui/textarea';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface ServicesActivationStepProps {
  form: UseFormReturn<FormData>;
}

export const ServicesActivationStep = ({ form }: ServicesActivationStepProps) => {
  const [services, setServices] = useState<any[]>([]);
  const [selectedServices, setSelectedServices] = useState<string[]>([]);
  const serviceType = form.watch('serviceType');

  useEffect(() => {
    loadServices();
  }, []);

  const loadServices = async () => {
    try {
      const { data, error } = await supabase
        .from('services')
        .select('*')
        .eq('is_active', true)
        .neq('name', 'Plano Completo')
        .order('name');

      if (error) throw error;
      setServices(data || []);
    } catch (error: any) {
      console.error('Erro ao carregar serviços:', error);
      toast.error('Erro ao carregar serviços');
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
        <h3 className="text-2xl font-bold text-foreground mb-2">Serviços para Ativar</h3>
        <p className="text-muted-foreground">
          Escolha o plano ou serviços que deseja contratar
        </p>
      </div>

      <FormField
        control={form.control}
        name="serviceType"
        render={({ field }) => (
          <FormItem>
            <FormLabel className="text-base font-semibold">Tipo de Serviço</FormLabel>
            <FormControl>
              <RadioGroup
                onValueChange={field.onChange}
                value={field.value}
                className="space-y-3"
              >
                <FormItem className="flex items-center space-x-3 space-y-0">
                  <FormControl>
                    <RadioGroupItem value="plano-completo" />
                  </FormControl>
                  <FormLabel className="font-normal cursor-pointer">
                    Ativar Plano Completo Contratado
                  </FormLabel>
                </FormItem>
                <FormItem className="flex items-center space-x-3 space-y-0">
                  <FormControl>
                    <RadioGroupItem value="telemedicina" />
                  </FormControl>
                  <FormLabel className="font-normal cursor-pointer">
                    Ativar Serviços Específicos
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
          <FormLabel className="text-base font-semibold">Selecione os Serviços</FormLabel>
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
        </div>
      )}

      <FormField
        control={form.control}
        name="observations"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Observações (Opcional)</FormLabel>
            <FormControl>
              <Textarea
                placeholder="Adicione observações sobre os serviços..."
                className="min-h-[100px]"
                {...field}
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      <div className="bg-muted/50 p-4 rounded-lg">
        <h4 className="font-semibold mb-2">Informações sobre os Serviços</h4>
        {serviceType === 'plano-completo' ? (
          <p className="text-sm text-muted-foreground">
            O Plano Completo inclui acesso a todos os serviços de telemedicina disponíveis.
          </p>
        ) : serviceType === 'telemedicina' && selectedServices.length > 0 ? (
          <div className="text-sm text-muted-foreground">
            <p className="mb-2">Serviços selecionados:</p>
            <ul className="list-disc list-inside space-y-1">
              {selectedServices.map((serviceId) => {
                const service = services.find(s => s.id === serviceId);
                return service ? <li key={serviceId}>{service.name}</li> : null;
              })}
            </ul>
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">
            Selecione os serviços que deseja contratar acima.
          </p>
        )}
      </div>
    </div>
  );
};
