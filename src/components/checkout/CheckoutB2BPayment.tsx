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
import { CreditCard, Lock, QrCode, FileText, AlertTriangle } from "lucide-react";
import { toast } from "sonner";
import { formatCEP, formatCPF, formatDate, formatPhone, onlyDigits } from "@/lib/validations";
import { fetchCep } from "@/lib/cep";

type PaymentMethod = "card" | "pix" | "boleto";

interface ResponsavelData {
  name: string;
  cpf: string;
  email: string;
  phone: string;
  birthDate: string;
  sex: string;
}

interface Props {
  responsavel: ResponsavelData;
  onComplete: (method: PaymentMethod) => void;
}

function detectBrand(num: string): string {
  const d = onlyDigits(num);
  if (!d) return "";
  if (/^4/.test(d)) return "Visa";
  if (/^(5[1-5]|2[2-7])/.test(d)) return "Mastercard";
  if (/^3[47]/.test(d)) return "Amex";
  if (/^(636|504|509|650|401178|401179|438935|457631|457632|431274|451416|457393|504175|627780|636297|636368)/.test(d)) return "Elo";
  return "";
}

const formatCardNumber = (v: string) => {
  const d = onlyDigits(v).slice(0, 16);
  return d.replace(/(.{4})/g, "$1 ").trim();
};

const formatExpiry = (v: string) => {
  const d = onlyDigits(v).slice(0, 4);
  if (d.length <= 2) return d;
  return `${d.slice(0, 2)}/${d.slice(2)}`;
};

const inputClass = "border-border rounded-lg focus-visible:ring-primary";

