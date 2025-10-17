import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface RFVLabelToggleProps {
  value: "position" | "segment";
  onChange: (value: "position" | "segment") => void;
}

export const RFVLabelToggle = ({ value, onChange }: RFVLabelToggleProps) => {
  return (
    <div className="mb-6">
      <p className="text-sm text-muted-foreground mb-2">Rótulo da célula</p>
      <Tabs value={value} onValueChange={(v) => onChange(v as "position" | "segment")}>
        <TabsList className="grid w-full max-w-md grid-cols-2">
          <TabsTrigger value="position">Posição (R×FM)</TabsTrigger>
          <TabsTrigger value="segment">Segment (pipeline)</TabsTrigger>
        </TabsList>
      </Tabs>
    </div>
  );
};