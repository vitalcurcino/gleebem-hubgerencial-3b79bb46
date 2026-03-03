import { useState } from "react";
import { Star, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

interface NPSInputProps {
  companyId: string;
  companyName: string;
  onSuccess: () => void;
}

export function NPSInput({ companyId, companyName, onSuccess }: NPSInputProps) {
  const [npsScore, setNpsScore] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const { toast } = useToast();

  const handleSubmit = async () => {
    const score = parseInt(npsScore);
    if (isNaN(score) || score < 0 || score > 10) {
      toast({
        title: "NPS inválido",
        description: "Digite um valor entre 0 e 10.",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);
    try {
      // Buscar dados do usuário atual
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

      // Chamar edge function para sincronizar
      const { error: functionError } = await supabase.functions.invoke(
        "sync-cs-to-sheets",
        {
          body: {
            type: "nps",
            companyId,
            companyName,
            csUserId: session.user.id,
            csUserName: profile?.name || session.user.email || "Sem nome",
            csUserEmail: session.user.email || "",
            npsScore: score,
          },
        }
      );

      if (functionError) throw functionError;

      toast({
        title: "NPS registrado!",
        description: `NPS ${score} registrado para ${companyName}.`,
      });

      setNpsScore("");
      setIsOpen(false);
      onSuccess();
    } catch (error: any) {
      console.error("Erro ao registrar NPS:", error);
      toast({
        title: "Erro ao registrar NPS",
        description: error.message || "Tente novamente mais tarde.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="sm" className="h-auto px-1 py-0.5 text-xs text-muted-foreground hover:text-foreground">
          <Star className="h-3.5 w-3.5 mr-1" />
          NPS
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80">
        <div className="space-y-4">
          <div>
            <h4 className="font-medium mb-2">Digite o NPS (0-10)</h4>
            <p className="text-sm text-muted-foreground mb-3">
              0-6: Detrator | 7-8: Neutro | 9-10: Promotor
            </p>
          </div>
          <div className="flex gap-2">
            <Input
              type="number"
              min="0"
              max="10"
              placeholder="0-10"
              value={npsScore}
              onChange={(e) => setNpsScore(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  handleSubmit();
                }
              }}
            />
            <Button
              onClick={handleSubmit}
              disabled={isLoading || !npsScore}
              size="sm"
            >
              <Send className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
