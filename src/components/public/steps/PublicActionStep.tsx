import { UserPlus, UserMinus } from "lucide-react";
import { RegistrationData } from "../PublicRegistrationWizard";

interface PublicActionStepProps {
  data: RegistrationData;
  onUpdate: (updates: Partial<RegistrationData>) => void;
}

export function PublicActionStep({ data, onUpdate }: PublicActionStepProps) {
  return (
    <div className="space-y-4">
      <div className="text-center mb-6">
        <h2 className="text-lg font-semibold text-foreground">
          O que você deseja fazer?
        </h2>
        <p className="text-sm text-muted-foreground">
          Selecione a ação desejada
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <button
          type="button"
          onClick={() => onUpdate({ actionType: 'cadastro' })}
          className={`p-6 rounded-lg border-2 transition-all flex flex-col items-center gap-3 ${
            data.actionType === 'cadastro'
              ? 'border-primary bg-primary/10 text-primary'
              : 'border-border hover:border-primary/50 text-muted-foreground hover:text-foreground'
          }`}
        >
          <div className={`w-14 h-14 rounded-full flex items-center justify-center ${
            data.actionType === 'cadastro' ? 'bg-primary text-primary-foreground' : 'bg-muted'
          }`}>
            <UserPlus className="h-7 w-7" />
          </div>
          <div className="text-center">
            <p className="font-semibold">Cadastrar Novo</p>
            <p className="text-xs text-muted-foreground mt-1">
              Incluir titular ou dependente
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onUpdate({ actionType: 'cancelamento' })}
          className={`p-6 rounded-lg border-2 transition-all flex flex-col items-center gap-3 ${
            data.actionType === 'cancelamento'
              ? 'border-destructive bg-destructive/10 text-destructive'
              : 'border-border hover:border-destructive/50 text-muted-foreground hover:text-foreground'
          }`}
        >
          <div className={`w-14 h-14 rounded-full flex items-center justify-center ${
            data.actionType === 'cancelamento' ? 'bg-destructive text-destructive-foreground' : 'bg-muted'
          }`}>
            <UserMinus className="h-7 w-7" />
          </div>
          <div className="text-center">
            <p className="font-semibold">Cancelar Usuário</p>
            <p className="text-xs text-muted-foreground mt-1">
              Remover beneficiário existente
            </p>
          </div>
        </button>
      </div>
    </div>
  );
}
