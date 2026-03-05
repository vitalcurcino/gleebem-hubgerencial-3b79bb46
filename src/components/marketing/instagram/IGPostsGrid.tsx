import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Heart, MessageCircle, ExternalLink, Image, Video, Layers } from "lucide-react";
import type { IGPost } from "./InstagramDashboard";

const mediaIcon = {
  IMAGE: Image,
  VIDEO: Video,
  CAROUSEL_ALBUM: Layers,
};

export function IGPostsGrid({ posts }: { posts: IGPost[] }) {
  return (
    <Card className="border-border/50">
      <CardHeader className="pb-2">
        <CardTitle className="text-base">Posts Recentes</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {posts.slice(0, 9).map((post) => {
            const Icon = mediaIcon[post.media_type] || Image;
            const imgSrc = post.media_type === "VIDEO" ? post.thumbnail_url : post.media_url;

            return (
              <a
                key={post.id}
                href={post.permalink}
                target="_blank"
                rel="noopener noreferrer"
                className="group relative aspect-square rounded-lg overflow-hidden bg-muted border border-border/30 hover:border-primary/50 transition-all"
              >
                {imgSrc ? (
                  <img
                    src={imgSrc}
                    alt={post.caption?.slice(0, 50) || "Post"}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    loading="lazy"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <Icon className="h-10 w-10 text-muted-foreground/40" />
                  </div>
                )}

                {/* Overlay on hover */}
                <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-2 text-white">
                  <div className="flex gap-4 text-sm font-medium">
                    <span className="flex items-center gap-1">
                      <Heart className="h-4 w-4" />
                      {post.like_count?.toLocaleString("pt-BR") || 0}
                    </span>
                    <span className="flex items-center gap-1">
                      <MessageCircle className="h-4 w-4" />
                      {post.comments_count?.toLocaleString("pt-BR") || 0}
                    </span>
                  </div>
                  <ExternalLink className="h-4 w-4 opacity-60" />
                </div>

                {/* Media type badge */}
                <div className="absolute top-2 right-2 bg-black/40 rounded p-1">
                  <Icon className="h-3 w-3 text-white" />
                </div>
              </a>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
