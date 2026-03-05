import { Card, CardContent } from "@/components/ui/card";

type Props = {
  title: string;
  value: string;
  subtitle: string;
  gradient: string;
};

export function IGMetricCard({ title, value, subtitle, gradient }: Props) {
  return (
    <Card className="border-border/50 overflow-hidden">
      <CardContent className="p-5 flex flex-col justify-between h-full gap-2">
        <p className="text-sm text-muted-foreground font-medium">{title}</p>
        <p className={`text-3xl font-bold bg-gradient-to-r ${gradient} bg-clip-text text-transparent`}>
          {value}
        </p>
        <p className="text-xs text-muted-foreground">{subtitle}</p>
      </CardContent>
    </Card>
  );
}
