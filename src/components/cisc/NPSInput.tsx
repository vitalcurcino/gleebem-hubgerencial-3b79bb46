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
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) {
        toast({
          title: "Sessão expirada",
          description: "Faça login novamente para continuar.",
          variant: "destructive",
        });
        return;
      }

      const { error: functionError } = await supabase.functions.invoke(
        "sync-cs-to-sheets",
        {
          body: {
            type: "nps",
            companyId,
            companyName,
            npsScore: score,
          },
          headers: {
            Authorization: `Bearer ${session.access_token}`,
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
      const is401 = error?.message?.includes("401") || error?.message?.includes("Sessão expirada");
      toast({
        title: is401 ? "Sessão expirada" : "Erro ao registrar NPS",
        description: is401
          ? "Faça login novamente para continuar."
          : error.message || "Tente novamente mais tarde.",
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
