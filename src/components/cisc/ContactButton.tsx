import { useState } from "react";
import { Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";

interface ContactButtonProps {
  companyId: string;
  companyName: string;
  onSuccess: () => void;
}

export function ContactButton({
  companyId,
  companyName,
  onSuccess,
}: ContactButtonProps) {
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const handleContact = async () => {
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
            type: "contact",
            companyId,
            companyName,
            csUserId: session.user.id,
            csUserName: profile?.name || session.user.email || "Sem nome",
            csUserEmail: session.user.email || "",
          },
        }
      );

      if (functionError) throw functionError;

      toast({
        title: "Contato registrado!",
        description: `Contato com ${companyName} registrado com sucesso.`,
      });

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
    <Button
      onClick={handleContact}
      disabled={isLoading}
      variant="default"
      size="sm"
      className="flex-1"
    >
      <Phone className="h-4 w-4 mr-2" />
      {isLoading ? "Registrando..." : "Registrar Contato"}
    </Button>
  );
}
