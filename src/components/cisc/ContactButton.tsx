import { useState } from "react";
import { Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ContactDialog } from "./ContactDialog";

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
  const [dialogOpen, setDialogOpen] = useState(false);

  return (
    <>
      <Button
        onClick={() => setDialogOpen(true)}
        variant="default"
        size="sm"
        className="flex-1"
      >
        <Phone className="h-4 w-4 mr-2" />
        Registrar Contato
      </Button>

      <ContactDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        companyId={companyId}
        companyName={companyName}
        onSuccess={onSuccess}
      />
    </>
  );
}
