import { UseFormReturn } from 'react-hook-form';
import { FormData } from '../RegistrationWizard';
import { FormField, FormItem, FormLabel, FormControl, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { AppIcon } from '@/components/AppIcon';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import { onlyDigits, isValidCPF, isValidCell, isValidEmail } from '@/lib/validations';

interface IndividualStepProps {
  form: UseFormReturn<FormData>;
}

export function IndividualStep({ form }: IndividualStepProps) {
  const holderType = form.watch('holderType');

  return (
    <div className="space-y-6">
      <div className="text-center mb-6">
        <div className="mx-auto w-16 h-16 bg-[#4fb8e6] rounded-full flex items-center justify-center mb-4">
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
                     <AppIcon name="user" className="absolute left-3 top-3 h-4 w-4 text-[#4fb8e6]" />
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
                    <AppIcon name="user" className="absolute left-3 top-3 h-4 w-4 text-[#4fb8e6]" />
                    <Input 
                      placeholder="Apenas números: 00000000000"
                      className="pl-10"
                      inputMode="numeric"
                      pattern="\d*"
                      maxLength={11}
                      value={field.value || ''}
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
              <FormItem className="flex flex-col">
                <FormLabel className="text-base font-medium">Data de Nascimento *</FormLabel>
                <Popover>
                  <PopoverTrigger asChild>
                    <FormControl>
                      <Button
                        variant="outline"
                        className={cn(
                          "pl-3 text-left font-normal",
                          !field.value && "text-muted-foreground"
                        )}
                      >
                        {field.value ? (
                          format(field.value, "PPP", { locale: ptBR })
                        ) : (
                          <span>Selecione uma data</span>
                        )}
                        <AppIcon name="calendar" className="ml-auto h-4 w-4 opacity-50" />
                      </Button>
                    </FormControl>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={field.value}
                      onSelect={field.onChange}
                      disabled={(date) =>
                        date > new Date() || date < new Date("1900-01-01")
                      }
                      initialFocus
                      className={cn("p-3 pointer-events-auto")}
                    />
                  </PopoverContent>
                </Popover>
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
                     <AppIcon name="user" className="absolute left-3 top-3 h-4 w-4 text-[#4fb8e6]" />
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
                    <AppIcon name="phone" className="absolute left-3 top-3 h-4 w-4 text-[#4fb8e6]" />
                    <Input 
                      placeholder="Apenas números: 11999999999"
                      className="pl-10"
                      inputMode="numeric"
                      pattern="\d*"
                      maxLength={11}
                      value={field.value || ''}
                      onChange={(e) => {
                        const sanitized = onlyDigits(e.target.value);
                        field.onChange(sanitized);
                      }}
                      aria-invalid={field.value && !isValidCell(field.value)}
                    />
                  </div>
                </FormControl>
                {field.value && !isValidCell(field.value) && (
                  <p className="mt-1 text-sm text-red-600">Informe um celular válido (apenas números, 10–11 dígitos).</p>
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
                    <AppIcon name="mail" className="absolute left-3 top-3 h-4 w-4 text-[#4fb8e6]" />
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
            <AppIcon name="address" className="w-5 h-5 text-[#4fb8e6]" />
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
                      <AppIcon name="address" className="absolute left-3 top-3 h-4 w-4 text-[#4fb8e6]" />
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
                      <AppIcon name="address" className="absolute left-3 top-3 h-4 w-4 text-[#4fb8e6]" />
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
                      <AppIcon name="address" className="absolute left-3 top-3 h-4 w-4 text-[#4fb8e6]" />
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
                      <AppIcon name="address" className="absolute left-3 top-3 h-4 w-4 text-[#4fb8e6]" />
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
                      <AppIcon name="address" className="absolute left-3 top-3 h-4 w-4 text-[#4fb8e6]" />
                      <Input placeholder="00000-000" className="pl-10" {...field} />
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
                      <AppIcon name="user" className="absolute left-3 top-3 h-4 w-4 text-[#4fb8e6]" />
                      <Input 
                        placeholder="Apenas números: 00000000000"
                        className="pl-10"
                        inputMode="numeric"
                        pattern="\d*"
                        maxLength={11}
                        value={field.value || ''}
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