import { cn } from "@/lib/utils";
import { ReactNode } from "react";

interface WizardCardProps {
  children: ReactNode;
  className?: string;
}

export function WizardCard({ children, className }: WizardCardProps) {
  return (
    <div 
      className={cn(
        "bg-gradient-card shadow-card rounded-lg p-6 border border-border",
        className
      )}
    >
      {children}
    </div>
  );
}