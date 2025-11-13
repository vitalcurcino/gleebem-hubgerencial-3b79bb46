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
  video_path: string;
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

  useEffect(() => {
    loadVideos();
  }, [companyId]);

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

  const getVideoUrl = (videoPath: string) => {
    const { data } = supabase.storage
      .from("tutorial-videos")
      .getPublicUrl(videoPath);
    return data.publicUrl;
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
              <video
                controls
                className="w-full"
                preload="metadata"
                style={{ maxHeight: "240px" }}
              >
                <source src={getVideoUrl(video.video_path)} type="video/mp4" />
                <source src={getVideoUrl(video.video_path)} type="video/webm" />
                <source src={getVideoUrl(video.video_path)} type="video/ogg" />
                Seu navegador não suporta a reprodução de vídeos.
              </video>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
