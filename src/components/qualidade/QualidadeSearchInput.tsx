import { Search } from "lucide-react";

import { Input } from "@/components/ui/input";

interface QualidadeSearchInputProps {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}

export function QualidadeSearchInput({
  value,
  onChange,
  placeholder = "Buscar...",
}: QualidadeSearchInputProps) {
  return (
    <div className="relative max-w-xs">
      <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
      <Input
        placeholder={placeholder}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-9 pl-9"
      />
    </div>
  );
}
