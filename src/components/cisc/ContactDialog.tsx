import { useState } from "react";
import { Phone, MessageCircle, Users, CalendarIcon } from "lucide-react";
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
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

interface ContactDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  companyId: string;
  companyName: string;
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

export function ContactDialog({
  open,
  onOpenChange,
  companyId,
  companyName,
  onSuccess,
}: ContactDialogProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [contactType, setContactType] = useState<string>("");
  const [sentiment, setSentiment] = useState<string>("");
  const [notes, setNotes] = useState("");
  const [contactDate, setContactDate] = useState<Date>(new Date());
  const { toast } = useToast();

  const handleSubmit = async () => {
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

      const { error: functionError } = await supabase.functions.invoke(
        "sync-cs-to-sheets",
        {
          body: {
            type: "contact",
            companyId,
            companyName,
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

      if (functionError) throw functionError;

      toast({
        title: "Contato registrado!",
        description: `Contato com ${companyName} registrado com sucesso.`,
      });

      // Reset form
      setContactType("");
      setSentiment("");
      setNotes("");
      setContactDate(new Date());
      onOpenChange(false);
      onSuccess();
    } catch (error: any) {
      console.error("Erro ao registrar contato:", error);
      toast({
        title: "Erro ao registrar contato",
        description: error.message || "Tente novamente mais tarde.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Registrar Contato</DialogTitle>
          <DialogDescription>
            Registre os detalhes do seu contato com {companyName}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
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

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isLoading}
          >
            Cancelar
          </Button>
          <Button onClick={handleSubmit} disabled={isLoading}>
            {isLoading ? "Registrando..." : "Registrar Contato"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
