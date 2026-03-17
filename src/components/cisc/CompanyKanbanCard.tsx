import { useState } from "react";
import { AlertTriangle, CheckCircle2, Clock, XCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { ContactButton } from "./ContactButton";
import { NPSInput } from "./NPSInput";
import { ChurnDialog } from "./ChurnDialog";
import { cn } from "@/lib/utils";
import { getIdealSinistralidade, getSinistralityStatus, formatSinistralidade } from "@/lib/sinistralidade-ideal";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

export type CompanyStatus = "needs-attention" | "waiting" | "active";

export interface KanbanCompany {
  company_id: string;
  company_name: string;
  email: string | null;
  phone: string | null;
  last_contact_date: string | null;
  last_contact_by: string | null;
  contacts_this_month: number;
  last_nps: number | null;
  last_nps_date: string | null;
  status: CompanyStatus;
  daysSinceContact: number | null;
  vidas_ativas: number | null;
  sinistralidade: number | null;
}

interface CompanyKanbanCardProps {
  company: KanbanCompany;
  onContactAdded: () => void;
  onNPSAdded: () => void;
}

const statusConfig: Record<CompanyStatus, { badge: string; variant: "destructive" | "secondary" | "default"; borderColor: string }> = {
  "needs-attention": { badge: "Precisa Atenção", variant: "destructive", borderColor: "border-l-destructive" },
  "waiting": { badge: "Sem Contato", variant: "secondary", borderColor: "border-l-orange-400" },
  "active": { badge: "Ativo", variant: "default", borderColor: "border-l-blue-500" },
};

export function CompanyKanbanCard({ company, onContactAdded, onNPSAdded }: CompanyKanbanCardProps) {
  const [churnOpen, setChurnOpen] = useState(false);
  const config = statusConfig[company.status];

  const contactLabel = () => {
    if (!company.last_contact_date) return "Nenhum contato registrado";
    return `Ultimo: ${company.daysSinceContact} dias atras`;
  };

  const ContactIcon = company.status === "needs-attention" ? AlertTriangle
    : company.status === "active" ? CheckCircle2
    : Clock;

  const contactIconColor = company.status === "needs-attention" ? "text-destructive"
    : company.status === "active" ? "text-blue-500"
    : "text-muted-foreground";

  return (
    <>
      <div className={cn(
        "bg-card rounded-lg border border-l-4 p-4 space-y-3 hover:shadow-md transition-shadow",
        config.borderColor
      )}>
        {/* Header */}
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-semibold text-sm leading-tight truncate flex-1">
            {company.company_name}
          </h3>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-6 w-6 text-muted-foreground hover:text-destructive flex-shrink-0"
                onClick={() => setChurnOpen(true)}
              >
                <XCircle className="h-4 w-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Registrar Churn</TooltipContent>
          </Tooltip>
        </div>

        {/* Status + NPS badges */}
        <div className="flex flex-wrap gap-1.5">
          <Badge variant={config.variant} className="text-xs">
            {config.badge}
          </Badge>
          {company.last_nps !== null && (
            <Badge variant="outline" className="text-xs">
              NPS {company.last_nps}
            </Badge>
          )}
        </div>

        {/* Last contact */}
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <ContactIcon className={cn("h-3.5 w-3.5 flex-shrink-0", contactIconColor)} />
          <span>{contactLabel()}</span>
        </div>

        {/* Sinistralidade */}
        {company.vidas_ativas != null && company.vidas_ativas > 0 && (() => {
          const status = getSinistralityStatus(company.vidas_ativas, company.sinistralidade);
          const ideal = getIdealSinistralidade(company.vidas_ativas!);
          const color = status === "below" ? "text-destructive bg-destructive/10" : status === "ok" ? "text-emerald-600 bg-emerald-50 dark:bg-emerald-950/30" : "text-muted-foreground bg-muted";
          return (
            <div className={cn("rounded-md px-2 py-1.5 text-[11px]", color)}>
              <span className="font-medium">Uso: {formatSinistralidade(company.sinistralidade)}</span>
              {ideal != null && <span className="ml-1 opacity-70">· Ideal: ≥{ideal}%</span>}
              <span className="ml-1 opacity-60">({company.vidas_ativas} vidas)</span>
            </div>
          );
        })()}

        {/* Actions */}
        <div className="flex items-center justify-between pt-1 border-t">
          <NPSInput
            companyId={company.company_id}
            companyName={company.company_name}
            onSuccess={onNPSAdded}
          />
          <ContactButton
            companyId={company.company_id}
            companyName={company.company_name}
            onSuccess={onContactAdded}
          />
        </div>
      </div>

      <ChurnDialog
        open={churnOpen}
        onOpenChange={setChurnOpen}
        companyId={company.company_id}
        companyName={company.company_name}
        vidasAtivas={company.vidas_ativas}
        onSuccess={onContactAdded}
      />
    </>
  );
}