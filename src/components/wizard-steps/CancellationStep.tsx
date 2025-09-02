import { UseFormReturn } from 'react-hook-form';
import { FormData } from '../RegistrationWizard';
import { FormField, FormItem, FormLabel, FormControl, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { UserMinus, User, FileSpreadsheet, Upload } from 'lucide-react';

interface CancellationStepProps {
  form: UseFormReturn<FormData>;
}

export function CancellationStep({ form }: CancellationStepProps) {
  return (
    <div className="space-y-6">
      <div className="text-center mb-6">
        <div className="mx-auto w-16 h-16 bg-gradient-to-br from-orange-500 to-red-500 rounded-full flex items-center justify-center mb-4">
          <UserMinus className="w-8 h-8 text-white" />
        </div>
        <h3 className="text-2xl font-semibold text-foreground mb-2">
          Cancelamento/Exclusão de Usuário
        </h3>
        <p className="text-muted-foreground">
          Informe os dados do usuário para cancelamento ou exclusão
        </p>
      </div>

      <div className="grid gap-6">
        <FormField
          control={form.control}
          name="cancellationName"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="text-base font-medium">Nome Completo *</FormLabel>
              <FormControl>
                <div className="relative">
                  <User className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input 
                    placeholder="Digite o nome completo do usuário" 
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
          name="cancellationCpf"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="text-base font-medium">CPF *</FormLabel>
              <FormControl>
                <div className="relative">
                  <FileSpreadsheet className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input 
                    placeholder="000.000.000-00" 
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
          name="cancellationFile"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="text-base font-medium">Upload de Arquivo (Opcional)</FormLabel>
              <FormControl>
                <div className="border-2 border-dashed border-border rounded-lg p-6 text-center hover:border-destructive transition-colors">
                  <Upload className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
                  <div className="space-y-2">
                    <p className="text-sm font-medium">
                      Clique para fazer upload ou arraste o arquivo aqui
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Lista de usuários para cancelamento: .xls, .xlsx, .csv (máx. 10MB)
                    </p>
                  </div>
                  <Input
                    type="file"
                    accept=".xls,.xlsx,.csv"
                    className="hidden"
                    onChange={(e) => field.onChange(e.target.files?.[0])}
                  />
                </div>
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      </div>

      <div className="bg-destructive/10 border border-destructive/20 p-4 rounded-lg">
        <h4 className="font-medium text-destructive mb-2 flex items-center gap-2">
          <UserMinus className="w-4 h-4" />
          Atenção - Cancelamento
        </h4>
        <p className="text-sm text-destructive/80">
          Esta ação irá cancelar o acesso do usuário aos serviços da plataforma Gleebem. 
          Certifique-se de que os dados estão corretos antes de prosseguir.
        </p>
      </div>
    </div>
  );
}