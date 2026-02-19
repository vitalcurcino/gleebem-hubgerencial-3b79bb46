import { UserPlus, UserMinus, Upload } from "lucide-react";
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

      {/* Tipo de Ação */}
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

      {/* Tipo de cadastro: individual vs importação */}
      {data.actionType === 'cadastro' && (
        <div className="mt-6">
          <p className="text-sm font-medium text-foreground mb-3 text-center">Como deseja cadastrar?</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => onUpdate({ registrationType: 'individual' })}
              className={`p-4 rounded-lg border-2 transition-all flex flex-col items-center gap-2 ${
                data.registrationType === 'individual'
                  ? 'border-primary bg-primary/10 text-primary'
                  : 'border-border hover:border-primary/50 text-muted-foreground hover:text-foreground'
              }`}
            >
              <UserPlus className="h-5 w-5" />
              <div className="text-center">
                <p className="font-medium text-sm">Cadastro Individual</p>
                <p className="text-xs text-muted-foreground mt-0.5">Um beneficiário por vez</p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onUpdate({ registrationType: 'importacao' })}
              className={`p-4 rounded-lg border-2 transition-all flex flex-col items-center gap-2 ${
                data.registrationType === 'importacao'
                  ? 'border-primary bg-primary/10 text-primary'
                  : 'border-border hover:border-primary/50 text-muted-foreground hover:text-foreground'
              }`}
            >
              <Upload className="h-5 w-5" />
              <div className="text-center">
                <p className="font-medium text-sm">Importar Planilha</p>
                <p className="text-xs text-muted-foreground mt-0.5">Vários de uma vez</p>
              </div>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
