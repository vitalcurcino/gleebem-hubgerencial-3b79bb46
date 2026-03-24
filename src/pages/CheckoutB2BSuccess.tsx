import { useLocation, useNavigate } from "react-router-dom";
import { Button } from "../components/ui/button";
import { CheckCircle2, Copy, Building2, Users, Info } from "lucide-react";
import { toast } from "sonner";

interface SuccessState {
  nomeFantasia: string;
  responsavelEmail: string;
  paymentMethod: "card" | "pix" | "boleto";
  lives: number;
}

function CopyButton({ text }: { text: string }) {
  const copy = () => {
    navigator.clipboard.writeText(text);
    toast.success("Copiado!");
  };
  return (
    <button onClick={copy} className="text-primary hover:text-primary/80 transition-colors" title="Copiar">
      <Copy className="w-4 h-4" />
    </button>
  );
}

export default function CheckoutB2BSuccess() {
  const location = useLocation();
  const navigate = useNavigate();
  const state = (location.state as SuccessState) || {
    nomeFantasia: "Empresa",
    responsavelEmail: "responsavel@empresa.com",
    paymentMethod: "card",
    lives: 50,
  };

  const tempPassword = "Gl33b3m@2024";

  const paymentNotice: Record<string, string | null> = {
    card: null,
    pix: "Aguardando confirmação do PIX. Acesso em até 30 minutos.",
    boleto: "Boleto enviado por e-mail. Acesso em até 3 dias úteis após compensação.",
  };

  const notice = paymentNotice[state.paymentMethod];

  return (
    <div className="min-h-screen bg-muted/30 flex items-center justify-center px-4 py-12">
      <div className="max-w-lg w-full text-center space-y-6">
        {/* Animated check */}
        <div className="flex justify-center">
          <div className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center animate-in zoom-in duration-500">
            <CheckCircle2 className="w-12 h-12 text-primary" />
          </div>
        </div>

        <div>
          <h1 className="text-2xl md:text-[28px] font-bold text-foreground">
            Bem-vinda, {state.nomeFantasia}!
          </h1>
          <p className="text-muted-foreground mt-1">
            Acesse o Portal Empresarial para cadastrar colaboradores.
          </p>
        </div>

        {/* Payment notice */}
        {notice && (
          <div className="flex items-start gap-2 text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-lg p-3 text-left">
            <Info className="w-4 h-4 mt-0.5 shrink-0" />
            {notice}
          </div>
        )}

        {/* Credentials card */}
        <div className="border-2 border-primary rounded-xl bg-primary/5 p-6 text-left space-y-4">
          <p className="text-sm font-semibold text-foreground">Credenciais do responsável:</p>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">E-mail</p>
                <p className="font-mono font-medium text-foreground">{state.responsavelEmail}</p>
              </div>
              <CopyButton text={state.responsavelEmail} />
            </div>

            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">Senha temporária</p>
                <p className="font-mono font-medium text-foreground">{tempPassword}</p>
              </div>
              <CopyButton text={tempPassword} />
            </div>
          </div>

          <p className="text-xs text-muted-foreground">
            Recomendamos alterar a senha no primeiro acesso.
          </p>
        </div>

        {/* Info card */}
        <div className="border border-border rounded-xl bg-card p-5 text-left space-y-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center">
              <Users className="w-5 h-5 text-muted-foreground" />
            </div>
            <div>
              <p className="text-sm font-medium text-foreground">{state.lives} vidas contratadas</p>
              <p className="text-xs text-muted-foreground">
                Cadastre seus colaboradores no Portal Empresarial.
              </p>
            </div>
          </div>
          <p className="text-xs text-muted-foreground pl-[52px]">
            As vidas não são ativadas automaticamente — a empresa cadastra cada colaborador após o acesso.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <Button className="w-full" size="lg" onClick={() => navigate("/assinatura/b2b")}>
            <Building2 className="w-4 h-4 mr-1" /> Acessar Portal Empresarial
          </Button>
        </div>
      </div>
    </div>
  );
}
