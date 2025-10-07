import { UseFormReturn } from 'react-hook-form';
import { FormData } from '../RegistrationWizard';
import { FormField, FormItem, FormLabel, FormControl, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AppIcon } from '@/components/AppIcon';
import { sanitizeDigits, isValidEmail, isValidCell } from '@/lib/validations';

interface CompanyStepProps {
  form: UseFormReturn<FormData>;
  loadingCompanyData?: boolean;
}

export function CompanyStep({ form, loadingCompanyData = false }: CompanyStepProps) {
  return (
    <div className="space-y-6">
      <div className="text-center mb-6">
        <div className="mx-auto w-16 h-16 bg-[#4fb8e6] rounded-full flex items-center justify-center mb-4">
          <AppIcon name="company" className="w-8 h-8 text-white" />
        </div>
        <h3 className="text-2xl font-semibold text-foreground mb-2">
          Dados da Empresa
        </h3>
        <p className="text-muted-foreground">
          {loadingCompanyData 
            ? 'Carregando dados da empresa...' 
            : 'Verifique os dados da sua empresa e escolha a ação desejada'}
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
                  <AppIcon name="company" className="absolute left-3 top-3 h-4 w-4 text-[#4fb8e6]" />
                  <Input 
                    placeholder="Digite o nome da empresa" 
                    className="pl-10 bg-muted"
                    disabled={true}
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
                  <AppIcon name="phone" className="absolute left-3 top-3 h-4 w-4 text-[#4fb8e6]" />
                  <Input 
                    placeholder="Apenas números: 11999999999" 
                    className="pl-10 bg-muted"
                    inputMode="numeric"
                    pattern="\d*"
                    maxLength={11}
                    disabled={true}
                    value={field.value || ''}
                    onChange={(e) => {
                      const sanitized = sanitizeDigits(e.target.value);
                      field.onChange(sanitized);
                    }}
                    aria-invalid={field.value && !isValidCell(field.value)}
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
                  <AppIcon name="mail" className="absolute left-3 top-3 h-4 w-4 text-[#4fb8e6]" />
                  <Input 
                    type="email" 
                    placeholder="empresa@exemplo.com" 
                    className="pl-10 bg-muted"
                    disabled={true}
                    value={field.value || ''}
                    onChange={field.onChange}
                    aria-invalid={field.value && !isValidEmail(field.value)}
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
              <FormControl>
                <div className="flex gap-4">
                  <button
                    type="button"
                    className={`flex-1 py-2 px-4 rounded-lg border transition
                      ${field.value === "Cadastro"
                        ? "bg-[#4fb8e6] text-white border-[#4fb8e6]"
                        : "bg-white text-gray-700 border-gray-300 hover:border-[#4fb8e6]"}`}
                    onClick={() => field.onChange("Cadastro")}
                  >
                    Cadastro
                  </button>
                  <button
                    type="button"
                    className={`flex-1 py-2 px-4 rounded-lg border transition
                      ${field.value === "Cancelamento"
                        ? "bg-[#4fb8e6] text-white border-[#4fb8e6]"
                        : "bg-white text-gray-700 border-gray-300 hover:border-[#4fb8e6]"}`}
                    onClick={() => field.onChange("Cancelamento")}
                  >
                    Cancelamento
                  </button>
                </div>
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      </div>
    </div>
  );
}