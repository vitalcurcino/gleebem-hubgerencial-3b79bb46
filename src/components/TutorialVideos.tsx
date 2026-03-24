import { useState, useEffect } from "react";
import { supabase } from "../integrations/supabase/client";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "./ui/card";
import { toast } from "sonner";
import { Video, PlayCircle } from "lucide-react";

interface TutorialVideo {
  id: string;
  title: string;
  description: string | null;
  video_path: string | null;
  video_url: string | null;
  video_source: 'upload' | 'youtube' | 'vimeo';
  service_type: string | null;
  display_order: number;
}

interface TutorialVideosProps {
  companyId?: string;
}

export function TutorialVideos({ companyId }: TutorialVideosProps) {
  const [videos, setVideos] = useState<TutorialVideo[]>([]);
  const [loading, setLoading] = useState(true);
  const [contractedServices, setContractedServices] = useState<string[]>([]);
  const [videoUrls, setVideoUrls] = useState<Record<string, string>>({});

  useEffect(() => {
    loadVideos();
  }, [companyId]);

  useEffect(() => {
    // Carregar URLs dos vÃƒÂ­deos
    const loadUrls = async () => {
      const urls: Record<string, string> = {};
      for (const video of videos) {
        urls[video.id] = await getVideoUrl(video);
      }
      setVideoUrls(urls);
    };
    
    if (videos.length > 0) {
      loadUrls();
    }
  }, [videos]);

  const loadVideos = async () => {
    setLoading(true);
    try {
      // Carregar serviÃƒÂ§os contratados se tiver companyId
      if (companyId) {
        const { data: company, error: companyError } = await supabase
          .from("companies")
          .select("services_telemedicina_basica, services_telemedicina_intermediaria, services_telemedicina_premium")
          .eq("id", companyId)
          .single();

        if (companyError) throw companyError;

        const services: string[] = [];
        if (company.services_telemedicina_basica) services.push("telemedicina_basica");
        if (company.services_telemedicina_intermediaria) services.push("telemedicina_intermediaria");
        if (company.services_telemedicina_premium) services.push("telemedicina_premium");

        setContractedServices(services);
      }

      // Carregar vÃƒÂ­deos ativos
      const { data, error } = await supabase
        .from("tutorial_videos" as any)
        .select("*")
        .eq("is_active", true)
        .order("display_order", { ascending: true });

      if (error) throw error;

      // Filtrar vÃƒÂ­deos relevantes
      const relevantVideos = ((data || []) as any[]).filter((video: any) => {
        // VÃƒÂ­deos de boas-vindas (service_type null) aparecem para todos
        if (!video.service_type) return true;
        // VÃƒÂ­deos de serviÃƒÂ§os especÃƒÂ­ficos sÃƒÂ³ aparecem se a empresa tiver o serviÃƒÂ§o
        return contractedServices.includes(video.service_type);
      });

      setVideos(relevantVideos as TutorialVideo[]);
    } catch (error: any) {
      toast.error("Erro ao carregar vÃƒÂ­deos: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  const getVideoUrl = async (video: TutorialVideo) => {
    if (video.video_source === 'youtube' && video.video_url) {
      const youtubeRegex = /(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/;
      const match = video.video_url.match(youtubeRegex);
      const videoId = match ? match[1] : null;
      return videoId ? `https://www.youtube.com/embed/${videoId}` : video.video_url;
    }
    
    if (video.video_source === 'vimeo' && video.video_url) {
      const vimeoRegex = /vimeo\.com\/(\d+)/;
      const match = video.video_url.match(vimeoRegex);
      const videoId = match ? match[1] : null;
      return videoId ? `https://player.vimeo.com/video/${videoId}` : video.video_url;
    }
    
    // Upload local - usar signed URL com expiraÃƒÂ§ÃƒÂ£o longa
    if (video.video_path) {
      const { data, error } = await supabase.storage
        .from("tutorial-videos")
        .createSignedUrl(video.video_path, 3600); // 1 hora
      
      if (error) {
        console.error('Erro ao gerar signed URL:', error);
        // Fallback para public URL
        const { data: publicData } = supabase.storage
          .from("tutorial-videos")
          .getPublicUrl(video.video_path);
        return publicData.publicUrl;
      }
      
      return data.signedUrl;
    }
    
    return '';
  };

  const getVideoMimeType = (videoPath: string | null) => {
    if (!videoPath) return 'video/mp4';
    
    const extension = videoPath.split('.').pop()?.toLowerCase();
    switch (extension) {
      case 'mp4':
        return 'video/mp4';
      case 'webm':
        return 'video/webm';
      case 'ogg':
        return 'video/ogg';
      case 'mov':
        return 'video/quicktime';
      default:
        return 'video/mp4';
    }
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="py-8">
          <p className="text-center text-muted-foreground">Carregando vÃƒÂ­deos...</p>
        </CardContent>
      </Card>
    );
  }

  if (videos.length === 0) {
    return null;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="p-2 rounded-lg bg-primary/10">
          <Video className="h-6 w-6 text-primary" />
        </div>
        <div>
          <h2 className="text-2xl font-bold">VÃƒÂ­deos Tutoriais</h2>
          <p className="text-sm text-muted-foreground">Aprenda a usar a plataforma</p>
        </div>
      </div>

      <div className="grid gap-6 sm:grid-cols-1 lg:grid-cols-2">
        {videos.map((video, index) => (
          <Card 
            key={video.id} 
            className="group overflow-hidden hover:shadow-lg transition-all duration-300 animate-fade-in border-border/50"
            style={{ animationDelay: `${index * 100}ms` }}
          >
            <CardContent className="p-0">
              <div className="relative w-full bg-muted" style={{ paddingBottom: '56.25%' }}>
                {video.video_source === 'upload' ? (
                  <video
                    controls
                    className="absolute top-0 left-0 w-full h-full object-contain bg-black"
                    preload="auto"
                    playsInline
                    crossOrigin="anonymous"
                    key={videoUrls[video.id]}
                  >
                    <source src={videoUrls[video.id]} type={getVideoMimeType(video.video_path)} />
                    Seu navegador nÃƒÂ£o suporta a reproduÃƒÂ§ÃƒÂ£o de vÃƒÂ­deos.
                  </video>
                ) : (
                  <iframe
                    src={videoUrls[video.id]}
                    className="absolute top-0 left-0 w-full h-full"
                    frameBorder="0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                )}
                <div className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-background/80 backdrop-blur-sm border border-border/50 flex items-center gap-1.5 z-10">
                  {video.video_source === 'upload' ? (
                    <PlayCircle className="h-3.5 w-3.5 text-primary" />
                  ) : video.video_source === 'youtube' ? (
                    <span className="text-xs font-medium text-red-500">Ã¢â€“Â¶ YouTube</span>
                  ) : (
                    <span className="text-xs font-medium text-blue-500">Ã°Å¸Å½Â¬ Vimeo</span>
                  )}
                </div>
              </div>
              
              <div className="p-4 space-y-2">
                <h3 className="font-semibold text-lg group-hover:text-primary transition-colors">
                  {video.title}
                </h3>
                {video.description && (
                  <p className="text-sm text-muted-foreground line-clamp-2">
                    {video.description}
                  </p>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
