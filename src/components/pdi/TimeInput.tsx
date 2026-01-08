import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface TimeInputProps {
  value: number; // value in seconds
  onChange: (seconds: number) => void;
  label?: string;
  disabled?: boolean;
  compact?: boolean;
}

// Convert seconds to { minutes, seconds }
const secondsToMinSec = (totalSeconds: number) => {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return { mins, secs };
};

// Convert { minutes, seconds } to total seconds
const minSecToSeconds = (mins: number, secs: number) => {
  return mins * 60 + secs;
};

export function TimeInput({ value, onChange, label, disabled, compact }: TimeInputProps) {
  const { mins, secs } = secondsToMinSec(value);

  const handleMinutesChange = (newMins: number) => {
    onChange(minSecToSeconds(Math.max(0, newMins), secs));
  };

  const handleSecondsChange = (newSecs: number) => {
    // If seconds >= 60, convert to minutes
    if (newSecs >= 60) {
      const extraMins = Math.floor(newSecs / 60);
      const remainingSecs = newSecs % 60;
      onChange(minSecToSeconds(mins + extraMins, remainingSecs));
    } else {
      onChange(minSecToSeconds(mins, Math.max(0, newSecs)));
    }
  };

  if (compact) {
    return (
      <div className="flex items-center gap-1">
        <Input
          type="number"
          min={0}
          value={mins === 0 ? "" : mins}
          onChange={(e) => handleMinutesChange(e.target.value === "" ? 0 : parseInt(e.target.value))}
          className="w-14 h-8 text-center"
          disabled={disabled}
          placeholder="0"
        />
        <span className="text-xs text-muted-foreground">m</span>
        <Input
          type="number"
          min={0}
          max={59}
          value={secs === 0 ? "" : secs}
          onChange={(e) => handleSecondsChange(e.target.value === "" ? 0 : parseInt(e.target.value))}
          className="w-14 h-8 text-center"
          disabled={disabled}
          placeholder="0"
        />
        <span className="text-xs text-muted-foreground">s</span>
      </div>
    );
  }

  return (
    <div className="space-y-1">
      {label && <Label className="text-xs text-muted-foreground">{label}</Label>}
      <div className="flex items-center gap-2 mt-1">
        <div className="flex items-center gap-1">
          <Input
            type="number"
            min={0}
            value={mins === 0 ? "" : mins}
            onChange={(e) => handleMinutesChange(e.target.value === "" ? 0 : parseInt(e.target.value))}
            className="w-16 text-center"
            disabled={disabled}
            placeholder="0"
          />
          <span className="text-sm text-muted-foreground">min</span>
        </div>
        <div className="flex items-center gap-1">
          <Input
            type="number"
            min={0}
            max={59}
            value={secs === 0 ? "" : secs}
            onChange={(e) => handleSecondsChange(e.target.value === "" ? 0 : parseInt(e.target.value))}
            className="w-16 text-center"
            disabled={disabled}
            placeholder="0"
          />
          <span className="text-sm text-muted-foreground">seg</span>
        </div>
      </div>
    </div>
  );
}
