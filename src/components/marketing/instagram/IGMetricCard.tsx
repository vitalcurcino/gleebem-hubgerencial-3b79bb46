import { Card, CardContent } from "@/components/ui/card";

type Props = {
  title: string;
  value: string;
  subtitle: string;
  gradient: string;
  variation?: { label: string; positive: boolean };
};

export function IGMetricCard({ title, value, subtitle, gradient, variation }: Props) {
  return (
    <Card className="border-border/50 overflow-hidden">
      <CardContent className="p-5 flex flex-col justify-between h-full gap-2">
        <p className="text-sm text-muted-foreground font-medium">{title}</p>
        <div className="flex items-end gap-2">
          <p className={`text-3xl font-bold bg-gradient-to-r ${gradient} bg-clip-text text-transparent`}>
            {value}
          </p>
          {variation && (
            <span className={`text-xs font-semibold pb-1 ${variation.positive ? "text-emerald-500" : "text-red-500"}`}>
              {variation.label}
            </span>
          )}
        </div>
        <p className="text-xs text-muted-foreground">{subtitle}</p>
      </CardContent>
    </Card>
  );
}
