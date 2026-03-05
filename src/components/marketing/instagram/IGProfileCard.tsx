import { Card, CardContent } from "@/components/ui/card";
import { Users, UserPlus, Grid3X3 } from "lucide-react";
import type { IGProfile } from "./InstagramDashboard";

export function IGProfileCard({ profile }: { profile: IGProfile | null }) {
  if (!profile) return null;

  return (
    <Card className="bg-gradient-to-br from-[hsl(var(--primary))]/10 to-[hsl(var(--accent))]/10 border-border/50 overflow-hidden">
      <CardContent className="p-5 flex flex-col items-center text-center gap-3">
        {profile.profile_picture_url ? (
          <img
            src={profile.profile_picture_url}
            alt={profile.username}
            className="w-16 h-16 rounded-full ring-2 ring-primary/30 object-cover"
          />
        ) : (
          <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center">
            <Users className="h-8 w-8 text-muted-foreground" />
          </div>
        )}
        <div>
          <p className="font-bold text-foreground">@{profile.username}</p>
          {profile.name && (
            <p className="text-xs text-muted-foreground">{profile.name}</p>
          )}
        </div>
        <div className="flex gap-4 text-xs w-full justify-center">
          <div className="flex items-center gap-1">
            <Users className="h-3 w-3 text-muted-foreground" />
            <span className="font-semibold">{profile.followers_count?.toLocaleString("pt-BR")}</span>
          </div>
          <div className="flex items-center gap-1">
            <UserPlus className="h-3 w-3 text-muted-foreground" />
            <span className="font-semibold">{profile.follows_count?.toLocaleString("pt-BR")}</span>
          </div>
          <div className="flex items-center gap-1">
            <Grid3X3 className="h-3 w-3 text-muted-foreground" />
            <span className="font-semibold">{profile.media_count?.toLocaleString("pt-BR")}</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
