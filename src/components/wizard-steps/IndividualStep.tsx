import { UseFormReturn } from 'react-hook-form';
import { FormData } from '../RegistrationWizard';
import { FormField, FormItem, FormLabel, FormControl, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AppIcon } from '@/components/AppIcon';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { onlyDigits, isValidCPF, isValidCell, isValidEmail, formatCPF, formatPhone, formatDate, isValidDate, parseDate, formatCEP } from '@/lib/validations';
import { useState, useCallback } from 'react';
import { Loader2 } from 'lucide-react';
import { fetchCep } from '@/lib/cep';

interface IndividualStepProps {
  form: UseFormReturn<FormData>;
}

export function IndividualStep({ form }: IndividualStepProps) {
  const holderType = form.watch('holderType');
  const [birthDateText, setBirthDateText] = useState('');
  const [cepLoading, setCepLoading] = useState(false);

  const handleCepLookup = useCallback(async (cepValue: string) => {
    const digits = onlyDigits(cepValue);
    if (digits.length === 8) {
      setCepLoading(true);
      const result = await fetchCep(digits);
      setCepLoading(false);
      if (result) {
        if (result.logradouro) form.setValue('address', result.logradouro);
        if (result.bairro) form.setValue('neighborhood', result.bairro);
        if (result.localidade) form.setValue('city', result.localidade);
        if (result.uf) form.setValue('state', result.uf);
      }
    }
  }, [form]);

  return (
    <div className="space-y-6">
      <div className="text-center mb-6">
        <div className="mx-auto w-16 h-16 bg-[#0966ff] rounded-full flex items-center justify-center mb-4">
          <AppIcon name="user" className="w-8 h-8 text-white" />
        </div>
        <h3 className="text-2xl font-semibold text-foreground mb-2">
          Cadastro Individual
        </h3>
        <p className="text-muted-foreground">
          Preencha os dados pessoais do usuário
        </p>
      </div>

      <div className="grid gap-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="fullName"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-base font-medium">Nome Completo *</FormLabel>
                 <FormControl>
                   <div className="relative">
                     <AppIcon name="user" className="absolute left-3 top-3 h-4 w-4 text-[#0966ff]" />
                     <Input placeholder="Digite o nome completo" className="pl-10" {...field} />
                   </div>
                 </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="cpf"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-base font-medium">CPF *</FormLabel>
                <FormControl>
                  <div className="relative">
                    <AppIcon name="user" className="absolute left-3 top-3 h-4 w-4 text-[#0966ff]" />
                    <Input 
                      placeholder="000.000.000-00"
                      className="pl-10"
                      inputMode="numeric"
                      maxLength={14}
                      value={formatCPF(field.value || '')}
                      onChange={(e) => {
                        const sanitized = onlyDigits(e.target.value);
                        field.onChange(sanitized);
                      }}
                      aria-invalid={field.value && !isValidCPF(field.value)}
                    />
                  </div>
                </FormControl>
                {field.value && !isValidCPF(field.value) && (
                  <p className="mt-1 text-sm text-red-600">CPF inválido.</p>
                )}
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="birthDate"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-base font-medium">Data de Nascimento *</FormLabel>
                <FormControl>
                  <div className="relative">
                    <AppIcon name="calendar" className="absolute left-3 top-3 h-4 w-4 text-[#0966ff]" />
                    <Input 
                      placeholder="DD/MM/AAAA"
                      className="pl-10"
                      inputMode="numeric"
                      maxLength={10}
                      value={birthDateText || (field.value ? format(field.value, "dd/MM/yyyy") : '')}
                      onChange={(e) => {
                        const formatted = formatDate(e.target.value);
                        setBirthDateText(formatted);
                        const digits = onlyDigits(e.target.value);
                        
                        if (digits.length === 8 && isValidDate(formatted)) {
                          const date = parseDate(formatted);
                          if (date) {
                            field.onChange(date);
                            setBirthDateText('');
                          }
                        } else {
                          field.onChange(undefined);
                        }
                      }}
                      onBlur={(e) => {
                        const formatted = formatDate(e.target.value);
                        if (!isValidDate(formatted)) {
                          field.onChange(undefined);
                          setBirthDateText('');
                        }
                      }}
                    />
                  </div>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="motherName"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-base font-medium">Nome da Mãe</FormLabel>
                 <FormControl>
                   <div className="relative">
                     <AppIcon name="user" className="absolute left-3 top-3 h-4 w-4 text-[#0966ff]" />
                     <Input placeholder="Digite o nome da mãe" className="pl-10" {...field} />
                   </div>
                 </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <FormField
            control={form.control}
            name="gender"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-base font-medium">Sexo</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="Masculino">Masculino</SelectItem>
                    <SelectItem value="Feminino">Feminino</SelectItem>
                    <SelectItem value="Outro">Outro</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="cellphone"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-base font-medium">Celular *</FormLabel>
                <FormControl>
                  <div className="relative">
                    <AppIcon name="phone" className="absolute left-3 top-3 h-4 w-4 text-[#0966ff]" />
                    <Input 
                      placeholder="00 00000-0000"
                      className="pl-10"
                      inputMode="numeric"
                      maxLength={14}
                      value={formatPhone(field.value || '')}
                      onChange={(e) => {
                        const sanitized = onlyDigits(e.target.value);
                        field.onChange(sanitized);
                      }}
                      aria-invalid={field.value && !isValidCell(field.value)}
                    />
                  </div>
                </FormControl>
                {field.value && !isValidCell(field.value) && (
                  <p className="mt-1 text-sm text-red-600">Informe um celular válido (10–11 dígitos).</p>
                )}
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-base font-medium">E-mail</FormLabel>
                <FormControl>
                  <div className="relative">
                    <AppIcon name="mail" className="absolute left-3 top-3 h-4 w-4 text-[#0966ff]" />
                    <Input type="email" placeholder="email@exemplo.com" className="pl-10" {...field} />
                  </div>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <div className="space-y-4">
          <h4 className="text-lg font-semibold text-foreground flex items-center gap-2">
            <AppIcon name="address" className="w-5 h-5 text-[#0966ff]" />
            Endereço
          </h4>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormField
              control={form.control}
              name="address"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Logradouro</FormLabel>
                  <FormControl>
                    <div className="relative">
                      <AppIcon name="address" className="absolute left-3 top-3 h-4 w-4 text-[#0966ff]" />
                      <Input placeholder="Rua, Avenida, etc." className="pl-10" {...field} />
                    </div>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="neighborhood"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Bairro</FormLabel>
                  <FormControl>
                    <div className="relative">
                      <AppIcon name="address" className="absolute left-3 top-3 h-4 w-4 text-[#0966ff]" />
                      <Input placeholder="Digite o bairro" className="pl-10" {...field} />
                    </div>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <FormField
              control={form.control}
              name="city"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Cidade</FormLabel>
                  <FormControl>
                    <div className="relative">
                      <AppIcon name="address" className="absolute left-3 top-3 h-4 w-4 text-[#0966ff]" />
                      <Input placeholder="Digite a cidade" className="pl-10" {...field} />
                    </div>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="state"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Estado</FormLabel>
                  <FormControl>
                    <div className="relative">
                      <AppIcon name="address" className="absolute left-3 top-3 h-4 w-4 text-[#0966ff]" />
                      <Input placeholder="UF" className="pl-10" {...field} />
                    </div>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="zipCode"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>CEP</FormLabel>
                  <FormControl>
                    <div className="relative">
                      <AppIcon name="address" className="absolute left-3 top-3 h-4 w-4 text-[#0966ff]" />
                      <Input
                        placeholder="00000-000"
                        className="pl-10"
                        value={formatCEP(field.value || '')}
                        onChange={(e) => {
                          const formatted = formatCEP(e.target.value);
                          field.onChange(onlyDigits(formatted));
                          handleCepLookup(formatted);
                        }}
                        maxLength={9}
                      />
                      {cepLoading && (
                        <Loader2 className="absolute right-3 top-3 h-4 w-4 animate-spin text-muted-foreground" />
                      )}
                    </div>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="holderType"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-base font-medium">Tipo</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="Titular">Titular</SelectItem>
                    <SelectItem value="Dependente">Dependente</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          {holderType === 'Dependente' && (
            <FormField
              control={form.control}
              name="holderCpf"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-base font-medium">CPF do Titular</FormLabel>
                  <FormControl>
                    <div className="relative">
                      <AppIcon name="user" className="absolute left-3 top-3 h-4 w-4 text-[#0966ff]" />
                      <Input 
                        placeholder="000.000.000-00"
                        className="pl-10"
                        inputMode="numeric"
                        maxLength={14}
                        value={formatCPF(field.value || '')}
                        onChange={(e) => {
                          const sanitized = onlyDigits(e.target.value);
                          field.onChange(sanitized);
                        }}
                        aria-invalid={field.value && !isValidCPF(field.value)}
                      />
                    </div>
                  </FormControl>
                  {field.value && !isValidCPF(field.value) && (
                    <p className="mt-1 text-sm text-red-600">CPF inválido.</p>
                  )}
                  <FormMessage />
                </FormItem>
              )}
            />
          )}
        </div>
      </div>
    </div>
  );
}