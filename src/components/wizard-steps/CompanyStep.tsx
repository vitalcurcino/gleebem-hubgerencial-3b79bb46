import { UseFormReturn } from 'react-hook-form';
import { FormData } from '../RegistrationWizard';
import { FormField, FormItem, FormLabel, FormControl, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Building2, Phone, Mail } from 'lucide-react';

interface CompanyStepProps {
  form: UseFormReturn<FormData>;
}

export function CompanyStep({ form }: CompanyStepProps) {
  return (
    <div className="space-y-6">
      <div className="text-center mb-6">
        <div className="mx-auto w-16 h-16 bg-gradient-primary rounded-full flex items-center justify-center mb-4">
          <Building2 className="w-8 h-8 text-primary-foreground" />
        </div>
        <h3 className="text-2xl font-semibold text-foreground mb-2">
          Dados da Empresa
        </h3>
        <p className="text-muted-foreground">
          Informe os dados corporativos para prosseguir com o cadastro
        </p>
      </div>

      <div className="grid gap-6">
        <FormField
          control={form.control}
          name="companyName"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="text-base font-medium">Nome da Empresa *</FormLabel>
              <FormControl>
                <div className="relative">
                  <Building2 className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input 
                    placeholder="Digite o nome da empresa" 
                    className="pl-10"
                    {...field} 
                  />
                </div>
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="companyCellphone"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="text-base font-medium">Celular Corporativo *</FormLabel>
              <FormControl>
                <div className="relative">
                  <Phone className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input 
                    placeholder="(11) 99999-9999" 
                    className="pl-10"
                    {...field} 
                  />
                </div>
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="companyEmail"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="text-base font-medium">E-mail Corporativo *</FormLabel>
              <FormControl>
                <div className="relative">
                  <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input 
                    type="email" 
                    placeholder="empresa@exemplo.com" 
                    className="pl-10"
                    {...field} 
                  />
                </div>
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="desiredAction"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="text-base font-medium">Ação Desejada *</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione a ação desejada" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="Cadastro">Cadastro</SelectItem>
                  <SelectItem value="Cancelamento">Cancelamento</SelectItem>
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />
      </div>
    </div>
  );
}