import { motion } from "framer-motion";
import { CheckCircle2, XCircle, Clock, User, ArrowRight, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { WizardCard } from "@/components/ui/wizard-card";

interface PendingRegistration {
  id: string;
  fullName: string;
  cpf: string;
  actionType: 'cadastro' | 'cancelamento';
  status: 'pending' | 'submitted' | 'error';
  submittedAt?: string;
}

interface Company {
  id: string;
  name: string;
}

interface SessionSummaryProps {
  company: Company | null;
  companyName?: string;
  registrations: PendingRegistration[];
  onStartNew: () => void;
  onReset: () => void;
}

export function SessionSummary({ company, companyName, registrations, onStartNew, onReset }: SessionSummaryProps) {
  const displayName = company?.name || companyName || 'a empresa';
  const submittedCount = registrations.filter(r => r.status === 'submitted').length;
  const errorCount = registrations.filter(r => r.status === 'error').length;
  const pendingCount = registrations.filter(r => r.status === 'pending').length;

  const allSubmitted = submittedCount > 0 && pendingCount === 0;

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'submitted':
        return <CheckCircle2 className="h-5 w-5 text-green-500" />;
      case 'error':
        return <XCircle className="h-5 w-5 text-destructive" />;
      default:
        return <Clock className="h-5 w-5 text-yellow-500" />;
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'submitted':
        return 'Enviado';
      case 'error':
        return 'Erro';
      default:
        return 'Pendente';
    }
  };

  return (
    <div className="max-w-2xl mx-auto">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="text-center mb-8"
      >
        {allSubmitted ? (
          <>
            <div className="w-20 h-20 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle2 className="h-10 w-10 text-green-500" />
            </div>
            <h1 className="text-2xl font-bold text-foreground mb-2">
              Cadastros enviados com sucesso!
            </h1>
            <p className="text-muted-foreground">
              {submittedCount} cadastro(s) para {displayName}
            </p>
          </>
        ) : (
          <>
            <div className="w-20 h-20 bg-primary/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <User className="h-10 w-10 text-primary" />
            </div>
            <h1 className="text-2xl font-bold text-foreground mb-2">
              Resumo da Sessão
            </h1>
            <p className="text-muted-foreground">
              {registrations.length} cadastro(s) na sessão
            </p>
          </>
        )}
      </motion.div>

      {/* Stats */}
      {registrations.length > 0 && (
        <div className="grid grid-cols-3 gap-4 mb-6">
          <div className="p-4 bg-green-500/10 rounded-lg text-center">
            <p className="text-2xl font-bold text-green-600">{submittedCount}</p>
            <p className="text-xs text-muted-foreground">Enviados</p>
          </div>
          <div className="p-4 bg-yellow-500/10 rounded-lg text-center">
            <p className="text-2xl font-bold text-yellow-600">{pendingCount}</p>
            <p className="text-xs text-muted-foreground">Pendentes</p>
          </div>
          <div className="p-4 bg-destructive/10 rounded-lg text-center">
            <p className="text-2xl font-bold text-destructive">{errorCount}</p>
            <p className="text-xs text-muted-foreground">Erros</p>
          </div>
        </div>
      )}

      {/* Lista de Registros */}
      <WizardCard>
        <h3 className="font-semibold text-foreground mb-4">Cadastros realizados</h3>
        
        {registrations.length === 0 ? (
          <p className="text-center text-muted-foreground py-8">
            Nenhum cadastro realizado ainda
          </p>
        ) : (
          <div className="space-y-3">
            {registrations.map((reg, idx) => (
              <motion.div
                key={reg.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.1 }}
                className="flex items-center justify-between p-3 bg-secondary/30 rounded-lg"
              >
                <div className="flex items-center gap-3">
                  {getStatusIcon(reg.status)}
                  <div>
                    <p className="font-medium text-foreground">{reg.fullName}</p>
                    <p className="text-xs text-muted-foreground">
                      CPF: {reg.cpf} • {reg.actionType === 'cadastro' ? 'Novo cadastro' : 'Cancelamento'}
                    </p>
                  </div>
                </div>
                <span className={`text-xs px-2 py-1 rounded-full ${
                  reg.status === 'submitted' 
                    ? 'bg-green-500/20 text-green-600'
                    : reg.status === 'error'
                    ? 'bg-destructive/20 text-destructive'
                    : 'bg-yellow-500/20 text-yellow-600'
                }`}>
                  {getStatusLabel(reg.status)}
                </span>
              </motion.div>
            ))}
          </div>
        )}

        {/* Actions */}
        <div className="flex flex-col sm:flex-row gap-3 mt-6 pt-4 border-t border-border">
          <Button
            variant="outline"
            onClick={onReset}
            className="flex-1"
          >
            <RotateCcw className="h-4 w-4 mr-2" />
            Trocar Empresa
          </Button>
          <Button
            variant="wizard"
            onClick={onStartNew}
            className="flex-1"
          >
            Novo Cadastro
            <ArrowRight className="h-4 w-4 ml-2" />
          </Button>
        </div>
      </WizardCard>

      {/* Mensagem informativa */}
      {allSubmitted && (
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="text-center text-sm text-muted-foreground mt-6"
        >
          Os cadastros serão analisados pela equipe interna.
          <br />
          Você receberá uma confirmação em breve.
        </motion.p>
      )}
    </div>
  );
}
