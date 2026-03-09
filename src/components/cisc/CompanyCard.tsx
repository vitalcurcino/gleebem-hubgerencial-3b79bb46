import { Building2, Calendar, Phone, Mail, AlertCircle, CheckCircle2, Clock } from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ContactButton } from "./ContactButton";
import { NPSInput } from "./NPSInput";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { cn } from "@/lib/utils";
import { getIdealSinistralidade, getSinistralityStatus, formatSinistralidade } from "@/lib/sinistralidade-ideal";

interface CompanyCardProps {
  company: {
    company_id: string;
    company_name: string;
    cnpj: string | null;
    email: string | null;
    phone: string | null;
    last_contact_date: string | null;
    last_contact_by: string | null;
    contacts_this_month: number;
    last_nps: number | null;
    last_nps_date: string | null;
    vidas_ativas?: number | null;
    sinistralidade?: number | null;
  };
  onContactAdded: () => void;
  onNPSAdded: () => void;
}

export function CompanyCard({
  company,
  onContactAdded,
  onNPSAdded,
}: CompanyCardProps) {
  const formatDate = (date: string | null) => {
    if (!date) return "Nunca";
    try {
      return format(new Date(date), "dd/MM/yyyy", { locale: ptBR });
    } catch {
      return "Data inválida";
    }
  };

  const getNPSColor = (nps: number | null) => {
    if (nps === null) return "secondary";
    if (nps >= 9) return "default";
    if (nps >= 7) return "secondary";
    return "destructive";
  };

  const getNPSLabel = (nps: number | null) => {
    if (nps === null) return "Sem NPS";
    if (nps >= 9) return "Promotor";
    if (nps >= 7) return "Neutro";
    return "Detrator";
  };

  // Calcular status da empresa
  const getCompanyStatus = () => {
    if (!company.last_contact_date) {
      return {
        label: "Sem Contato",
        icon: Clock,
        color: "text-orange-500",
        bgColor: "bg-orange-50 dark:bg-orange-950/20",
        borderColor: "border-orange-200 dark:border-orange-800",
      };
    }

    const daysSinceContact = Math.floor(
      (Date.now() - new Date(company.last_contact_date).getTime()) /
        (1000 * 60 * 60 * 24)
    );

    if (daysSinceContact > 30) {
      return {
        label: "Precisa Atenção",
        icon: AlertCircle,
        color: "text-destructive",
        bgColor: "bg-red-50 dark:bg-red-950/20",
        borderColor: "border-red-200 dark:border-red-800",
      };
    }

    return {
      label: "Ativo",
      icon: CheckCircle2,
      color: "text-blue-600",
      bgColor: "bg-blue-50 dark:bg-blue-950/20",
      borderColor: "border-blue-200 dark:border-blue-800",
    };
  };

  const status = getCompanyStatus();
  const StatusIcon = status.icon;

  return (
    <Card
      className={cn(
        "group hover:shadow-lg transition-all duration-200 hover:scale-[1.02] border-l-4",
        status.borderColor
      )}
    >
      <CardHeader className="pb-4">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3 flex-1 min-w-0">
            <div className={cn("p-3 rounded-xl", status.bgColor)}>
              <Building2 className={cn("h-5 w-5", status.color)} />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="font-semibold text-lg mb-1 truncate">
                {company.company_name}
              </h3>
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <Badge variant="outline" className="font-normal">
                  <StatusIcon className="h-3 w-3 mr-1" />
                  {status.label}
                </Badge>
                {company.contacts_this_month > 0 && (
                  <Badge variant="secondary" className="font-normal">
                    {company.contacts_this_month} contato{company.contacts_this_month !== 1 ? "s" : ""}/mês
                  </Badge>
                )}
              </div>
            </div>
          </div>

          {/* NPS Badge */}
          {company.last_nps !== null && (
            <div className="flex flex-col items-end gap-1">
              <Badge variant={getNPSColor(company.last_nps)} className="text-sm font-semibold">
                NPS {company.last_nps}
              </Badge>
              <span className="text-xs text-muted-foreground">
                {getNPSLabel(company.last_nps)}
              </span>
            </div>
          )}
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Info Grid */}
        <div className="grid gap-3">
          {/* Último Contato */}
          <div className="flex items-center gap-2 text-sm p-2 rounded-md bg-muted/30">
            <Calendar className="h-4 w-4 text-muted-foreground flex-shrink-0" />
            <div className="flex-1 min-w-0">
              <span className="text-muted-foreground">
                {company.last_contact_date ? (
                  <>
                    <span className="font-medium text-foreground">
                      {formatDate(company.last_contact_date)}
                    </span>
                    {company.last_contact_by && (
                      <span className="ml-1">· {company.last_contact_by}</span>
                    )}
                  </>
                ) : (
                  <span className="font-medium">Nenhum contato registrado</span>
                )}
              </span>
            </div>
          </div>

          {/* Contatos (se houver email ou telefone) */}
          {(company.email || company.phone) && (
            <div className="flex flex-wrap gap-2">
              {company.email && (
                <div className="flex items-center gap-2 text-sm px-2 py-1 rounded-md bg-muted/30 flex-1 min-w-0">
                  <Mail className="h-3.5 w-3.5 text-muted-foreground flex-shrink-0" />
                  <span className="truncate text-muted-foreground">{company.email}</span>
                </div>
              )}
              {company.phone && (
                <div className="flex items-center gap-2 text-sm px-2 py-1 rounded-md bg-muted/30">
                  <Phone className="h-3.5 w-3.5 text-muted-foreground" />
                  <span className="text-muted-foreground">{company.phone}</span>
                </div>
              )}
            </div>
          )}

          {/* Sinistralidade */}
          {company.vidas_ativas != null && company.vidas_ativas >= 10 && (() => {
            const sinStatus = getSinistralityStatus(company.vidas_ativas!, company.sinistralidade);
            const ideal = getIdealSinistralidade(company.vidas_ativas!);
            const color = sinStatus === "below"
              ? "text-destructive bg-destructive/10"
              : sinStatus === "ok"
              ? "text-emerald-600 bg-emerald-50 dark:bg-emerald-950/30"
              : "text-muted-foreground bg-muted/30";
            return (
              <div className={cn("flex items-center gap-2 text-sm p-2 rounded-md", color)}>
                <span className="font-medium">Sinist: {formatSinistralidade(company.sinistralidade)}</span>
                {ideal != null && <span className="opacity-70">· Ideal: ≥{ideal}%</span>}
                <span className="opacity-60">({company.vidas_ativas} vidas)</span>
              </div>
            );
          })()}
        </div>

        {/* Actions */}
        <div className="flex flex-wrap gap-2 pt-3 border-t">
          <ContactButton
            companyId={company.company_id}
            companyName={company.company_name}
            onSuccess={onContactAdded}
          />
          <NPSInput
            companyId={company.company_id}
            companyName={company.company_name}
            onSuccess={onNPSAdded}
          />
        </div>
      </CardContent>
    </Card>
  );
}
