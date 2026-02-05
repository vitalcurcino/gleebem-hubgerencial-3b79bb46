import { Check, Package } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { RegistrationData } from "../PublicRegistrationWizard";

interface PublicServicesStepProps {
  data: RegistrationData;
  onUpdate: (updates: Partial<RegistrationData>) => void;
  availableServices: string[];
}

export function PublicServicesStep({ data, onUpdate, availableServices }: PublicServicesStepProps) {
  const isCancellation = data.actionType === 'cancelamento';

  if (isCancellation) {
    return (
      <div className="text-center py-8">
        <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
          <Package className="h-8 w-8 text-muted-foreground" />
        </div>
        <h2 className="text-lg font-semibold text-foreground mb-2">
          Cancelamento de Serviços
        </h2>
        <p className="text-sm text-muted-foreground max-w-md mx-auto">
          Ao cancelar, todos os serviços vinculados ao beneficiário serão encerrados.
          Você pode prosseguir para a confirmação.
        </p>
      </div>
    );
  }

  const handleServiceTypeChange = (type: string) => {
    if (type === 'completo') {
      onUpdate({ serviceType: 'completo', selectedServices: availableServices });
    } else {
      onUpdate({ serviceType: 'especifico', selectedServices: [] });
    }
  };

  const handleServiceToggle = (service: string, checked: boolean) => {
    const newServices = checked
      ? [...data.selectedServices, service]
      : data.selectedServices.filter(s => s !== service);
    onUpdate({ selectedServices: newServices });
  };

  return (
    <div className="space-y-6">
      <div className="text-center mb-4">
        <h2 className="text-lg font-semibold text-foreground">
          Serviços a contratar
        </h2>
        <p className="text-sm text-muted-foreground">
          Selecione os serviços para o beneficiário
        </p>
      </div>

      {availableServices.length === 0 ? (
        <div className="text-center py-8 text-muted-foreground">
          <Package className="h-12 w-12 mx-auto mb-4 opacity-50" />
          <p>Nenhum serviço configurado para esta empresa.</p>
          <p className="text-xs mt-2">Entre em contato com a administração.</p>
        </div>
      ) : (
        <>
          {/* Tipo de contratação */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => handleServiceTypeChange('completo')}
              className={`p-4 rounded-lg border-2 transition-all flex items-center gap-3 ${
                data.serviceType === 'completo'
                  ? 'border-primary bg-primary/10'
                  : 'border-border hover:border-primary/50'
              }`}
            >
              <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                data.serviceType === 'completo' ? 'bg-primary text-primary-foreground' : 'bg-muted'
              }`}>
                <Package className="h-5 w-5" />
              </div>
              <div className="text-left">
                <p className="font-medium">Plano Completo</p>
                <p className="text-xs text-muted-foreground">Todos os serviços</p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => handleServiceTypeChange('especifico')}
              className={`p-4 rounded-lg border-2 transition-all flex items-center gap-3 ${
                data.serviceType === 'especifico'
                  ? 'border-primary bg-primary/10'
                  : 'border-border hover:border-primary/50'
              }`}
            >
              <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                data.serviceType === 'especifico' ? 'bg-primary text-primary-foreground' : 'bg-muted'
              }`}>
                <Check className="h-5 w-5" />
              </div>
              <div className="text-left">
                <p className="font-medium">Selecionar</p>
                <p className="text-xs text-muted-foreground">Escolher serviços</p>
              </div>
            </button>
          </div>

          {/* Lista de serviços (se específico) */}
          {data.serviceType === 'especifico' && (
            <div className="space-y-3 p-4 bg-secondary/20 rounded-lg">
              <p className="text-sm font-medium text-foreground mb-3">
                Serviços disponíveis:
              </p>
              {availableServices.map((service) => (
                <div key={service} className="flex items-center space-x-3">
                  <Checkbox
                    id={service}
                    checked={data.selectedServices.includes(service)}
                    onCheckedChange={(checked) => handleServiceToggle(service, !!checked)}
                  />
                  <Label htmlFor={service} className="cursor-pointer">
                    {service}
                  </Label>
                </div>
              ))}
            </div>
          )}

          {/* Resumo dos serviços selecionados */}
          {data.serviceType === 'completo' && (
            <div className="p-4 bg-primary/5 rounded-lg">
              <p className="text-sm font-medium text-foreground mb-2">
                Serviços incluídos:
              </p>
              <div className="flex flex-wrap gap-2">
                {availableServices.map((service) => (
                  <span
                    key={service}
                    className="text-xs bg-primary/20 text-primary px-2 py-1 rounded-full"
                  >
                    {service}
                  </span>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
