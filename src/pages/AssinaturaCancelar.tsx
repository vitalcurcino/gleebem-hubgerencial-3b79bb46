import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../integrations/supabase/client";
import { Header } from "../components/Header";
import { DashboardSidebar } from "../components/DashboardSidebar";
import { Card, CardContent } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { RadioGroup, RadioGroupItem } from "../components/ui/radio-group";
import { Checkbox } from "../components/ui/checkbox";
import { Label } from "../components/ui/label";
import { Alert, AlertDescription } from "../components/ui/alert";
import { ArrowLeft, HeartCrack, ShieldCheck, Pause, Calendar, AlertTriangle } from "lucide-react";
import { toast } from "../hooks/use-toast";

const REASONS = [
  { value: "expensive", label: "EstÃƒÂ¡ caro para mim" },
  { value: "no_use", label: "NÃƒÂ£o estou utilizando" },
  { value: "unsatisfied", label: "Estou insatisfeito com o serviÃƒÂ§o" },
  { value: "alternative", label: "Encontrei uma alternativa melhor" },
  { value: "other", label: "Outro motivo" },
];

const MOCK_END_DATE = "15/04/2026";
const MOCK_DEPS_COUNT = 2;

export default function AssinaturaCancelar() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [step, setStep] = useState(1);
  const [reason, setReason] = useState("");
  const [confirmed, setConfirmed] = useState(false);

  useEffect(() => {
    const checkAuth = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) { navigate("/auth"); return; }
      setLoading(false);
    };
    checkAuth();
  }, [navigate]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    );
  }

  const handleConfirmCancel = () => {
    toast({ title: "Assinatura cancelada", description: `Seu acesso continua atÃƒÂ© ${MOCK_END_DATE}.` });
    navigate("/assinatura/b2c");
  };

  return (
    <div className="flex min-h-screen w-full overflow-hidden bg-muted/30 text-foreground">
      <DashboardSidebar />
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header />
        <main className="flex-1 overflow-y-auto">
          <div className="mx-auto w-full max-w-2xl p-6 space-y-6">
            {/* Back link */}
            <button
              onClick={() => step > 1 ? setStep(s => s - 1) : navigate("/assinatura/b2c")}
              className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              <ArrowLeft className="h-4 w-4" />
              {step > 1 ? "Voltar" : "Voltar para Assinaturas"}
            </button>

            {/* === Step 1: Reason === */}
            {step === 1 && (
              <Card>
                <CardContent className="pt-8 pb-8 space-y-6">
                  <div className="text-center space-y-2">
                    <HeartCrack className="h-12 w-12 text-muted-foreground/40 mx-auto" />
                    <h2 className="text-xl font-semibold text-foreground">Sentiremos sua falta</h2>
                    <p className="text-sm text-muted-foreground">Antes de ir, nos conte o motivo para podermos melhorar.</p>
                  </div>

                  <RadioGroup value={reason} onValueChange={setReason} className="space-y-3">
                    {REASONS.map((r) => (
                      <label
                        key={r.value}
                        className="flex items-center gap-3 rounded-lg border p-4 cursor-pointer hover:bg-muted/50 transition-colors data-[state=checked]:border-primary"
                      >
                        <RadioGroupItem value={r.value} />
                        <span className="text-sm font-medium text-foreground">{r.label}</span>
                      </label>
                    ))}
                  </RadioGroup>

                  <Button
                    variant="outline"
                    className="w-full"
                    disabled={!reason}
                    onClick={() => setStep(2)}
                  >
                    Continuar cancelamento
                  </Button>
                </CardContent>
              </Card>
            )}

            {/* === Step 2: Retention === */}
            {step === 2 && (
              <Card>
                <CardContent className="pt-8 pb-8 space-y-6">
                  {reason === "expensive" && (
                    <div className="text-center space-y-4">
                      <ShieldCheck className="h-12 w-12 text-primary mx-auto" />
                      <h2 className="text-xl font-semibold text-foreground">Que tal mudar para o plano BÃƒÂ¡sico?</h2>
                      <p className="text-sm text-muted-foreground">
                        Continue com acesso ÃƒÂ  telemedicina por um valor menor. VocÃƒÂª pode trocar agora mesmo.
                      </p>
                      <Button className="w-full" onClick={() => navigate("/assinatura/b2c")}>
                        Trocar plano
                      </Button>
                    </div>
                  )}

                  {reason === "no_use" && (
                    <div className="text-center space-y-4">
                      <Pause className="h-12 w-12 text-primary mx-auto" />
                      <h2 className="text-xl font-semibold text-foreground">Pause por 30 dias</h2>
                      <p className="text-sm text-muted-foreground">
                        Sem cobranÃƒÂ§a durante a pausa. Sua assinatura volta automaticamente apÃƒÂ³s 30 dias.
                      </p>
                      <Button className="w-full" onClick={() => {
                        toast({ title: "Assinatura pausada", description: "Sua assinatura foi pausada por 30 dias." });
                        navigate("/assinatura/b2c");
                      }}>
                        Pausar assinatura
                      </Button>
                    </div>
                  )}

                  {reason !== "expensive" && reason !== "no_use" && (
                    <div className="text-center space-y-4">
                      <Calendar className="h-12 w-12 text-muted-foreground/40 mx-auto" />
                      <h2 className="text-xl font-semibold text-foreground">Seu acesso continua atÃƒÂ© {MOCK_END_DATE}</h2>
                      <p className="text-sm text-muted-foreground">
                        VocÃƒÂª poderÃƒÂ¡ utilizar todos os serviÃƒÂ§os normalmente atÃƒÂ© o fim do ciclo atual.
                      </p>
                    </div>
                  )}

                  <div className="space-y-3 pt-2">
                    <Button className="w-full" size="lg" onClick={() => navigate("/assinatura/b2c")}>
                      Manter assinatura
                    </Button>
                    <button
                      onClick={() => setStep(3)}
                      className="w-full text-center text-sm text-muted-foreground hover:text-foreground transition-colors py-2"
                    >
                      Continuar cancelamento
                    </button>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* === Step 3: Confirm === */}
            {step === 3 && (
              <Card>
                <CardContent className="pt-8 pb-8 space-y-6">
                  <div className="text-center space-y-2">
                    <AlertTriangle className="h-12 w-12 text-destructive mx-auto" />
                    <h2 className="text-xl font-semibold text-foreground">Confirmar cancelamento</h2>
                  </div>

                  <Alert className="border-destructive/30 bg-destructive/5 text-foreground">
                    <AlertDescription>
                      O cancelamento serÃƒÂ¡ efetivado em <strong>{MOCK_END_DATE}</strong>. VocÃƒÂª e{" "}
                      <strong>{MOCK_DEPS_COUNT} dependente{MOCK_DEPS_COUNT > 1 ? "s" : ""}</strong> perderÃƒÂ£o
                      acesso a todos os serviÃƒÂ§os apÃƒÂ³s essa data.
                    </AlertDescription>
                  </Alert>

                  <label className="flex items-start gap-3 cursor-pointer">
                    <Checkbox
                      checked={confirmed}
                      onCheckedChange={(v) => setConfirmed(v === true)}
                      className="mt-0.5"
                    />
                    <span className="text-sm text-foreground">
                      Entendo que perderei acesso aos serviÃƒÂ§os e que meus dependentes tambÃƒÂ©m serÃƒÂ£o desativados.
                    </span>
                  </label>

                  <div className="space-y-3">
                    <Button className="w-full" size="lg" onClick={() => setStep(2)}>
                      Voltar
                    </Button>
                    <Button
                      variant="destructive"
                      className="w-full"
                      disabled={!confirmed}
                      onClick={handleConfirmCancel}
                    >
                      Confirmar cancelamento
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
