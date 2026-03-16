import type { ReactNode } from "react";

import { Card, CardContent } from "@/components/ui/card";

interface QualidadeTableCardProps {
  children: ReactNode;
}

export function QualidadeTableCard({ children }: QualidadeTableCardProps) {
  return (
    <Card className="border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <CardContent className="p-0">{children}</CardContent>
    </Card>
  );
}
