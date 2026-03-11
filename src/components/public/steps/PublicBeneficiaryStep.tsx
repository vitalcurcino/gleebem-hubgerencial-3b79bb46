import { useState, useCallback } from "react";
import { User, Users, Loader2 } from "lucide-react";
import { fetchCep } from "@/lib/cep";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { RegistrationData } from "../PublicRegistrationWizard";
import { formatCPF, formatPhone, formatDate, formatCEP, isValidCPF, isValidDate, isValidEmail, isValidCell } from "@/lib/validations";

interface PublicBeneficiaryStepProps {
  data: RegistrationData;
  onUpdate: (updates: Partial<RegistrationData>) => void;
  requireMotherName?: boolean;
}

const STATES = [
  'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA',
  'MT', 'MS', 'MG', 'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN',
  'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO'
];

export function PublicBeneficiaryStep({ data, onUpdate, requireMotherName = false }: PublicBeneficiaryStepProps) {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [cepLoading, setCepLoading] = useState(false);

  const validateField = (field: string, value: string) => {
    let error = '';
    
    switch (field) {
      case 'cpf':
        if (value && !isValidCPF(value)) error = 'CPF inválido';
        break;
      case 'email':
        if (value && !isValidEmail(value)) error = 'E-mail inválido';
        break;
      case 'birthDate':
        if (value && !isValidDate(value)) error = 'Data inválida';
        break;
      case 'holderCpf':
        if (data.holderType === 'dependente' && value && !isValidCPF(value)) error = 'CPF do titular inválido';
        break;
    }
    
    setErrors(prev => ({ ...prev, [field]: error }));
    return !error;
  };

  const handleCPFChange = (value: string) => {
    const formatted = formatCPF(value);
    onUpdate({ cpf: formatted });
    validateField('cpf', formatted);
  };

  const handlePhoneChange = (value: string) => {
    const formatted = formatPhone(value);
    onUpdate({ cellphone: formatted });
  };

  const handleCEPChange = useCallback(async (value: string) => {
    const formatted = formatCEP(value);
    onUpdate({ zipCode: formatted });

    const digits = formatted.replace(/\D/g, '');
    if (digits.length === 8) {
      setCepLoading(true);
      const result = await fetchCep(digits);
      setCepLoading(false);
      if (result) {
        onUpdate({
          address: result.logradouro || data.address,
          neighborhood: result.bairro || data.neighborhood,
          city: result.localidade || data.city,
          state: result.uf || data.state,
        });
      }
    }
  }, [data.address, data.neighborhood, data.city, data.state, onUpdate]);

  const handleDateChange = (value: string) => {
    const formatted = formatDate(value);
    onUpdate({ birthDate: formatted });
    validateField('birthDate', formatted);
  };

  const handleHolderCPFChange = (value: string) => {
    const formatted = formatCPF(value);
    onUpdate({ holderCpf: formatted });
    validateField('holderCpf', formatted);
  };

  const isCancellation = data.actionType === 'cancelamento';

  return (
    <div className="space-y-6">
      <div className="text-center mb-4">
        <h2 className="text-lg font-semibold text-foreground">
          {isCancellation ? 'Dados do beneficiário a cancelar' : 'Dados do beneficiário'}
        </h2>
        <p className="text-sm text-muted-foreground">
          {isCancellation ? 'Informe os dados para identificação' : 'Preencha os dados do titular ou dependente'}
        </p>
      </div>

      {/* Tipo de Beneficiário */}
      {!isCancellation && (
        <div className="flex gap-3 mb-4">
          <button
            type="button"
            onClick={() => onUpdate({ holderType: 'titular', holderCpf: '' })}
            className={`flex-1 p-3 rounded-lg border-2 transition-all flex items-center justify-center gap-2 ${
              data.holderType === 'titular'
                ? 'border-primary bg-primary/10 text-primary'
                : 'border-border hover:border-primary/50'
            }`}
          >
            <User className="h-4 w-4" />
            <span className="font-medium">Titular</span>
          </button>
          <button
            type="button"
            onClick={() => onUpdate({ holderType: 'dependente' })}
            className={`flex-1 p-3 rounded-lg border-2 transition-all flex items-center justify-center gap-2 ${
              data.holderType === 'dependente'
                ? 'border-primary bg-primary/10 text-primary'
                : 'border-border hover:border-primary/50'
            }`}
          >
            <Users className="h-4 w-4" />
            <span className="font-medium">Dependente</span>
          </button>
        </div>
      )}

      {/* CPF do Titular (se dependente) */}
      {data.holderType === 'dependente' && !isCancellation && (
        <div className="p-3 bg-secondary/30 rounded-lg mb-4">
          <Label htmlFor="holderCpf">CPF do Titular *</Label>
          <Input
            id="holderCpf"
            value={data.holderCpf}
            onChange={(e) => handleHolderCPFChange(e.target.value)}
            placeholder="000.000.000-00"
            maxLength={14}
          />
          {errors.holderCpf && <p className="text-xs text-destructive mt-1">{errors.holderCpf}</p>}
        </div>
      )}

      {/* Dados Pessoais */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="sm:col-span-2">
          <Label htmlFor="fullName">Nome Completo *</Label>
          <Input
            id="fullName"
            value={data.fullName}
            onChange={(e) => onUpdate({ fullName: e.target.value })}
            placeholder="Nome completo do beneficiário"
          />
        </div>

        <div>
          <Label htmlFor="cpf">CPF *</Label>
          <Input
            id="cpf"
            value={data.cpf}
            onChange={(e) => handleCPFChange(e.target.value)}
            placeholder="000.000.000-00"
            maxLength={14}
          />
          {errors.cpf && <p className="text-xs text-destructive mt-1">{errors.cpf}</p>}
        </div>

        <div>
          <Label htmlFor="birthDate">Data de Nascimento {!isCancellation && '*'}</Label>
          <Input
            id="birthDate"
            value={data.birthDate}
            onChange={(e) => handleDateChange(e.target.value)}
            placeholder="DD/MM/AAAA"
            maxLength={10}
          />
          {errors.birthDate && <p className="text-xs text-destructive mt-1">{errors.birthDate}</p>}
        </div>
      </div>

      {/* Campos adicionais apenas para cadastro */}
      {!isCancellation && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {requireMotherName && (
              <div className="sm:col-span-2">
                <Label htmlFor="motherName">Nome da Mãe *</Label>
                <Input
                  id="motherName"
                  value={data.motherName}
                  onChange={(e) => onUpdate({ motherName: e.target.value })}
                  placeholder="Nome completo da mãe"
                />
                {requireMotherName && !data.motherName.trim() && (
                  <p className="text-xs text-muted-foreground mt-1">Obrigatório para plano odontológico</p>
                )}
              </div>
            )}

            <div>
              <Label htmlFor="gender">Sexo</Label>
              <Select value={data.gender} onValueChange={(v) => onUpdate({ gender: v })}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="masculino">Masculino</SelectItem>
                  <SelectItem value="feminino">Feminino</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="cellphone">Celular *</Label>
              <Input
                id="cellphone"
                value={data.cellphone}
                onChange={(e) => handlePhoneChange(e.target.value)}
                placeholder="00 00000-0000"
                maxLength={13}
              />
              {data.cellphone && !isValidCell(data.cellphone) && (
                <p className="text-xs text-destructive mt-1">Celular inválido</p>
              )}
            </div>

            <div className="sm:col-span-2">
              <Label htmlFor="email">E-mail *</Label>
              <Input
                id="email"
                type="email"
                value={data.email}
                onChange={(e) => {
                  onUpdate({ email: e.target.value });
                  validateField('email', e.target.value);
                }}
                placeholder="email@exemplo.com"
              />
              {errors.email && <p className="text-xs text-destructive mt-1">{errors.email}</p>}
            </div>
          </div>

          {/* Endereço */}
          <div className="space-y-4">
            <h3 className="font-medium text-foreground">Endereço</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="zipCode">CEP</Label>
                <div className="relative">
                  <Input
                    id="zipCode"
                    value={data.zipCode}
                    onChange={(e) => handleCEPChange(e.target.value)}
                    placeholder="00000-000"
                    maxLength={9}
                  />
                  {cepLoading && (
                    <Loader2 className="absolute right-3 top-2.5 h-4 w-4 animate-spin text-muted-foreground" />
                  )}
                </div>
              </div>

              <div>
                <Label htmlFor="address">Endereço</Label>
                <Input
                  id="address"
                  value={data.address}
                  onChange={(e) => onUpdate({ address: e.target.value })}
                  placeholder="Rua, Avenida..."
                />
              </div>

              <div>
                <Label htmlFor="addressNumber">Número *</Label>
                <Input
                  id="addressNumber"
                  value={data.addressNumber}
                  onChange={(e) => onUpdate({ addressNumber: e.target.value })}
                  placeholder="Nº"
                />
              </div>

              <div>
                <Label htmlFor="neighborhood">Bairro</Label>
                <Input
                  id="neighborhood"
                  value={data.neighborhood}
                  onChange={(e) => onUpdate({ neighborhood: e.target.value })}
                  placeholder="Bairro"
                />
              </div>

              <div>
                <Label htmlFor="city">Cidade</Label>
                <Input
                  id="city"
                  value={data.city}
                  onChange={(e) => onUpdate({ city: e.target.value })}
                  placeholder="Cidade"
                />
              </div>

              <div>
                <Label htmlFor="state">Estado</Label>
                <Select value={data.state} onValueChange={(v) => onUpdate({ state: v })}>
                  <SelectTrigger>
                    <SelectValue placeholder="UF" />
                  </SelectTrigger>
                  <SelectContent>
                    {STATES.map(uf => (
                      <SelectItem key={uf} value={uf}>{uf}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Observações (para cancelamento) */}
      {isCancellation && (
        <div>
          <Label htmlFor="observations">Motivo do Cancelamento</Label>
          <Textarea
            id="observations"
            value={data.observations}
            onChange={(e) => onUpdate({ observations: e.target.value })}
            placeholder="Informe o motivo do cancelamento (opcional)"
            rows={3}
          />
        </div>
      )}
    </div>
  );
}
