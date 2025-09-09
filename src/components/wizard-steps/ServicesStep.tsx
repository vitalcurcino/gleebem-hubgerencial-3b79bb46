import { UseFormReturn } from 'react-hook-form';
import { FormData } from '../RegistrationWizard';
import { FormField, FormItem, FormLabel, FormControl, FormMessage } from '@/components/ui/form';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { AppIcon } from '@/components/AppIcon';

interface ServicesStepProps {
  form: UseFormReturn<FormData>;
}

export function ServicesStep({ form }: ServicesStepProps) {
  const serviceType = form.watch('serviceType');

  return (
    <div className="space-y-6">
      <div className="text-center mb-6">
        <div className="mx-auto w-16 h-16 bg-[#4fb8e6] rounded-full flex items-center justify-center mb-4">
          <AppIcon name="stethoscope" className="w-8 h-8 text-white" />
        </div>
        <h3 className="text-2xl font-semibold text-foreground mb-2">
          Serviços para Ativar
        </h3>
        <p className="text-muted-foreground">
          Escolha os serviços que deseja ativar para o usuário
        </p>
      </div>

      <FormField
        control={form.control}
        name="serviceType"
        render={({ field }) => (
          <FormItem className="space-y-4">
            <FormLabel className="text-base font-medium">Tipo de Serviço</FormLabel>
            <FormControl>
              <RadioGroup
                onValueChange={field.onChange}
                defaultValue={field.value}
                className="grid gap-4"
              >
                <div className="flex items-center space-x-3 p-4 border rounded-lg hover:bg-accent transition-colors">
                  <RadioGroupItem value="plano-completo" id="plano-completo" />
                  <label htmlFor="plano-completo" className="flex items-center gap-3 cursor-pointer flex-1">
                    <div className="w-10 h-10 bg-[#4fb8e6]/20 rounded-full flex items-center justify-center">
                      <AppIcon name="heart" className="w-5 h-5 text-[#4fb8e6]" />
                    </div>
                    <div>
                      <div className="font-medium">Ativar plano completo contratado</div>
                      <div className="text-sm text-muted-foreground">
                        Todos os serviços inclusos no plano da empresa
                      </div>
                    </div>
                  </label>
                </div>

                <div className="flex items-center space-x-3 p-4 border rounded-lg hover:bg-accent transition-colors">
                  <RadioGroupItem value="telemedicina" id="telemedicina" />
                  <label htmlFor="telemedicina" className="flex items-center gap-3 cursor-pointer flex-1">
                    <div className="w-10 h-10 bg-[#4fb8e6]/20 rounded-full flex items-center justify-center">
                      <AppIcon name="activity" className="w-5 h-5 text-[#4fb8e6]" />
                    </div>
                    <div>
                      <div className="font-medium">Ativar telemedicina específica</div>
                      <div className="text-sm text-muted-foreground">
                        Escolher nível específico de telemedicina
                      </div>
                    </div>
                  </label>
                </div>
              </RadioGroup>
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      {serviceType === 'telemedicina' && (
        <FormField
          control={form.control}
          name="telemedicineLevel"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="text-base font-medium">Nível da Telemedicina</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione o nível" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="Basica">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 bg-muted rounded-full"></div>
                      Básica
                    </div>
                  </SelectItem>
                  <SelectItem value="Intermediaria">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 bg-primary rounded-full"></div>
                      Intermediária
                    </div>
                  </SelectItem>
                  <SelectItem value="Premium">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 bg-secondary rounded-full"></div>
                      Premium
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />
      )}

      <FormField
        control={form.control}
        name="observations"
        render={({ field }) => (
          <FormItem>
            <FormLabel className="text-base font-medium">Observações</FormLabel>
            <FormControl>
              <Textarea
                placeholder="Digite observações adicionais (opcional)"
                className="min-h-[100px]"
                {...field}
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      <div className="bg-accent/50 p-4 rounded-lg">
        <h4 className="font-medium text-foreground mb-2">Informações sobre os serviços:</h4>
        <ul className="text-sm text-muted-foreground space-y-1">
          <li>• <strong>Plano Completo:</strong> Inclui telemedicina, prescrições e acompanhamento</li>
          <li>• <strong>Telemedicina Básica:</strong> Consultas online básicas</li>
          <li>• <strong>Telemedicina Intermediária:</strong> Consultas + prescrições</li>
          <li>• <strong>Telemedicina Premium:</strong> Serviço completo + especialistas</li>
        </ul>
      </div>
    </div>
  );
}