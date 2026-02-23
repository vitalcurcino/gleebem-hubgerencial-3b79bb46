import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Plus, Trash2, RotateCcw } from "lucide-react";

export interface BonusTier {
  min: number;
  max: number;
  bonusPct: number;
}

export const DEFAULT_BONUS_TIERS: BonusTier[] = [
  { min: 0, max: 70, bonusPct: 0 },
  { min: 71, max: 85, bonusPct: 50 },
  { min: 86, max: 99, bonusPct: 80 },
  { min: 100, max: 119, bonusPct: 100 },
  { min: 120, max: 149, bonusPct: 120 },
  { min: 150, max: 199, bonusPct: 150 },
  { min: 200, max: Infinity, bonusPct: 200 },
];

interface BonusTiersEditorProps {
  tiers: BonusTier[] | null;
  onChange: (tiers: BonusTier[] | null) => void;
}

export function BonusTiersEditor({ tiers, onChange }: BonusTiersEditorProps) {
  const [isCustom, setIsCustom] = useState(tiers !== null);
  const activeTiers = tiers ?? DEFAULT_BONUS_TIERS;

  const handleEnableCustom = () => {
    setIsCustom(true);
    onChange([...DEFAULT_BONUS_TIERS]);
  };

  const handleResetToDefault = () => {
    setIsCustom(false);
    onChange(null);
  };

  const updateTier = (index: number, field: keyof BonusTier, value: number) => {
    const updated = [...activeTiers];
    updated[index] = { ...updated[index], [field]: value };
    onChange(updated);
  };

  const addTier = () => {
    const last = activeTiers[activeTiers.length - 1];
    const newMin = (last?.max ?? 0) + 1;
    onChange([...activeTiers, { min: newMin, max: newMin + 29, bonusPct: (last?.bonusPct ?? 0) + 20 }]);
  };

  const removeTier = (index: number) => {
    if (activeTiers.length <= 2) return;
    const updated = activeTiers.filter((_, i) => i !== index);
    onChange(updated);
  };

  return (
    <div className="space-y-2 mt-2">
      <div className="flex items-center justify-between">
        <Label className="text-xs text-muted-foreground">Tabela de Bonificação</Label>
        {!isCustom ? (
          <Button type="button" variant="outline" size="sm" className="h-6 text-xs" onClick={handleEnableCustom}>
            Personalizar
          </Button>
        ) : (
          <Button type="button" variant="ghost" size="sm" className="h-6 text-xs text-muted-foreground" onClick={handleResetToDefault}>
            <RotateCcw className="h-3 w-3 mr-1" />
            Padrão
          </Button>
        )}
      </div>

      <div className="bg-background/60 rounded-md overflow-hidden border border-border/50">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-border/50">
              <th className="text-left py-1.5 px-2 font-medium text-muted-foreground">De %</th>
              <th className="text-left py-1.5 px-2 font-medium text-muted-foreground">Até %</th>
              <th className="text-left py-1.5 px-2 font-medium text-muted-foreground">Bônus %</th>
              {isCustom && <th className="w-8"></th>}
            </tr>
          </thead>
          <tbody>
            {activeTiers.map((tier, i) => (
              <tr key={i} className="border-b border-border/30 last:border-0">
                {isCustom ? (
                  <>
                    <td className="py-1 px-1">
                      <Input
                        type="number"
                        min={0}
                        value={tier.min}
                        onChange={(e) => updateTier(i, "min", parseInt(e.target.value) || 0)}
                        className="h-7 text-xs"
                      />
                    </td>
                    <td className="py-1 px-1">
                      <Input
                        type="number"
                        min={0}
                        value={tier.max === Infinity ? 999 : tier.max}
                        onChange={(e) => updateTier(i, "max", parseInt(e.target.value) || 0)}
                        className="h-7 text-xs"
                      />
                    </td>
                    <td className="py-1 px-1">
                      <Input
                        type="number"
                        min={0}
                        value={tier.bonusPct}
                        onChange={(e) => updateTier(i, "bonusPct", parseInt(e.target.value) || 0)}
                        className="h-7 text-xs"
                      />
                    </td>
                    <td className="py-1 px-1">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-7 w-7 p-0"
                        onClick={() => removeTier(i)}
                        disabled={activeTiers.length <= 2}
                      >
                        <Trash2 className="h-3 w-3 text-destructive" />
                      </Button>
                    </td>
                  </>
                ) : (
                  <>
                    <td className="py-1.5 px-2">{tier.min}%</td>
                    <td className="py-1.5 px-2">{tier.max === Infinity ? "∞" : `${tier.max}%`}</td>
                    <td className="py-1.5 px-2 font-medium">{tier.bonusPct}%</td>
                  </>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {isCustom && (
        <Button type="button" variant="outline" size="sm" className="w-full h-7 text-xs" onClick={addTier}>
          <Plus className="h-3 w-3 mr-1" />
          Adicionar faixa
        </Button>
      )}
    </div>
  );
}

/** Given a progress %, find the bonus pct from tiers (custom or default) */
export function getBonusPctFromTiers(progress: number, customTiers: BonusTier[] | null | undefined): { pct: number; label: string; color: string } {
  const tiers = customTiers ?? DEFAULT_BONUS_TIERS;
  // Sort by min descending to find highest matching tier
  const sorted = [...tiers].sort((a, b) => b.min - a.min);
  for (const tier of sorted) {
    if (progress >= tier.min) {
      const pct = tier.bonusPct;
      let color = "text-red-500";
      if (pct >= 150) color = "text-emerald-600";
      else if (pct >= 120) color = "text-emerald-500";
      else if (pct >= 100) color = "text-green-500";
      else if (pct >= 80) color = "text-yellow-500";
      else if (pct > 0) color = "text-orange-500";
      return { pct, label: `${pct}%`, color };
    }
  }
  return { pct: 0, label: "0%", color: "text-red-500" };
}

/** Convert custom tiers to the display format used in GoalCard */
export function tiersToDisplayFormat(customTiers: BonusTier[] | null | undefined) {
  const tiers = customTiers ?? DEFAULT_BONUS_TIERS;
  return tiers.map(t => ({
    min: t.min,
    max: t.max === Infinity ? 9999 : t.max,
    range: t.max === Infinity || t.max >= 999 ? `≥${t.min}%` : `${t.min}% - ${t.max}%`,
    bonus: `${t.bonusPct}%`,
    bonusPct: t.bonusPct,
  }));
}
