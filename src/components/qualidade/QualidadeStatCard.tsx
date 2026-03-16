import type { ElementType } from "react";

import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface QualidadeStatCardProps {
  icon: ElementType;
  count: number | string;
  label: string;
  colorClass: string;
  onClick?: () => void;
  active?: boolean;
  cardClassName?: string;
  contentClassName?: string;
  iconWrapperClassName?: string;
  iconClassName?: string;
  countClassName?: string;
  labelClassName?: string;
}

export function QualidadeStatCard({
  icon: Icon,
  count,
  label,
  colorClass,
  onClick,
  active = false,
  cardClassName,
  contentClassName,
  iconWrapperClassName,
  iconClassName,
  countClassName,
  labelClassName,
}: QualidadeStatCardProps) {
  return (
    <Card
      className={cn(
        "border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900",
        onClick && "cursor-pointer transition-shadow hover:shadow-md",
        active && "ring-1 ring-slate-300 dark:ring-slate-700",
        cardClassName,
      )}
      onClick={onClick}
    >
      <CardContent className={cn("flex items-center gap-3 p-4", contentClassName)}>
        <div
          className={cn(
            "flex h-9 w-9 items-center justify-center rounded-lg",
            colorClass,
            iconWrapperClassName,
          )}
        >
          <Icon className={cn("h-4 w-4", iconClassName)} />
        </div>
        <div>
          <p className={cn("text-xl font-bold text-foreground", countClassName)}>{count}</p>
          <p className={cn("text-[11px] text-muted-foreground", labelClassName)}>{label}</p>
        </div>
      </CardContent>
    </Card>
  );
}
