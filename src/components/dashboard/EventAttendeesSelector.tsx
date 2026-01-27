import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { X, Users, ChevronDown, Check } from "lucide-react";
import { cn } from "@/lib/utils";

interface Profile {
  id: string;
  email: string | null;
  name: string | null;
}

export interface Attendee {
  profile_id: string;
  email: string;
  name: string;
}

interface EventAttendeesSelectorProps {
  selectedAttendees: Attendee[];
  onChange: (attendees: Attendee[]) => void;
}

export function EventAttendeesSelector({
  selectedAttendees,
  onChange,
}: EventAttendeesSelectorProps) {
  const [open, setOpen] = useState(false);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const fetchProfiles = async () => {
      setIsLoading(true);
      try {
        const { data, error } = await supabase
          .from("profiles")
          .select("id, email, name")
          .not("email", "is", null)
          .order("name", { ascending: true });

        if (error) throw error;
        setProfiles(data || []);
      } catch (error) {
        console.error("Error fetching profiles:", error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchProfiles();
  }, []);

  const handleSelect = (profile: Profile) => {
    if (!profile.email) return;

    const isSelected = selectedAttendees.some(
      (a) => a.profile_id === profile.id
    );

    if (isSelected) {
      onChange(selectedAttendees.filter((a) => a.profile_id !== profile.id));
    } else {
      onChange([
        ...selectedAttendees,
        {
          profile_id: profile.id,
          email: profile.email,
          name: profile.name || profile.email.split("@")[0],
        },
      ]);
    }
  };

  const handleRemove = (profileId: string) => {
    onChange(selectedAttendees.filter((a) => a.profile_id !== profileId));
  };

  return (
    <div className="space-y-2">
      <Label className="flex items-center gap-2">
        <Users className="h-4 w-4" />
        Participantes
      </Label>

      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            role="combobox"
            aria-expanded={open}
            className="w-full justify-between"
          >
            <span className="text-muted-foreground">
              {selectedAttendees.length > 0
                ? `${selectedAttendees.length} selecionado(s)`
                : "Buscar participante..."}
            </span>
            <ChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-full p-0 z-50" align="start">
          <Command>
            <CommandInput placeholder="Buscar por nome ou e-mail..." />
            <CommandList>
              <CommandEmpty>
                {isLoading ? "Carregando..." : "Nenhum participante encontrado."}
              </CommandEmpty>
              <CommandGroup>
                {profiles.map((profile) => {
                  const isSelected = selectedAttendees.some(
                    (a) => a.profile_id === profile.id
                  );
                  return (
                    <CommandItem
                      key={profile.id}
                      value={`${profile.name || ""} ${profile.email || ""}`}
                      onSelect={() => handleSelect(profile)}
                    >
                      <Check
                        className={cn(
                          "mr-2 h-4 w-4",
                          isSelected ? "opacity-100" : "opacity-0"
                        )}
                      />
                      <div className="flex flex-col">
                        <span className="font-medium">
                          {profile.name || profile.email?.split("@")[0]}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {profile.email}
                        </span>
                      </div>
                    </CommandItem>
                  );
                })}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>

      {selectedAttendees.length > 0 && (
        <div className="flex flex-wrap gap-2 mt-2">
          {selectedAttendees.map((attendee) => (
            <Badge
              key={attendee.profile_id}
              variant="secondary"
              className="flex items-center gap-1 pr-1"
            >
              {attendee.name}
              <button
                type="button"
                onClick={() => handleRemove(attendee.profile_id)}
                className="ml-1 rounded-full p-0.5 hover:bg-muted"
              >
                <X className="h-3 w-3" />
              </button>
            </Badge>
          ))}
        </div>
      )}
    </div>
  );
}
