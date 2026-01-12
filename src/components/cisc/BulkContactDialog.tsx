import { useState } from "react";
import { Phone, MessageCircle, Users, CalendarIcon, Search, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Badge } from "@/components/ui/badge";

interface Company {
  company_id: string;
  company_name: string;
}

interface BulkContactDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  companies: Company[];
  onSuccess: () => void;
}

const contactTypes = [
  { value: "presencial", label: "Presencial", icon: Users },
  { value: "ligacao", label: "Ligação", icon: Phone },
  { value: "whatsapp", label: "WhatsApp", icon: MessageCircle },
];

const sentimentOptions = [
  { value: "muito_positivo", label: "Muito Positivo", emoji: "😄", color: "text-green-600" },
  { value: "positivo", label: "Positivo", emoji: "🙂", color: "text-green-500" },
  { value: "neutro", label: "Neutro", emoji: "😐", color: "text-yellow-500" },
  { value: "negativo", label: "Negativo", emoji: "😟", color: "text-orange-500" },
  { value: "muito_negativo", label: "Muito Negativo", emoji: "😢", color: "text-red-500" },
];

export function BulkContactDialog({
  open,
  onOpenChange,
  companies,
  onSuccess,
}: BulkContactDialogProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [contactType, setContactType] = useState<string>("");
  const [sentiment, setSentiment] = useState<string>("");
  const [notes, setNotes] = useState("");
  const [contactDate, setContactDate] = useState<Date>(new Date());
  const [selectedCompanies, setSelectedCompanies] = useState<string[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const { toast } = useToast();

  const filteredCompanies = companies.filter((c) =>
    c.company_name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleSelectAll = () => {
    if (selectedCompanies.length === filteredCompanies.length) {
      setSelectedCompanies([]);
    } else {
      setSelectedCompanies(filteredCompanies.map((c) => c.company_id));
    }
  };

  const handleSelectCompany = (companyId: string) => {
    setSelectedCompanies((prev) =>
      prev.includes(companyId)
        ? prev.filter((id) => id !== companyId)
        : [...prev, companyId]
    );
  };

  const handleSubmit = async () => {
    if (selectedCompanies.length === 0) {
      toast({
        title: "Selecione empresas",
        description: "Por favor, selecione ao menos uma empresa.",
        variant: "destructive",
      });
      return;
    }

    if (!contactType) {
      toast({
        title: "Tipo de contato obrigatório",
        description: "Por favor, selecione o tipo de contato.",
        variant: "destructive",
      });
      return;
    }

    if (!sentiment) {
      toast({
        title: "Avaliação obrigatória",
        description: "Por favor, avalie como foi o contato.",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session) {
        throw new Error("Usuário não autenticado");
      }

      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("name, email")
        .eq("id", session.user.id)
        .single();

      if (profileError) throw profileError;

      // Registrar contato para cada empresa selecionada
      const selectedCompanyData = companies.filter((c) =>
        selectedCompanies.includes(c.company_id)
      );

      let successCount = 0;
      let errorCount = 0;

      for (const company of selectedCompanyData) {
        try {
          const { error: functionError } = await supabase.functions.invoke(
            "sync-cs-to-sheets",
            {
              body: {
                type: "contact",
                companyId: company.company_id,
                companyName: company.company_name,
                csUserId: session.user.id,
                csUserName: profile?.name || session.user.email || "Sem nome",
                csUserEmail: session.user.email || "",
                contactType,
                contactSentiment: sentiment,
                feedbackNotes: notes,
                happenedAt: contactDate.toISOString(),
              },
            }
          );

          if (functionError) {
            errorCount++;
            console.error(`Erro ao registrar contato para ${company.company_name}:`, functionError);
          } else {
            successCount++;
          }
        } catch (error) {
          errorCount++;
          console.error(`Erro ao registrar contato para ${company.company_name}:`, error);
        }
      }

      if (successCount > 0) {
        toast({
          title: "Contatos registrados!",
          description: `${successCount} contato(s) registrado(s) com sucesso.${
            errorCount > 0 ? ` ${errorCount} erro(s).` : ""
          }`,
        });

        // Reset form
        setContactType("");
        setSentiment("");
        setNotes("");
        setContactDate(new Date());
        setSelectedCompanies([]);
        setSearchTerm("");
        onOpenChange(false);
        onSuccess();
      } else {
        throw new Error("Nenhum contato foi registrado");
      }
    } catch (error: any) {
      console.error("Erro ao registrar contatos em massa:", error);
      toast({
        title: "Erro ao registrar contatos",
        description: error.message || "Tente novamente mais tarde.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleClose = (openState: boolean) => {
    if (!openState) {
      setContactType("");
      setSentiment("");
      setNotes("");
      setContactDate(new Date());
      setSelectedCompanies([]);
      setSearchTerm("");
    }
    onOpenChange(openState);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[700px] max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle>Registrar Contato em Massa</DialogTitle>
          <DialogDescription>
            Registre um contato para múltiplas empresas de uma vez
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto space-y-6 py-4 pr-2">
          {/* Seleção de Empresas */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label className="text-base font-semibold">Empresas</Label>
              {selectedCompanies.length > 0 && (
                <Badge variant="secondary">
                  {selectedCompanies.length} selecionada(s)
                </Badge>
              )}
            </div>

            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Buscar empresas..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>

            <div className="border rounded-lg">
              <div className="flex items-center gap-2 p-3 border-b bg-muted/50">
                <Checkbox
                  id="select-all"
                  checked={
                    filteredCompanies.length > 0 &&
                    selectedCompanies.length === filteredCompanies.length
                  }
                  onCheckedChange={handleSelectAll}
                />
                <Label htmlFor="select-all" className="cursor-pointer text-sm font-medium">
                  Selecionar todos ({filteredCompanies.length})
                </Label>
              </div>
              <ScrollArea className="h-[200px]">
                <div className="p-2 space-y-1">
                  {filteredCompanies.map((company) => (
                    <div
                      key={company.company_id}
                      className={cn(
                        "flex items-center gap-2 p-2 rounded-md cursor-pointer hover:bg-accent/50 transition-colors",
                        selectedCompanies.includes(company.company_id) && "bg-accent"
                      )}
                      onClick={() => handleSelectCompany(company.company_id)}
                    >
                      <Checkbox
                        checked={selectedCompanies.includes(company.company_id)}
                        onCheckedChange={() => handleSelectCompany(company.company_id)}
                      />
                      <span className="text-sm">{company.company_name}</span>
                      {selectedCompanies.includes(company.company_id) && (
                        <Check className="h-4 w-4 ml-auto text-primary" />
                      )}
                    </div>
                  ))}
                  {filteredCompanies.length === 0 && (
                    <div className="text-center py-4 text-sm text-muted-foreground">
                      Nenhuma empresa encontrada
                    </div>
                  )}
                </div>
              </ScrollArea>
            </div>
          </div>

          {/* Data do Contato */}
          <div className="space-y-3">
            <Label className="text-base font-semibold">Data do Contato</Label>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className={cn(
                    "w-full justify-start text-left font-normal",
                    !contactDate && "text-muted-foreground"
                  )}
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {contactDate ? (
                    format(contactDate, "PPP", { locale: ptBR })
                  ) : (
                    <span>Selecione a data</span>
                  )}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={contactDate}
                  onSelect={(date) => date && setContactDate(date)}
                  disabled={(date) => date > new Date()}
                  initialFocus
                  locale={ptBR}
                />
              </PopoverContent>
            </Popover>
          </div>

          {/* Tipo de Contato */}
          <div className="space-y-3">
            <Label className="text-base font-semibold">Tipo de Contato</Label>
            <RadioGroup value={contactType} onValueChange={setContactType}>
              <div className="grid grid-cols-3 gap-3">
                {contactTypes.map((type) => {
                  const Icon = type.icon;
                  return (
                    <label
                      key={type.value}
                      className={cn(
                        "relative flex flex-col items-center justify-center rounded-lg border-2 p-4 cursor-pointer transition-all hover:bg-accent/50",
                        contactType === type.value
                          ? "border-primary bg-primary/5"
                          : "border-border"
                      )}
                    >
                      <RadioGroupItem
                        value={type.value}
                        className="sr-only"
                      />
                      <Icon className={cn(
                        "h-8 w-8 mb-2",
                        contactType === type.value ? "text-primary" : "text-muted-foreground"
                      )} />
                      <span className={cn(
                        "text-sm font-medium",
                        contactType === type.value ? "text-primary" : "text-foreground"
                      )}>
                        {type.label}
                      </span>
                    </label>
                  );
                })}
              </div>
            </RadioGroup>
          </div>

          {/* Avaliação do Contato */}
          <div className="space-y-3">
            <Label className="text-base font-semibold">Como foi o contato?</Label>
            <RadioGroup value={sentiment} onValueChange={setSentiment}>
              <div className="space-y-2">
                {sentimentOptions.map((option) => (
                  <label
                    key={option.value}
                    className={cn(
                      "flex items-center space-x-3 rounded-lg border-2 p-3 cursor-pointer transition-all hover:bg-accent/50",
                      sentiment === option.value
                        ? "border-primary bg-primary/5"
                        : "border-border"
                    )}
                  >
                    <RadioGroupItem value={option.value} />
                    <span className="text-2xl">{option.emoji}</span>
                    <span className={cn(
                      "font-medium flex-1",
                      sentiment === option.value ? "text-primary" : "text-foreground"
                    )}>
                      {option.label}
                    </span>
                  </label>
                ))}
              </div>
            </RadioGroup>
          </div>

          {/* Observações */}
          <div className="space-y-3">
            <Label htmlFor="notes" className="text-base font-semibold">
              Observações <span className="text-muted-foreground font-normal">(opcional)</span>
            </Label>
            <Textarea
              id="notes"
              placeholder="Adicione detalhes sobre o contato, próximos passos, tópicos discutidos..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="min-h-[100px] resize-none"
            />
          </div>
        </div>

        <DialogFooter className="pt-4 border-t">
          <Button
            type="button"
            variant="outline"
            onClick={() => handleClose(false)}
            disabled={isLoading}
          >
            Cancelar
          </Button>
          <Button onClick={handleSubmit} disabled={isLoading || selectedCompanies.length === 0}>
            {isLoading
              ? "Registrando..."
              : `Registrar ${selectedCompanies.length} Contato(s)`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