export function CheckoutB2BPayment({ responsavel, onComplete }: Props) {
  const [method, setMethod] = useState<PaymentMethod>("card");

  // Card fields
  const [cardNumber, setCardNumber] = useState("");
  const [expiry, setExpiry] = useState("");
  const [cvv, setCvv] = useState("");

  // Cardholder
  const [sameAsResp, setSameAsResp] = useState(false);
  const [holderName, setHolderName] = useState("");
  const [holderCpf, setHolderCpf] = useState("");
  const [holderBirth, setHolderBirth] = useState("");
  const [holderSex, setHolderSex] = useState("");
  const [holderEmail, setHolderEmail] = useState("");
  const [holderPhone, setHolderPhone] = useState("");

  // Address
  const [cep, setCep] = useState("");
  const [street, setStreet] = useState("");
  const [number, setNumber] = useState("");
  const [complement, setComplement] = useState("");
  const [neighborhood, setNeighborhood] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("");
  const [loadingCep, setLoadingCep] = useState(false);

  const [submitting, setSubmitting] = useState(false);

  const brand = detectBrand(cardNumber);

  const applySameAsResp = (checked: boolean) => {
    setSameAsResp(checked);
    if (checked) {
      setHolderName(responsavel.name);
      setHolderCpf(responsavel.cpf);
      setHolderBirth(responsavel.birthDate);
      setHolderSex(responsavel.sex);
      setHolderEmail(responsavel.email);
      setHolderPhone(responsavel.phone);
    }
  };

  const handleCepBlur = async () => {
    const digits = onlyDigits(cep);
    if (digits.length !== 8) return;
    setLoadingCep(true);
    const result = await fetchCep(digits);
    if (result) {
      setStreet(result.logradouro || "");
      setNeighborhood(result.bairro || "");
      setCity(result.localidade || "");
      setState(result.uf || "");
    }
    setLoadingCep(false);
  };

  const handleSubmit = () => {
    if (!cep || !street || !number || !city || !state) {
      return toast.error("Preencha o endereço de cobrança.");
    }
    if (method === "card") {
      if (!cardNumber || !expiry || !cvv) return toast.error("Preencha os dados do cartão.");
      if (!holderName || !holderCpf || !holderEmail) return toast.error("Preencha os dados do titular.");
    }

    setSubmitting(true);
    const msgs: Record<PaymentMethod, string> = {
      card: "Assinatura confirmada! (placeholder)",
      pix: "QR Code gerado! (placeholder)",
      boleto: "Boleto gerado e enviado por e-mail! (placeholder)",
    };
    setTimeout(() => {
      toast.success(msgs[method]);
      setSubmitting(false);
      onComplete(method);
    }, 2000);
  };

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-xl font-bold text-foreground">Pagamento</h2>
        <p className="text-sm text-muted-foreground mt-1">Escolha a forma de pagamento da empresa.</p>
      </div>

      {/* Method selector */}
      <div className="flex gap-3">
        {([
          { key: "card" as const, icon: CreditCard, label: "Cartão de Crédito" },
          { key: "pix" as const, icon: QrCode, label: "PIX" },
          { key: "boleto" as const, icon: FileText, label: "Boleto Bancário" },
        ]).map(({ key, icon: Icon, label }) => (
          <button
            key={key}
            type="button"
            onClick={() => setMethod(key)}
            className={`flex-1 flex items-center justify-center gap-2 rounded-lg border-2 p-3 text-sm font-medium transition-colors ${
              method === key
                ? "border-primary bg-primary/5 text-primary"
                : "border-border text-muted-foreground hover:border-primary/40"
            }`}
          >
            <Icon className="w-4 h-4" /> {label}
          </button>
        ))}
      </div>

      {/* Card fields */}
      {method === "card" && (
        <>
          <div className="border border-border rounded-lg p-5 space-y-4">
            <div className="space-y-1.5">
              <Label>Número do cartão</Label>
              <div className="relative">
                <Input
                  placeholder="0000 0000 0000 0000"
                  value={cardNumber}
                  onChange={(e) => setCardNumber(formatCardNumber(e.target.value))}
                  maxLength={19}
                  className={inputClass}
                />
                {brand && (
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-primary">
                    {brand}
                  </span>
                )}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Validade</Label>
                <Input placeholder="MM/AA" value={expiry} onChange={(e) => setExpiry(formatExpiry(e.target.value))} maxLength={5} className={inputClass} />
              </div>
              <div className="space-y-1.5">
                <Label>Código de segurança</Label>
                <Input placeholder="CVV" value={cvv} onChange={(e) => setCvv(onlyDigits(e.target.value).slice(0, 4))} maxLength={4} className={inputClass} />
              </div>
            </div>
          </div>

          {/* Cardholder */}
          <div className="space-y-4">
            <h3 className="text-lg font-bold text-foreground">Dados do Titular do Cartão</h3>
            <div className="flex items-center gap-2">
              <Checkbox id="same-resp" checked={sameAsResp} onCheckedChange={(v) => applySameAsResp(v === true)} />
              <label htmlFor="same-resp" className="text-sm text-muted-foreground cursor-pointer">Mesmo do responsável</label>
            </div>
            <div className="space-y-1.5">
              <Label>Nome completo</Label>
              <Input value={holderName} onChange={(e) => setHolderName(e.target.value)} className={inputClass} disabled={sameAsResp} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>CPF</Label>
                <Input value={holderCpf} onChange={(e) => setHolderCpf(formatCPF(e.target.value))} maxLength={14} placeholder="000.000.000-00" className={inputClass} disabled={sameAsResp} />
              </div>
              <div className="space-y-1.5">
                <Label>Data de nascimento</Label>
                <Input value={holderBirth} onChange={(e) => setHolderBirth(formatDate(e.target.value))} maxLength={10} placeholder="DD/MM/AAAA" className={inputClass} disabled={sameAsResp} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Sexo</Label>
                <Select value={holderSex} onValueChange={setHolderSex} disabled={sameAsResp}>
                  <SelectTrigger className={inputClass}><SelectValue placeholder="Selecione" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="M">Masculino</SelectItem>
                    <SelectItem value="F">Feminino</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>E-mail</Label>
                <Input type="email" value={holderEmail} onChange={(e) => setHolderEmail(e.target.value)} className={inputClass} disabled={sameAsResp} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>DDI</Label>
                <Input value="+55" readOnly className={`${inputClass} bg-muted cursor-not-allowed`} />
              </div>
              <div className="space-y-1.5">
                <Label>Telefone</Label>
                <Input value={holderPhone} onChange={(e) => setHolderPhone(formatPhone(e.target.value))} maxLength={13} placeholder="00 00000-0000" className={inputClass} disabled={sameAsResp} />
              </div>
            </div>
          </div>
        </>
      )}

      {/* PIX */}
      {method === "pix" && (
        <div className="border border-border rounded-lg p-5 text-center space-y-3">
          <QrCode className="w-10 h-10 mx-auto text-primary" />
          <p className="text-sm text-foreground font-medium">Após confirmar, você receberá um QR Code PIX.</p>
          <p className="text-xs text-muted-foreground">O acesso será liberado em até 30 minutos após a confirmação do pagamento.</p>
        </div>
      )}

      {/* Boleto */}
      {method === "boleto" && (
        <div className="border border-border rounded-lg p-5 text-center space-y-3">
          <FileText className="w-10 h-10 mx-auto text-primary" />
          <p className="text-sm text-foreground font-medium">Boleto será enviado para o e-mail da empresa.</p>
          <div className="flex items-center justify-center gap-2 text-xs text-amber-600">
            <AlertTriangle className="w-3.5 h-3.5" />
            O acesso será liberado em até 3 dias úteis após a compensação do boleto.
          </div>
        </div>
      )}

      {/* Billing address */}
      <div>
        <h3 className="text-lg font-bold text-foreground mb-3">Endereço de cobrança (para NF)</h3>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>CEP</Label>
              <Input placeholder="00000-000" value={cep} onChange={(e) => setCep(formatCEP(e.target.value))} onBlur={handleCepBlur} maxLength={9} className={inputClass} />
              {loadingCep && <p className="text-xs text-muted-foreground">Buscando endereço...</p>}
            </div>
            <div className="space-y-1.5">
              <Label>Número</Label>
              <Input placeholder="Nº" value={number} onChange={(e) => setNumber(e.target.value)} className={inputClass} />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Endereço</Label>
            <Input value={street} onChange={(e) => setStreet(e.target.value)} className={inputClass} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Complemento</Label>
              <Input value={complement} onChange={(e) => setComplement(e.target.value)} className={inputClass} placeholder="Apto, Bloco..." />
            </div>
            <div className="space-y-1.5">
              <Label>Bairro</Label>
              <Input value={neighborhood} onChange={(e) => setNeighborhood(e.target.value)} className={inputClass} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Cidade</Label>
              <Input value={city} onChange={(e) => setCity(e.target.value)} className={inputClass} />
            </div>
            <div className="space-y-1.5">
              <Label>Estado</Label>
              <Input value={state} onChange={(e) => setState(e.target.value)} maxLength={2} className={inputClass} />
            </div>
          </div>
        </div>
      </div>

      <Button onClick={handleSubmit} disabled={submitting} className="w-full" size="lg">
        <Lock className="w-4 h-4 mr-1" />
        {submitting ? "Processando..." : "Confirmar compra"}
      </Button>

      <p className="text-xs text-center text-muted-foreground">Pagamento seguro. Seus dados estão protegidos.</p>
    </div>
  );
}
