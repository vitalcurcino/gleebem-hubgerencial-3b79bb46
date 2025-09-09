import { UseFormReturn } from 'react-hook-form';
import { FormData } from '../RegistrationWizard';
import { FormField, FormItem, FormLabel, FormControl, FormMessage } from '@/components/ui/form';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Input } from '@/components/ui/input';
import { AppIcon } from '@/components/AppIcon';
import { useState } from 'react';
import { isAllowedFileType, getFileTypeError } from '@/lib/validations';

interface RegistrationTypeStepProps {
  form: UseFormReturn<FormData>;
}

export function RegistrationTypeStep({ form }: RegistrationTypeStepProps) {
  const registrationType = form.watch('registrationType');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string>('');
  const [dragActive, setDragActive] = useState(false);

  const handleFileSelect = (file: File | null) => {
    if (!file) {
      setSelectedFile(null);
      setFileError('');
      form.setValue('uploadFile', null);
      return;
    }

    if (!isAllowedFileType(file)) {
      setFileError(getFileTypeError());
      return;
    }

    setSelectedFile(file);
    setFileError('');
    form.setValue('uploadFile', file);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    const file = e.dataTransfer.files?.[0];
    handleFileSelect(file || null);
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    handleFileSelect(file || null);
  };

  return (
    <div className="space-y-6">
      <div className="text-center mb-6">
        <div className="mx-auto w-16 h-16 bg-[#4fb8e6] rounded-full flex items-center justify-center mb-4">
          <AppIcon name="users" className="w-8 h-8 text-white" />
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
                    <div className="w-10 h-10 bg-[#4fb8e6]/20 rounded-full flex items-center justify-center">
                      <AppIcon name="user" className="w-5 h-5 text-[#4fb8e6]" />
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
                    <div className="w-10 h-10 bg-[#4fb8e6]/20 rounded-full flex items-center justify-center">
                      <AppIcon name="sheet" className="w-5 h-5 text-[#4fb8e6]" />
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
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-sm text-[#4fb8e6]">
            <AppIcon name="external" className="w-4 h-4" />
            <a 
              href="https://docs.google.com/spreadsheets/d/1xIcVRbbxkrehtmsMmx5KgSEeBkW55omj/edit?usp=sharing"
              target="_blank"
              rel="noopener noreferrer"
              className="underline hover:no-underline"
            >
              Baixar planilha modelo (Google Sheets)
            </a>
          </div>

          <FormField
            control={form.control}
            name="uploadFile"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-base font-medium">Upload da Planilha</FormLabel>
                <FormControl>
                  <div 
                    className={`border-2 border-dashed rounded-lg p-6 text-center transition-colors cursor-pointer ${
                      dragActive 
                        ? 'border-primary bg-primary/5' 
                        : selectedFile 
                        ? 'border-primary' 
                        : 'border-border hover:border-primary'
                    }`}
                    onDrop={handleDrop}
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onClick={() => document.getElementById('file-upload')?.click()}
                  >
                    <AppIcon name="upload" className="mx-auto w-12 h-12 text-[#4fb8e6] mb-4" />
                    {selectedFile ? (
                      <div className="space-y-2">
                        <p className="text-sm font-medium text-primary">
                          Arquivo selecionado: {selectedFile.name}
                        </p>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleFileSelect(null);
                          }}
                          className="text-xs text-destructive hover:underline"
                        >
                          Remover arquivo
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        <p className="text-sm font-medium">
                          Clique para fazer upload ou arraste o arquivo aqui
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Formatos aceitos: .xls, .xlsx, .csv (máx. 10MB)
                        </p>
                      </div>
                    )}
                    <Input
                      id="file-upload"
                      type="file"
                      accept=".xls,.xlsx,.csv"
                      className="hidden"
                      onChange={handleFileChange}
                    />
                  </div>
                </FormControl>
                {fileError && (
                  <p className="text-sm text-destructive mt-2">{fileError}</p>
                )}
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
      )}
    </div>
  );
}