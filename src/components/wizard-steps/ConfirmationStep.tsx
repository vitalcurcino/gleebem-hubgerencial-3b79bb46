import { UseFormReturn } from 'react-hook-form';
import { FormData } from '../RegistrationWizard';
import { Button } from '@/components/ui/button';
import { CheckCircle, Download, Smartphone, ExternalLink } from 'lucide-react';

interface ConfirmationStepProps {
  form: UseFormReturn<FormData>;
}

export function ConfirmationStep({ form }: ConfirmationStepProps) {
  const formData = form.getValues();
  const isNewRegistration = formData.desiredAction === 'Cadastro';

  return (
    <div className="space-y-6">
      <div className="text-center mb-8">
        <div className="mx-auto w-20 h-20 bg-gradient-to-br from-green-500 to-emerald-600 rounded-full flex items-center justify-center mb-6">
          <CheckCircle className="w-10 h-10 text-white" />
        </div>
        <h3 className="text-3xl font-bold text-foreground mb-4">
          {isNewRegistration ? 'Cadastro Solicitado!' : 'Cancelamento Solicitado!'}
        </h3>
        <p className="text-lg text-muted-foreground max-w-md mx-auto">
          {isNewRegistration 
            ? 'Sua solicitação foi enviada com sucesso. Em breve você receberá instruções por e-mail.'
            : 'Sua solicitação de cancelamento foi processada. Você receberá confirmação por e-mail.'
          }
        </p>
      </div>

      {/* Resumo do cadastro */}
      <div className="bg-accent/50 rounded-lg p-6 space-y-4">
        <h4 className="font-semibold text-foreground text-lg mb-4">Resumo da Solicitação:</h4>
        
        <div className="grid gap-3 text-sm">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Empresa:</span>
            <span className="font-medium">{formData.companyName}</span>
          </div>
          
          <div className="flex justify-between">
            <span className="text-muted-foreground">E-mail corporativo:</span>
            <span className="font-medium">{formData.companyEmail}</span>
          </div>

          <div className="flex justify-between">
            <span className="text-muted-foreground">Ação:</span>
            <span className={`font-medium ${
              isNewRegistration ? 'text-green-600' : 'text-orange-600'
            }`}>
              {formData.desiredAction}
            </span>
          </div>

          {isNewRegistration && formData.registrationType && (
            <div className="flex justify-between">
              <span className="text-muted-foreground">Tipo de cadastro:</span>
              <span className="font-medium">
                {formData.registrationType === 'Individual' ? 'Individual' : 'Importação de Arquivo'}
              </span>
            </div>
          )}

          {formData.fullName && (
            <div className="flex justify-between">
              <span className="text-muted-foreground">Usuário:</span>
              <span className="font-medium">{formData.fullName}</span>
            </div>
          )}

          {formData.cancellationName && (
            <div className="flex justify-between">
              <span className="text-muted-foreground">Usuário para cancelamento:</span>
              <span className="font-medium">{formData.cancellationName}</span>
            </div>
          )}
        </div>
      </div>

      {isNewRegistration && (
        <>
          {/* Próximos passos */}
          <div className="bg-primary/10 rounded-lg p-6">
            <h4 className="font-semibold text-primary text-lg mb-4">Próximos Passos:</h4>
            <ol className="list-decimal list-inside space-y-3 text-sm text-primary/80">
              <li>Aguarde o e-mail de confirmação com instruções detalhadas</li>
              <li>Verifique se todos os dados estão corretos</li>
              <li>Faça o download do aplicativo Gleebem</li>
              <li>Configure sua conta seguindo as instruções recebidas</li>
            </ol>
          </div>

          {/* Download do app */}
          <div className="text-center space-y-6">
            <div>
              <h4 className="font-semibold text-foreground text-lg mb-2">
                Baixe o Aplicativo Gleebem
              </h4>
              <p className="text-muted-foreground text-sm mb-4">
                Disponível para Android e iOS
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button 
                variant="wizard" 
                size="lg" 
                className="flex items-center gap-3"
                onClick={() => window.open('#', '_blank')}
              >
                <Smartphone className="w-5 h-5" />
                Google Play Store
                <ExternalLink className="w-4 h-4" />
              </Button>

              <Button 
                variant="wizard-outline" 
                size="lg" 
                className="flex items-center gap-3"
                onClick={() => window.open('#', '_blank')}
              >
                <Smartphone className="w-5 h-5" />
                App Store
                <ExternalLink className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </>
      )}

      {/* Informações de contato */}
      <div className="text-center border-t pt-6">
        <p className="text-sm text-muted-foreground mb-2">
          Precisa de ajuda? Entre em contato conosco:
        </p>
        <div className="space-y-1 text-sm">
          <p>
            <strong>E-mail:</strong> 
            <a href="mailto:suporte@gleebem.com" className="text-primary hover:underline ml-1">
              suporte@gleebem.com
            </a>
          </p>
          <p>
            <strong>Telefone:</strong> 
            <a href="tel:+551140041234" className="text-primary hover:underline ml-1">
              (11) 4004-1234
            </a>
          </p>
        </div>
      </div>

      {/* Botão para nova solicitação */}
      <div className="text-center pt-6">
        <Button 
          variant="wizard-outline" 
          onClick={() => window.location.reload()}
          className="flex items-center gap-2"
        >
          Nova Solicitação
        </Button>
      </div>
    </div>
  );
}