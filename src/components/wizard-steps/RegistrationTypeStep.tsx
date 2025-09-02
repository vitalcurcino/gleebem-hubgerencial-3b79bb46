import { UseFormReturn } from 'react-hook-form';
import { FormData } from '../RegistrationWizard';
import { FormField, FormItem, FormLabel, FormControl, FormMessage } from '@/components/ui/form';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Input } from '@/components/ui/input';
import { Users, User, FileSpreadsheet, Upload } from 'lucide-react';

interface RegistrationTypeStepProps {
  form: UseFormReturn<FormData>;
}

export function RegistrationTypeStep({ form }: RegistrationTypeStepProps) {
  const registrationType = form.watch('registrationType');

  return (
    <div className="space-y-6">
      <div className="text-center mb-6">
        <div className="mx-auto w-16 h-16 bg-gradient-secondary rounded-full flex items-center justify-center mb-4">
          <Users className="w-8 h-8 text-secondary-foreground" />
        </div>
        <h3 className="text-2xl font-semibold text-foreground mb-2">
          Tipo de Cadastro
        </h3>
        <p className="text-muted-foreground">
          Escolha como deseja realizar o cadastro dos usuários
        </p>
      </div>

      <FormField
        control={form.control}
        name="registrationType"
        render={({ field }) => (
          <FormItem className="space-y-4">
            <FormLabel className="text-base font-medium">Selecione o tipo de cadastro</FormLabel>
            <FormControl>
              <RadioGroup
                onValueChange={field.onChange}
                defaultValue={field.value}
                className="grid gap-4"
              >
                <div className="flex items-center space-x-3 p-4 border rounded-lg hover:bg-accent transition-colors">
                  <RadioGroupItem value="Individual" id="individual" />
                  <label htmlFor="individual" className="flex items-center gap-3 cursor-pointer flex-1">
                    <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
                      <User className="w-5 h-5 text-primary" />
                    </div>
                    <div>
                      <div className="font-medium">Cadastro Individual</div>
                      <div className="text-sm text-muted-foreground">
                        Cadastrar uma pessoa por vez através do formulário
                      </div>
                    </div>
                  </label>
                </div>

                <div className="flex items-center space-x-3 p-4 border rounded-lg hover:bg-accent transition-colors">
                  <RadioGroupItem value="Importacao" id="importacao" />
                  <label htmlFor="importacao" className="flex items-center gap-3 cursor-pointer flex-1">
                    <div className="w-10 h-10 bg-secondary/10 rounded-full flex items-center justify-center">
                      <FileSpreadsheet className="w-5 h-5 text-secondary" />
                    </div>
                    <div>
                      <div className="font-medium">Importação de Arquivo</div>
                      <div className="text-sm text-muted-foreground">
                        Fazer upload de planilha com múltiplos usuários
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

      {registrationType === 'Importacao' && (
        <FormField
          control={form.control}
          name="uploadFile"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="text-base font-medium">Upload da Planilha</FormLabel>
              <FormControl>
                <div className="border-2 border-dashed border-border rounded-lg p-6 text-center hover:border-primary transition-colors">
                  <Upload className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
                  <div className="space-y-2">
                    <p className="text-sm font-medium">
                      Clique para fazer upload ou arraste o arquivo aqui
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Formatos aceitos: .xls, .xlsx, .csv (máx. 10MB)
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
      )}
    </div>
  );
}