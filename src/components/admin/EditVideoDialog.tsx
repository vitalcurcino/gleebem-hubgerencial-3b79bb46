import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { Pencil } from "lucide-react";

interface TutorialVideo {
  id: string;
  title: string;
  description: string | null;
  video_path: string | null;
  video_url: string | null;
  video_source: 'upload' | 'youtube' | 'vimeo';
  service_type: string | null;
  display_order: number;
  is_active: boolean;
}

interface EditVideoDialogProps {
  video: TutorialVideo;
  onVideoUpdated: () => void;
}

export function EditVideoDialog({ video, onVideoUpdated }: EditVideoDialogProps) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  
  const [title, setTitle] = useState(video.title);
  const [description, setDescription] = useState(video.description || "");
  const [serviceType, setServiceType] = useState(video.service_type || "welcome");
  const [displayOrder, setDisplayOrder] = useState(video.display_order);
  const [videoUrl, setVideoUrl] = useState(video.video_url || "");

  const handleSave = async () => {
    if (!title.trim()) {
      toast.error("O título é obrigatório");
      return;
    }

    setSaving(true);
    try {
      let finalVideoUrl = videoUrl;
      let videoSource = video.video_source;

      // Se o vídeo foi de URL e a URL foi alterada, validar novamente
      if (video.video_source !== 'upload' && videoUrl !== video.video_url) {
        const url = videoUrl.trim();
        if (url.includes('youtube.com') || url.includes('youtu.be')) {
          videoSource = 'youtube';
          finalVideoUrl = url;
        } else if (url.includes('vimeo.com')) {
          videoSource = 'vimeo';
          finalVideoUrl = url;
        } else if (url) {
          toast.error("URL não reconhecida. Use YouTube ou Vimeo.");
          setSaving(false);
          return;
        }
      }

      const { error } = await supabase
        .from("tutorial_videos" as any)
        .update({
          title: title.trim(),
          description: description.trim() || null,
          service_type: serviceType === "welcome" ? null : serviceType,
          display_order: displayOrder,
          ...(video.video_source !== 'upload' && {
            video_url: finalVideoUrl,
            video_source: videoSource,
          }),
        })
        .eq("id", video.id);

      if (error) throw error;

      toast.success("Vídeo atualizado com sucesso!");
      setOpen(false);
      onVideoUpdated();
    } catch (error: any) {
      toast.error("Erro ao atualizar vídeo: " + error.message);
    } finally {
      setSaving(false);
    }
  };

  const getServiceTypeLabel = (type: string | null) => {
    const labels: Record<string, string> = {
      telemedicina_basica: "Telemedicina Básica",
      telemedicina_intermediaria: "Telemedicina Intermediária",
      telemedicina_premium: "Telemedicina Premium",
    };
    return type ? labels[type] || type : "Boas-vindas";
  };

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        onClick={() => setOpen(true)}
      >
        <Pencil className="h-4 w-4" />
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Editar Vídeo Tutorial</DialogTitle>
            <DialogDescription>
              Atualize as informações do vídeo tutorial
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="edit-title">Título *</Label>
              <Input
                id="edit-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Digite o título do vídeo"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-description">Descrição</Label>
              <Textarea
                id="edit-description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Descreva brevemente o conteúdo do vídeo"
                rows={3}
              />
            </div>

            {video.video_source !== 'upload' && (
              <div className="space-y-2">
                <Label htmlFor="edit-url">URL do Vídeo</Label>
                <Input
                  id="edit-url"
                  type="url"
                  value={videoUrl}
                  onChange={(e) => setVideoUrl(e.target.value)}
                  placeholder="Cole o link do YouTube ou Vimeo"
                />
                <p className="text-sm text-muted-foreground">
                  Fonte atual: {video.video_source === 'youtube' ? 'YouTube' : 'Vimeo'}
                </p>
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="edit-service">Tipo de Serviço</Label>
              <Select value={serviceType} onValueChange={setServiceType}>
                <SelectTrigger id="edit-service">
                  <SelectValue placeholder="Selecione o tipo" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="welcome">Boas-vindas (todos os usuários)</SelectItem>
                  <SelectItem value="telemedicina_basica">Telemedicina Básica</SelectItem>
                  <SelectItem value="telemedicina_intermediaria">Telemedicina Intermediária</SelectItem>
                  <SelectItem value="telemedicina_premium">Telemedicina Premium</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-order">Ordem de Exibição</Label>
              <Input
                id="edit-order"
                type="number"
                value={displayOrder === 0 ? "" : displayOrder}
                onChange={(e) => setDisplayOrder(e.target.value === "" ? 0 : parseInt(e.target.value))}
                min={0}
              />
            </div>

            {video.video_source === 'upload' && video.video_path && (
              <div className="p-3 bg-muted rounded-lg">
                <p className="text-sm text-muted-foreground">
                  <strong>Arquivo:</strong> {video.video_path.split('/').pop()}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  Para alterar o vídeo, você precisa fazer um novo upload
                </p>
              </div>
            )}
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setOpen(false)}
              disabled={saving}
            >
              Cancelar
            </Button>
            <Button onClick={handleSave} disabled={saving}>
              {saving ? "Salvando..." : "Salvar Alterações"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
