import { useState, useEffect } from "react";
import { supabase } from "../../integrations/supabase/client";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "../ui/sheet";
import { Badge } from "../ui/badge";
import { Button } from "../ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "../ui/dialog";
import { ScrollArea } from "../ui/scroll-area";
import { Loader2, ExternalLink, CheckCircle2, Clock, XCircle, AlertCircle, User } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

interface VidaForm {
  id: string;
  slug: string;
  name: string;
  company_name: string | null;
}

interface Registration {
  id: string;
  full_name: string | null;
  cpf: string | null;
  action_type: string;
  status: string;
  n8n_sent: boolean | null;
  n8n_sent_at: string | null;
  created_at: string;
  company_name: string | null;
  email: string | null;
  cellphone: string | null;
  birth_date: string | null;
  gender: string | null;
  mother_name: string | null;
  address: string | null;
  neighborhood: string | null;
  city: string | null;
  state: string | null;
  zip_code: string | null;
  selected_services: unknown;
  registration_type: string | null;
  observations: string | null;
  rejection_reason: string | null;
  holder_cpf: string | null;
  holder_type: string | null;
}

interface Props {
  form: VidaForm | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const PUBLISHED_DOMAIN = "https://hub-gerencial.gleebem.com.br";

function StatusBadge({ status, n8nSent }: { status: string; n8nSent: boolean | null }) {
  if (status === "aprovado") {
    return (
      <Badge className="bg-primary/10 text-primary gap-1">
        <CheckCircle2 className="h-3 w-3" />
        Aprovado
      </Badge>
    );
  }
  if (status === "negado") {
    return (
      <Badge className="bg-destructive/10 text-destructive gap-1">
        <XCircle className="h-3 w-3" />
        Negado
      </Badge>
    );
  }
  if (n8nSent) {
    return (
      <Badge className="bg-secondary text-secondary-foreground gap-1">
        <AlertCircle className="h-3 w-3" />
        Enviado
      </Badge>
    );
  }
  return (
    <Badge variant="secondary" className="gap-1">
      <Clock className="h-3 w-3" />
      Pendente
    </Badge>
  );
}

function DetailDialog({ reg, open, onClose }: { reg: Registration | null; open: boolean; onClose: () => void }) {
  if (!reg) return null;
  const services = Array.isArray(reg.selected_services) ? reg.selected_services as string[] : [];

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <User className="h-4 w-4" />
            {reg.full_name || "Sem nome"}
          </DialogTitle>
        </DialogHeader>
        <ScrollArea className="max-h-[60vh]">
          <div className="space-y-4 pr-2">
            <div className="flex items-center gap-2">
              <StatusBadge status={reg.status} n8nSent={reg.n8n_sent} />
              <Badge variant="outline">
                {reg.action_type === "cadastro" ? "Cadastro" : "Cancelamento"}
              </Badge>
              {reg.registration_type && (
                <Badge variant="outline">{reg.registration_type}</Badge>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3 text-sm">
              <div><p className="text-muted-foreground text-xs">CPF</p><p className="font-mono">{reg.cpf || "Ã¢â‚¬â€"}</p></div>
              <div><p className="text-muted-foreground text-xs">Data Nasc.</p><p>{reg.birth_date ? format(new Date(reg.birth_date), "dd/MM/yyyy") : "Ã¢â‚¬â€"}</p></div>
              <div><p className="text-muted-foreground text-xs">GÃƒÂªnero</p><p>{reg.gender || "Ã¢â‚¬â€"}</p></div>
              <div><p className="text-muted-foreground text-xs">Nome da MÃƒÂ£e</p><p>{reg.mother_name || "Ã¢â‚¬â€"}</p></div>
              <div><p className="text-muted-foreground text-xs">E-mail</p><p>{reg.email || "Ã¢â‚¬â€"}</p></div>
              <div><p className="text-muted-foreground text-xs">Celular</p><p>{reg.cellphone || "Ã¢â‚¬â€"}</p></div>
              <div className="col-span-2"><p className="text-muted-foreground text-xs">EndereÃƒÂ§o</p><p>{[reg.address, reg.neighborhood, reg.city, reg.state, reg.zip_code].filter(Boolean).join(", ") || "Ã¢â‚¬â€"}</p></div>
              <div><p className="text-muted-foreground text-xs">Empresa</p><p>{reg.company_name || "Ã¢â‚¬â€"}</p></div>
              <div><p className="text-muted-foreground text-xs">Titular (CPF)</p><p className="font-mono">{reg.holder_cpf || "Ã¢â‚¬â€"}</p></div>
            </div>

            {services.length > 0 && (
              <div>
                <p className="text-muted-foreground text-xs mb-1">ServiÃƒÂ§os</p>
                <div className="flex flex-wrap gap-1">
                  {services.map(s => <Badge key={s} variant="secondary" className="text-xs">{s}</Badge>)}
                </div>
              </div>
            )}

            {reg.observations && (
              <div><p className="text-muted-foreground text-xs">ObservaÃƒÂ§ÃƒÂµes</p><p className="text-sm">{reg.observations}</p></div>
            )}
            {reg.rejection_reason && (
              <div><p className="text-muted-foreground text-xs text-destructive">Motivo NegaÃƒÂ§ÃƒÂ£o</p><p className="text-sm text-destructive">{reg.rejection_reason}</p></div>
            )}

            <div className="border-t pt-3 text-xs text-muted-foreground space-y-1">
              <p>Enviado em: {format(new Date(reg.created_at), "dd/MM/yyyy HH:mm", { locale: ptBR })}</p>
              {reg.n8n_sent_at && <p>Processado em: {format(new Date(reg.n8n_sent_at), "dd/MM/yyyy HH:mm", { locale: ptBR })}</p>}
            </div>
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}

export function FormRegistrationsSheet({ form, open, onOpenChange }: Props) {
  const [registrations, setRegistrations] = useState<Registration[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedReg, setSelectedReg] = useState<Registration | null>(null);

  useEffect(() => {
    if (open && form) {
      loadRegistrations();
    }
  }, [open, form]);

  const loadRegistrations = async () => {
    if (!form) return;
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("vida_registrations")
        .select("*")
        .eq("form_id", form.id)
        .order("created_at", { ascending: false });

      if (error) throw error;
      setRegistrations((data || []) as Registration[]);
    } catch (err) {
      console.error("Error loading registrations:", err);
    } finally {
      setLoading(false);
    }
  };

  const total = registrations.length;
  const pendentes = registrations.filter(r => r.status === "pendente" && !r.n8n_sent).length;
  const enviados = registrations.filter(r => r.n8n_sent && r.status === "pendente").length;
  const aprovados = registrations.filter(r => r.status === "aprovado").length;
  const negados = registrations.filter(r => r.status === "negado").length;

  return (
    <>
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent side="right" className="w-full sm:max-w-2xl p-0 flex flex-col">
          <SheetHeader className="px-6 pt-6 pb-4 border-b">
            <SheetTitle className="flex items-center gap-2">
              RelatÃƒÂ³rio Ã¢â‚¬â€ {form?.name}
            </SheetTitle>
            {form && (
              <div className="flex items-center gap-2 mt-1">
                <code className="text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded">/f/{form.slug}</code>
                <a
                  href={`${PUBLISHED_DOMAIN}/f/${form.slug}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-muted-foreground hover:text-foreground transition-colors"
                >
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            )}
          </SheetHeader>

          <div className="px-6 py-4 border-b">
            <div className="grid grid-cols-5 gap-3">
              {[
                { label: "Total", value: total, className: "text-foreground" },
                { label: "Pendentes", value: pendentes, className: "text-muted-foreground" },
                { label: "Enviados", value: enviados, className: "text-blue-600 dark:text-blue-400" },
                { label: "Aprovados", value: aprovados, className: "text-blue-600 dark:text-blue-400" },
                { label: "Negados", value: negados, className: "text-destructive" },
              ].map(({ label, value, className }) => (
                <div key={label} className="text-center p-2 bg-muted rounded-md">
                  <p className={`text-xl font-bold ${className}`}>{value}</p>
                  <p className="text-xs text-muted-foreground">{label}</p>
                </div>
              ))}
            </div>
          </div>

          <ScrollArea className="flex-1">
            {loading ? (
              <div className="flex items-center justify-center py-16">
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              </div>
            ) : registrations.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
                <User className="h-10 w-10 mb-3 opacity-30" />
                <p className="text-sm">Nenhum cadastro enviado por este formulÃƒÂ¡rio</p>
              </div>
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-muted/50">
                    <th className="text-left py-3 px-4 font-medium text-muted-foreground text-xs">Nome</th>
                    <th className="text-left py-3 px-2 font-medium text-muted-foreground text-xs">CPF</th>
                    <th className="text-left py-3 px-2 font-medium text-muted-foreground text-xs">Tipo</th>
                    <th className="text-left py-3 px-2 font-medium text-muted-foreground text-xs">Data</th>
                    <th className="text-left py-3 px-2 font-medium text-muted-foreground text-xs">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {registrations.map(reg => (
                    <tr
                      key={reg.id}
                      className="border-b hover:bg-muted/40 cursor-pointer transition-colors"
                      onClick={() => setSelectedReg(reg)}
                    >
                      <td className="py-3 px-4 font-medium">{reg.full_name || <span className="text-muted-foreground italic">Sem nome</span>}</td>
                      <td className="py-3 px-2 font-mono text-xs text-muted-foreground">{reg.cpf || "Ã¢â‚¬â€"}</td>
                      <td className="py-3 px-2">
                        <Badge variant="outline" className="text-xs">
                          {reg.action_type === "cadastro" ? "Cadastro" : "Cancelamento"}
                        </Badge>
                      </td>
                      <td className="py-3 px-2 text-xs text-muted-foreground whitespace-nowrap">
                        {format(new Date(reg.created_at), "dd/MM/yy HH:mm", { locale: ptBR })}
                      </td>
                      <td className="py-3 px-2">
                        <StatusBadge status={reg.status} n8nSent={reg.n8n_sent} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </ScrollArea>

          <div className="px-6 py-3 border-t">
            <Button variant="outline" size="sm" onClick={loadRegistrations} disabled={loading}>
              {loading && <Loader2 className="h-3 w-3 mr-2 animate-spin" />}
              Atualizar
            </Button>
          </div>
        </SheetContent>
      </Sheet>

      <DetailDialog
        reg={selectedReg}
        open={!!selectedReg}
        onClose={() => setSelectedReg(null)}
      />
    </>
  );
}
