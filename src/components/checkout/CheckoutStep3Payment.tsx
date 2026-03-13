import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CreditCard, Lock } from "lucide-react";
import { toast } from "sonner";
import { formatCEP, onlyDigits } from "@/lib/validations";
import { fetchCep } from "@/lib/cep";

export function CheckoutStep3Payment() {
  const [cardNumber, setCardNumber] = useState("");
  const [cardName, setCardName] = useState("");
  const [expiry, setExpiry] = useState("");
  const [cvv, setCvv] = useState("");

  const [cep, setCep] = useState("");
  const [street, setStreet] = useState("");
  const [number, setNumber] = useState("");
  const [complement, setComplement] = useState("");
  const [neighborhood, setNeighborhood] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("");
  const [loadingCep, setLoadingCep] = useState(false);

  const [submitting, setSubmitting] = useState(false);

  const inputClass = "border-border rounded-lg focus-visible:ring-primary";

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

  const formatCardNumber = (v: string) => {
    const d = onlyDigits(v).slice(0, 16);
    return d.replace(/(.{4})/g, "$1 ").trim();
  };

  const formatExpiry = (v: string) => {
    const d = onlyDigits(v).slice(0, 4);
    if (d.length <= 2) return d;
    return `${d.slice(0, 2)}/${d.slice(2)}`;
  };

  const handleSubmit = () => {
    if (!cardNumber || !cardName || !expiry || !cvv) {
      return toast.error("Preencha os dados do cartão.");
    }
    if (!cep || !street || !number || !city || !state) {
      return toast.error("Preencha o endereço de cobrança.");
    }

    setSubmitting(true);
    // Placeholder — will be replaced with Stripe integration
    setTimeout(() => {
      toast.success("Assinatura confirmada! (placeholder)");
      setSubmitting(false);
    }, 2000);
  };

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-xl font-bold text-foreground">Pagamento</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Informe os dados do cartão de crédito.
        </p>
      </div>

      {/* Card */}
      <div className="border border-border rounded-lg p-5 space-y-4">
        <div className="flex items-center gap-2 text-sm font-medium text-foreground">
          <CreditCard className="w-4 h-4" /> Cartão de crédito
        </div>

        <div className="space-y-1.5">
          <Label>Número do cartão</Label>
          <Input
            placeholder="0000 0000 0000 0000"
            value={cardNumber}
            onChange={(e) => setCardNumber(formatCardNumber(e.target.value))}
            maxLength={19}
            className={inputClass}
          />
        </div>

        <div className="space-y-1.5">
          <Label>Nome no cartão</Label>
          <Input
            placeholder="Como impresso no cartão"
            value={cardName}
            onChange={(e) => setCardName(e.target.value)}
            className={inputClass}
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label>Validade</Label>
            <Input
              placeholder="MM/AA"
              value={expiry}
              onChange={(e) => setExpiry(formatExpiry(e.target.value))}
              maxLength={5}
              className={inputClass}
            />
          </div>
          <div className="space-y-1.5">
            <Label>CVV</Label>
            <Input
              placeholder="000"
              value={cvv}
              onChange={(e) => setCvv(onlyDigits(e.target.value).slice(0, 4))}
              maxLength={4}
              className={inputClass}
            />
          </div>
        </div>
      </div>

      {/* Address */}
      <div>
        <h3 className="text-lg font-bold text-foreground mb-3">Endereço de cobrança</h3>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>CEP</Label>
              <Input
                placeholder="00000-000"
                value={cep}
                onChange={(e) => setCep(formatCEP(e.target.value))}
                onBlur={handleCepBlur}
                maxLength={9}
                className={inputClass}
              />
              {loadingCep && (
                <p className="text-xs text-muted-foreground">Buscando endereço...</p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label>Número</Label>
              <Input
                placeholder="Nº"
                value={number}
                onChange={(e) => setNumber(e.target.value)}
                className={inputClass}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Rua</Label>
            <Input
              value={street}
              onChange={(e) => setStreet(e.target.value)}
              className={inputClass}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Complemento</Label>
              <Input
                value={complement}
                onChange={(e) => setComplement(e.target.value)}
                className={inputClass}
                placeholder="Apto, Bloco..."
              />
            </div>
            <div className="space-y-1.5">
              <Label>Bairro</Label>
              <Input
                value={neighborhood}
                onChange={(e) => setNeighborhood(e.target.value)}
                className={inputClass}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Cidade</Label>
              <Input
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className={inputClass}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Estado</Label>
              <Input
                value={state}
                onChange={(e) => setState(e.target.value)}
                maxLength={2}
                className={inputClass}
              />
            </div>
          </div>
        </div>
      </div>

      <Button onClick={handleSubmit} disabled={submitting} className="w-full" size="lg">
        <Lock className="w-4 h-4 mr-1" />
        {submitting ? "Processando..." : "Confirmar compra"}
      </Button>

      <p className="text-xs text-center text-muted-foreground">
        Pagamento seguro. Seus dados estão protegidos.
      </p>
    </div>
  );
}
