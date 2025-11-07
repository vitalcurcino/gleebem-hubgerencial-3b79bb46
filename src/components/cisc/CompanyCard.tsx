import { Building2, Calendar, Phone, Mail, TrendingUp } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ContactButton } from "./ContactButton";
import { NPSInput } from "./NPSInput";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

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

  return (
    <Card className="hover:shadow-lg transition-shadow">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-primary/10">
              <Building2 className="h-5 w-5 text-primary" />
            </div>
            <div>
              <CardTitle className="text-lg">{company.company_name}</CardTitle>
              {company.cnpj && (
                <p className="text-sm text-muted-foreground">
                  CNPJ: {company.cnpj}
                </p>
              )}
            </div>
          </div>
          <Badge variant="outline" className="ml-2">
            {company.contacts_this_month} contatos/mês
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Informações de Contato */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
          {company.email && (
            <div className="flex items-center gap-2 text-muted-foreground">
              <Mail className="h-4 w-4" />
              <span className="truncate">{company.email}</span>
            </div>
          )}
          {company.phone && (
            <div className="flex items-center gap-2 text-muted-foreground">
              <Phone className="h-4 w-4" />
              <span>{company.phone}</span>
            </div>
          )}
        </div>

        {/* Último Contato */}
        <div className="flex items-center gap-2 text-sm">
          <Calendar className="h-4 w-4 text-muted-foreground" />
          <span className="text-muted-foreground">
            Último contato: {formatDate(company.last_contact_date)}
            {company.last_contact_by && (
              <span className="ml-1">por {company.last_contact_by}</span>
            )}
          </span>
        </div>

        {/* NPS */}
        {company.last_nps !== null && (
          <div className="flex items-center gap-2 text-sm">
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
            <span className="text-muted-foreground">
              NPS: {company.last_nps}
            </span>
            <Badge variant={getNPSColor(company.last_nps)} className="text-xs">
              {getNPSLabel(company.last_nps)}
            </Badge>
            <span className="text-muted-foreground text-xs">
              ({formatDate(company.last_nps_date)})
            </span>
          </div>
        )}

        {/* Ações */}
        <div className="flex flex-wrap gap-3 pt-2 border-t">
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
