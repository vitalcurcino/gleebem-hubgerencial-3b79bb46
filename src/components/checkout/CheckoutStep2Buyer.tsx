import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Plus, X } from "lucide-react";
import { toast } from "sonner";
import {
  formatCPF,
  formatDate,
  formatPhone,
  isValidCPF,
  isValidDate,
  onlyDigits,
} from "@/lib/validations";
import type { Step1Data } from "./CheckoutStep1Auth";
import type { Dependent } from "./CheckoutOrderSummary";
import type { CheckoutPlan } from "@/lib/checkoutPlans";

interface Props {
  userData: Step1Data;
  plan: CheckoutPlan;
  dependents: Dependent[];
  onDependentsChange: (deps: Dependent[]) => void;
  onComplete: (buyerData: BuyerData) => void;
}

export interface BuyerData {
  name: string;
  cpf: string;
  birthDate: string;
  sex: string;
  email: string;
  phone: string;
  dependents: Dependent[];
}

export function CheckoutStep2Buyer({
  userData,
  plan,
  dependents,
  onDependentsChange,
  onComplete,
}: Props) {
  const [name, setName] = useState(userData.name);
  const [birthDate, setBirthDate] = useState(userData.birthDate);
  const [sex, setSex] = useState("");
  const [email, setEmail] = useState(userData.email);
  const [phone, setPhone] = useState(userData.phone);
  const [termsAccepted, setTermsAccepted] = useState(false);

  // Add dependent form
  const [showDepForm, setShowDepForm] = useState(false);
  const [depName, setDepName] = useState("");
  const [depCpf, setDepCpf] = useState("");
  const [depBirth, setDepBirth] = useState("");
  const [depSex, setDepSex] = useState("");
  const [depRelation, setDepRelation] = useState("");

  const inputClass = "border-border rounded-lg focus-visible:ring-primary";
  const cpfDigits = onlyDigits(userData.cpf);

  const resetDepForm = () => {
    setDepName("");
    setDepCpf("");
    setDepBirth("");
    setDepSex("");
    setDepRelation("");
    setShowDepForm(false);
  };

  const addDependent = () => {
    if (!depName.trim()) return toast.error("Nome do dependente obrigatório.");
    if (!isValidCPF(depCpf)) return toast.error("CPF do dependente inválido.");
    if (!isValidDate(depBirth)) return toast.error("Data de nascimento inválida.");
    if (!depSex) return toast.error("Selecione o sexo do dependente.");
    if (!depRelation) return toast.error("Selecione o parentesco.");

    const depCpfDigits = onlyDigits(depCpf);
    if (depCpfDigits === cpfDigits) {
      return toast.error("CPF do dependente não pode ser igual ao do titular.");
    }
    if (dependents.some((d) => onlyDigits(d.cpf) === depCpfDigits)) {
      return toast.error("CPF já adicionado como dependente.");
    }

    onDependentsChange([
      ...dependents,
      {
        name: depName.trim(),
        cpf: formatCPF(depCpf),
        birthDate: depBirth,
        sex: depSex,
        relationship: depRelation,
      },
    ]);
    resetDepForm();
  };

  const removeDep = (idx: number) => {
    onDependentsChange(dependents.filter((_, i) => i !== idx));
  };

  const handleContinue = () => {
    if (!name.trim()) return toast.error("Nome obrigatório.");
    if (!sex) return toast.error("Selecione o sexo.");
    if (!termsAccepted) return toast.error("Aceite os termos para continuar.");

    onComplete({
      name: name.trim(),
      cpf: userData.cpf,
      birthDate,
      sex,
      email: email.trim(),
      phone,
      dependents,
    });
  };

  const atLimit = dependents.length >= plan.maxDependents;

  return (
    <div className="space-y-8">
      {/* Buyer data */}
      <div>
        <h2 className="text-xl font-bold text-foreground">Dados do Comprador</h2>
        <p className="text-sm text-muted-foreground mt-1">Confira seus dados.</p>
      </div>

      <div className="space-y-4">
        <div className="space-y-1.5">
          <Label>Nome completo</Label>
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            className={inputClass}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label>Data de nascimento</Label>
            <Input
              value={birthDate}
              onChange={(e) => setBirthDate(formatDate(e.target.value))}
              maxLength={10}
              className={inputClass}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Sexo</Label>
            <Select value={sex} onValueChange={setSex}>
              <SelectTrigger className={inputClass}>
                <SelectValue placeholder="Selecione" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="M">Masculino</SelectItem>
                <SelectItem value="F">Feminino</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="space-y-1.5">
          <Label>CPF</Label>
          <Input
            value={userData.cpf}
            readOnly
            className={`${inputClass} bg-muted cursor-not-allowed`}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label>E-mail</Label>
            <Input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={inputClass}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Telefone</Label>
            <Input
              value={phone}
              onChange={(e) => setPhone(formatPhone(e.target.value))}
              maxLength={13}
              className={inputClass}
            />
          </div>
        </div>
      </div>

      {/* Dependents */}
      <div className="border-t border-border pt-6">
        <div className="flex items-center justify-between mb-1">
          <h3 className="text-lg font-bold text-foreground">Dependentes</h3>
          <span className="text-sm text-muted-foreground">
            {dependents.length} de {plan.maxDependents}
          </span>
        </div>
        <p className="text-sm text-muted-foreground mb-4">
          Adicione familiares ao seu plano.
        </p>

        {/* List */}
        {dependents.length > 0 && (
          <div className="space-y-2 mb-4">
            {dependents.map((d, i) => (
              <div
                key={i}
                className="flex items-center justify-between bg-muted/50 rounded-lg px-4 py-2.5"
              >
                <div>
                  <p className="text-sm font-medium text-foreground">{d.name}</p>
                  <p className="text-xs text-muted-foreground">
                    CPF: {d.cpf.slice(0, 7)}***-** · {d.relationship}
                  </p>
                </div>
                <button onClick={() => removeDep(i)} className="text-muted-foreground hover:text-destructive">
                  <X className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Limit warning */}
        {atLimit && (
          <p className="text-sm text-amber-600 mb-4">
            Limite de {plan.maxDependents} dependentes no plano {plan.name}.
          </p>
        )}

        {/* Add form */}
        {showDepForm ? (
          <div className="border border-border rounded-lg p-4 space-y-3 mb-4">
            <div className="space-y-1.5">
              <Label className="text-xs">Nome</Label>
              <Input
                value={depName}
                onChange={(e) => setDepName(e.target.value)}
                className={inputClass}
                placeholder="Nome do dependente"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">CPF</Label>
                <Input
                  value={depCpf}
                  onChange={(e) => setDepCpf(formatCPF(e.target.value))}
                  maxLength={14}
                  className={inputClass}
                  placeholder="000.000.000-00"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Data de nascimento</Label>
                <Input
                  value={depBirth}
                  onChange={(e) => setDepBirth(formatDate(e.target.value))}
                  maxLength={10}
                  className={inputClass}
                  placeholder="DD/MM/AAAA"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Sexo</Label>
                <Select value={depSex} onValueChange={setDepSex}>
                  <SelectTrigger className={inputClass}>
                    <SelectValue placeholder="Selecione" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="M">Masculino</SelectItem>
                    <SelectItem value="F">Feminino</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Parentesco</Label>
                <Select value={depRelation} onValueChange={setDepRelation}>
                  <SelectTrigger className={inputClass}>
                    <SelectValue placeholder="Selecione" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Cônjuge">Cônjuge</SelectItem>
                    <SelectItem value="Filho(a)">Filho(a)</SelectItem>
                    <SelectItem value="Pai/Mãe">Pai/Mãe</SelectItem>
                    <SelectItem value="Outro">Outro</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="flex gap-2 pt-1">
              <Button size="sm" onClick={addDependent}>
                Salvar dependente
              </Button>
              <Button size="sm" variant="ghost" onClick={resetDepForm}>
                Cancelar
              </Button>
            </div>
          </div>
        ) : (
          !atLimit && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowDepForm(true)}
              className="mb-4"
            >
              <Plus className="w-4 h-4 mr-1" /> Adicionar dependente
            </Button>
          )
        )}
      </div>

      {/* Terms */}
      <div className="flex items-start gap-2">
        <Checkbox
          checked={termsAccepted}
          onCheckedChange={(v) => setTermsAccepted(v === true)}
          id="terms"
        />
        <label htmlFor="terms" className="text-sm text-muted-foreground leading-tight">
          Li e aceito os{" "}
          <a href="#" className="text-primary hover:underline">
            Termos do contrato de prestação de serviços
          </a>
          .
        </label>
      </div>

      <Button onClick={handleContinue} className="w-full">
        Continuar
      </Button>
    </div>
  );
}
