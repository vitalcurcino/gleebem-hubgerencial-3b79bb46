import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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
    // Carregar URLs dos vídeos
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
      // Carregar serviços contratados se tiver companyId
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

      // Carregar vídeos ativos
      const { data, error } = await supabase
        .from("tutorial_videos" as any)
        .select("*")
        .eq("is_active", true)
        .order("display_order", { ascending: true });

      if (error) throw error;

      // Filtrar vídeos relevantes
      const relevantVideos = ((data || []) as any[]).filter((video: any) => {
        // Vídeos de boas-vindas (service_type null) aparecem para todos
        if (!video.service_type) return true;
        // Vídeos de serviços específicos só aparecem se a empresa tiver o serviço
        return contractedServices.includes(video.service_type);
      });

      setVideos(relevantVideos as TutorialVideo[]);
    } catch (error: any) {
      toast.error("Erro ao carregar vídeos: " + error.message);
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
    
    // Upload local - usar signed URL com expiração longa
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
          <p className="text-center text-muted-foreground">Carregando vídeos...</p>
        </CardContent>
      </Card>
    );
  }

  if (videos.length === 0) {
    return null;
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Video className="h-5 w-5" />
        <h2 className="text-xl font-semibold">Vídeos Tutoriais</h2>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {videos.map((video) => (
          <Card key={video.id} className="overflow-hidden">
            <CardHeader className="pb-3">
              <div className="flex items-start gap-2">
                <PlayCircle className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                <div>
                  <CardTitle className="text-base">{video.title}</CardTitle>
                  {video.description && (
                    <CardDescription className="mt-1">
                      {video.description}
                    </CardDescription>
                  )}
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              {video.video_source === 'upload' ? (
                <video
                  controls
                  className="w-full"
                  preload="auto"
                  playsInline
                  style={{ maxHeight: "240px" }}
                  key={videoUrls[video.id]}
                  crossOrigin="anonymous"
                >
                  <source src={videoUrls[video.id]} type={getVideoMimeType(video.video_path)} />
                  Seu navegador não suporta a reprodução de vídeos.
                </video>
              ) : (
                <iframe
                  src={videoUrls[video.id]}
                  className="w-full"
                  style={{ height: "240px" }}
                  frameBorder="0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
