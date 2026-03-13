import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { CheckCircle2, AlertTriangle, XCircle, Plus, X, ArrowRight, RefreshCw, CreditCard } from "lucide-react";
import { useNavigate } from "react-router-dom";

interface Props {
  onChangeTab: (tab: string) => void;
}

// Mock data
const mockSubscription = {
  status: "active" as "active" | "pending" | "suspended",
  planName: "Telemedicina Intermediária",
  nextBilling: "15/04/2026",
  monthlyPrice: 49.9,
  holder: { name: "João Silva", cpf: "123.456.789-00" },
  dependents: [
    { id: "1", name: "Maria Silva", relationship: "Cônjuge", active: true },
    { id: "2", name: "Pedro Silva", relationship: "Filho(a)", active: true },
  ],
  maxDependents: 4,
  lastPayment: { date: "15/03/2026", amount: 49.9, status: "paid" as const },
};

const statusConfig = {
  active: { label: "Ativa", color: "#22C55E", icon: CheckCircle2, badgeClass: "bg-green-100 text-green-700 border-green-200" },
  pending: { label: "Pendente", color: "#F59E0B", icon: AlertTriangle, badgeClass: "bg-amber-100 text-amber-700 border-amber-200" },
  suspended: { label: "Suspensa", color: "#EF4444", icon: XCircle, badgeClass: "bg-red-100 text-red-700 border-red-200" },
};

export function AssinaturaDashboard({ onChangeTab }: Props) {
  const navigate = useNavigate();
  const sub = mockSubscription;
  const cfg = statusConfig[sub.status];
  const StatusIcon = cfg.icon;

  return (
    <div className="space-y-6">
      {/* Status Card */}
      <Card className="overflow-hidden">
        <div className="flex">
          <div className="w-1.5 shrink-0" style={{ backgroundColor: cfg.color }} />
          <div className="flex-1 p-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="flex items-center gap-3">
                <StatusIcon className="h-6 w-6" style={{ color: cfg.color }} />
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-semibold text-foreground">{sub.planName}</h2>
                    <Badge className={cfg.badgeClass}>{cfg.label}</Badge>
                  </div>
                  <p className="text-sm text-muted-foreground mt-0.5">
                    Próxima cobrança: {sub.nextBilling}
                  </p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-3xl font-bold text-foreground">
                  R$ {sub.monthlyPrice.toFixed(2).replace(".", ",")}
                </p>
                <p className="text-xs text-muted-foreground">/mês</p>
              </div>
            </div>
          </div>
        </div>
      </Card>

      {/* Conditional Alerts */}
      {sub.status === "pending" && (
        <Alert className="border-amber-300 bg-amber-50 text-amber-900">
          <AlertTriangle className="h-4 w-4 text-amber-600" />
          <AlertDescription className="flex items-center justify-between">
            <span>Seu último pagamento falhou. Atualize seu método de pagamento.</span>
            <Button size="sm" variant="outline" className="border-amber-400 text-amber-700 hover:bg-amber-100 ml-4 shrink-0">
              Atualizar
            </Button>
          </AlertDescription>
        </Alert>
      )}
      {sub.status === "suspended" && (
        <Alert className="border-red-300 bg-red-50 text-red-900">
          <XCircle className="h-4 w-4 text-red-600" />
          <AlertDescription className="flex items-center justify-between">
            <span>Seu acesso está suspenso. Regularize para voltar a usar os serviços.</span>
            <Button size="sm" className="bg-red-600 text-white hover:bg-red-700 ml-4 shrink-0">
              Regularizar
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {/* Grid de Vidas */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-base font-semibold text-foreground">Vidas</h3>
          <span className="text-sm text-muted-foreground">
            {sub.dependents.length} de {sub.maxDependents} dependentes
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {/* Titular */}
          <Card className="border-primary/30">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium text-foreground">{sub.holder.name}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">Titular</p>
                </div>
                <Badge className="bg-green-100 text-green-700 border-green-200">Ativo</Badge>
              </div>
            </CardContent>
          </Card>

          {/* Dependentes */}
          {sub.dependents.map((dep) => (
            <Card key={dep.id}>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-foreground">{dep.name}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">{dep.relationship}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge className={dep.active ? "bg-green-100 text-green-700 border-green-200" : "bg-muted text-muted-foreground"}>
                      {dep.active ? "Ativo" : "Inativo"}
                    </Badge>
                    <button
                      className="h-6 w-6 rounded-full flex items-center justify-center text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                      title="Remover dependente"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}

          {/* Add card */}
          {sub.dependents.length < sub.maxDependents && (
            <button
              onClick={() => onChangeTab("dependentes")}
              className="flex items-center justify-center gap-2 rounded-lg border-2 border-dashed border-muted-foreground/30 p-4 text-muted-foreground hover:border-primary hover:text-primary transition-colors min-h-[72px]"
            >
              <Plus className="h-5 w-5" />
              <span className="text-sm font-medium">Adicionar dependente</span>
            </button>
          )}
        </div>
      </div>

      {/* Último Pagamento */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base">Último pagamento</CardTitle>
            <button
              onClick={() => onChangeTab("pagamentos")}
              className="text-sm text-primary hover:underline flex items-center gap-1"
            >
              Ver todos <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-foreground font-medium">{sub.lastPayment.date}</p>
              <p className="text-lg font-bold text-foreground">
                R$ {sub.lastPayment.amount.toFixed(2).replace(".", ",")}
              </p>
            </div>
            <Badge className="bg-green-100 text-green-700 border-green-200">Pago</Badge>
          </div>
        </CardContent>
      </Card>

      {/* Ações Rápidas */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Ações rápidas</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-3">
            <Button variant="outline" size="sm" onClick={() => onChangeTab("plano")}>
              <RefreshCw className="h-4 w-4 mr-1.5" />
              Trocar plano
            </Button>
            <Button variant="outline" size="sm">
              <CreditCard className="h-4 w-4 mr-1.5" />
              Atualizar pagamento
            </Button>
            <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive hover:bg-destructive/10" onClick={() => navigate("/assinatura/b2c/cancelar")}>
              Cancelar assinatura
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
