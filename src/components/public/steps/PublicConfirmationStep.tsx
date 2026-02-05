import { User, Building2, Package, FileText, AlertCircle } from "lucide-react";
import { RegistrationData } from "../PublicRegistrationWizard";
import { Alert, AlertDescription } from "@/components/ui/alert";

interface PublicConfirmationStepProps {
  data: RegistrationData;
  companyName: string;
}

export function PublicConfirmationStep({ data, companyName }: PublicConfirmationStepProps) {
  const isCancellation = data.actionType === 'cancelamento';

  const InfoRow = ({ label, value }: { label: string; value: string | undefined }) => {
    if (!value) return null;
    return (
      <div className="flex justify-between py-1">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-medium text-foreground">{value}</span>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div className="text-center mb-4">
        <h2 className="text-lg font-semibold text-foreground">
          Confirme os dados
        </h2>
        <p className="text-sm text-muted-foreground">
          Revise as informações antes de enviar
        </p>
      </div>

      {/* Tipo de Ação */}
      <div className={`p-4 rounded-lg ${
        isCancellation ? 'bg-destructive/10 border border-destructive/30' : 'bg-primary/10 border border-primary/30'
      }`}>
        <div className="flex items-center gap-2">
          <FileText className={`h-5 w-5 ${isCancellation ? 'text-destructive' : 'text-primary'}`} />
          <span className="font-semibold">
            {isCancellation ? 'Cancelamento de Beneficiário' : 'Novo Cadastro de Beneficiário'}
          </span>
        </div>
      </div>

      {/* Empresa */}
      <div className="p-4 bg-secondary/30 rounded-lg">
        <div className="flex items-center gap-2 mb-2">
          <Building2 className="h-4 w-4 text-muted-foreground" />
          <span className="font-medium text-sm">Empresa</span>
        </div>
        <p className="text-foreground">{companyName}</p>
      </div>

      {/* Beneficiário */}
      <div className="p-4 bg-secondary/30 rounded-lg">
        <div className="flex items-center gap-2 mb-3">
          <User className="h-4 w-4 text-muted-foreground" />
          <span className="font-medium text-sm">Beneficiário</span>
        </div>
        <div className="text-sm space-y-1">
          <InfoRow label="Nome" value={data.fullName} />
          <InfoRow label="CPF" value={data.cpf} />
          <InfoRow label="Nascimento" value={data.birthDate} />
          {!isCancellation && (
            <>
              <InfoRow label="Tipo" value={data.holderType === 'titular' ? 'Titular' : 'Dependente'} />
              {data.holderType === 'dependente' && (
                <InfoRow label="CPF Titular" value={data.holderCpf} />
              )}
              <InfoRow label="Nome da Mãe" value={data.motherName} />
              <InfoRow label="Sexo" value={data.gender === 'masculino' ? 'Masculino' : data.gender === 'feminino' ? 'Feminino' : undefined} />
              <InfoRow label="Celular" value={data.cellphone} />
              <InfoRow label="E-mail" value={data.email} />
              {data.address && (
                <InfoRow 
                  label="Endereço" 
                  value={`${data.address}${data.neighborhood ? `, ${data.neighborhood}` : ''}${data.city ? ` - ${data.city}` : ''}${data.state ? `/${data.state}` : ''}`} 
                />
              )}
            </>
          )}
        </div>
      </div>

      {/* Serviços */}
      {!isCancellation && (
        <div className="p-4 bg-secondary/30 rounded-lg">
          <div className="flex items-center gap-2 mb-3">
            <Package className="h-4 w-4 text-muted-foreground" />
            <span className="font-medium text-sm">Serviços</span>
          </div>
          {data.serviceType === 'completo' ? (
            <p className="text-sm text-foreground">Plano Completo (todos os serviços)</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {data.selectedServices.map((service) => (
                <span
                  key={service}
                  className="text-xs bg-primary/20 text-primary px-2 py-1 rounded-full"
                >
                  {service}
                </span>
              ))}
              {data.selectedServices.length === 0 && (
                <span className="text-sm text-muted-foreground">Nenhum serviço selecionado</span>
              )}
            </div>
          )}
        </div>
      )}

      {/* Observações */}
      {data.observations && (
        <div className="p-4 bg-secondary/30 rounded-lg">
          <div className="flex items-center gap-2 mb-2">
            <FileText className="h-4 w-4 text-muted-foreground" />
            <span className="font-medium text-sm">Observações</span>
          </div>
          <p className="text-sm text-foreground">{data.observations}</p>
        </div>
      )}

      {/* Alerta */}
      <Alert>
        <AlertCircle className="h-4 w-4" />
        <AlertDescription>
          {isCancellation 
            ? 'Após o envio, a solicitação de cancelamento será analisada pela equipe interna.'
            : 'Após o envio, seu cadastro passará por análise e você receberá uma confirmação em breve.'}
        </AlertDescription>
      </Alert>
    </div>
  );
}
