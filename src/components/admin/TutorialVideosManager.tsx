import { useState, useEffect } from "react";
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
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { toast } from "sonner";
import { Upload, Trash2, Video } from "lucide-react";
import { Switch } from "@/components/ui/switch";

interface TutorialVideo {
  id: string;
  title: string;
  description: string | null;
  video_path: string;
  service_type: string | null;
  display_order: number;
  is_active: boolean;
  created_at: string;
}

export function TutorialVideosManager() {
  const [videos, setVideos] = useState<TutorialVideo[]>([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  // Form state
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [serviceType, setServiceType] = useState<string>("welcome");
  const [file, setFile] = useState<File | null>(null);
  const [displayOrder, setDisplayOrder] = useState(0);

  useEffect(() => {
    loadVideos();
  }, []);

  const loadVideos = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("tutorial_videos" as any)
        .select("*")
        .order("display_order", { ascending: true });

      if (error) throw error;
      setVideos((data as any) || []);
    } catch (error: any) {
      toast.error("Erro ao carregar vídeos: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file || !title) {
      toast.error("Preencha o título e selecione um vídeo");
      return;
    }

    // Validar tamanho do arquivo (2GB = 2147483648 bytes)
    const maxSize = 2147483648;
    if (file.size > maxSize) {
      toast.error(`O vídeo é muito grande. Tamanho máximo: 2GB. Seu arquivo: ${(file.size / 1024 / 1024 / 1024).toFixed(2)}GB`);
      return;
    }

    setUploading(true);
    setUploadProgress(0);
    
    try {
      // Determinar o content-type correto
      const contentType = file.type || 'video/mp4';
      
      // Upload do arquivo com chunks para arquivos grandes
      const fileName = `${Date.now()}-${file.name}`;
      const chunkSize = 6 * 1024 * 1024; // 6MB chunks
      
      if (file.size > chunkSize) {
        // Upload em chunks para arquivos maiores que 6MB
        toast.info("Iniciando upload em partes...");
        
        const totalChunks = Math.ceil(file.size / chunkSize);
        
        for (let i = 0; i < totalChunks; i++) {
          const start = i * chunkSize;
          const end = Math.min(start + chunkSize, file.size);
          const chunk = file.slice(start, end);
          
          const chunkFileName = i === 0 ? fileName : `${fileName}.part${i}`;
          
          const { error: chunkError } = await supabase.storage
            .from("tutorial-videos")
            .upload(chunkFileName, chunk, {
              contentType,
              upsert: i > 0,
            });
          
          if (chunkError) throw chunkError;
          
          const progress = Math.round(((i + 1) / totalChunks) * 100);
          setUploadProgress(progress);
        }
      } else {
        // Upload direto para arquivos menores
        const { error: uploadError } = await supabase.storage
          .from("tutorial-videos")
          .upload(fileName, file, {
            contentType,
          });
        
        if (uploadError) throw uploadError;
        setUploadProgress(100);
      }

      // Inserir registro no banco
      const { error: insertError } = await supabase
        .from("tutorial_videos" as any)
        .insert({
          title,
          description: description || null,
          video_path: fileName,
          service_type: serviceType === "welcome" ? null : serviceType,
          display_order: displayOrder,
          is_active: true,
        } as any);

      if (insertError) throw insertError;

      toast.success("Vídeo enviado com sucesso!");
      
      // Limpar form
      setTitle("");
      setDescription("");
      setServiceType("welcome");
      setFile(null);
      setDisplayOrder(0);
      setUploadProgress(0);
      
      // Recarregar lista
      loadVideos();
    } catch (error: any) {
      toast.error("Erro ao enviar vídeo: " + error.message);
    } finally {
      setUploading(false);
      setUploadProgress(0);
    }
  };

  const handleDelete = async (video: TutorialVideo) => {
    if (!confirm(`Deseja realmente deletar o vídeo "${video.title}"?`)) return;

    try {
      // Deletar arquivo
      const { error: storageError } = await supabase.storage
        .from("tutorial-videos")
        .remove([video.video_path]);

      if (storageError) throw storageError;

      // Deletar registro
      const { error: deleteError } = await supabase
        .from("tutorial_videos" as any)
        .delete()
        .eq("id", video.id);

      if (deleteError) throw deleteError;

      toast.success("Vídeo deletado com sucesso!");
      loadVideos();
    } catch (error: any) {
      toast.error("Erro ao deletar vídeo: " + error.message);
    }
  };

  const toggleActive = async (video: TutorialVideo) => {
    try {
      const { error } = await supabase
        .from("tutorial_videos" as any)
        .update({ is_active: !video.is_active } as any)
        .eq("id", video.id);

      if (error) throw error;

      toast.success(
        video.is_active ? "Vídeo desativado" : "Vídeo ativado"
      );
      loadVideos();
    } catch (error: any) {
      toast.error("Erro ao atualizar vídeo: " + error.message);
    }
  };

  const getServiceTypeLabel = (serviceType: string | null) => {
    if (!serviceType) return "Boas-vindas (Todos)";
    const labels: Record<string, string> = {
      telemedicina_basica: "Telemedicina Básica",
      telemedicina_intermediaria: "Telemedicina Intermediária",
      telemedicina_premium: "Telemedicina Premium",
    };
    return labels[serviceType] || serviceType;
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Upload de Vídeos Tutoriais</CardTitle>
          <CardDescription>
            Envie vídeos de boas-vindas e tutoriais específicos para cada serviço
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleUpload} className="space-y-4">
            <div>
              <Label htmlFor="title">Título *</Label>
              <Input
                id="title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ex: Bem-vindo à plataforma"
                required
              />
            </div>

            <div>
              <Label htmlFor="description">Descrição</Label>
              <Textarea
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Descrição do vídeo..."
              />
            </div>

            <div>
              <Label htmlFor="serviceType">Tipo de Serviço</Label>
              <Select value={serviceType} onValueChange={setServiceType}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="welcome">Boas-vindas (Todos)</SelectItem>
                  <SelectItem value="telemedicina_basica">
                    Telemedicina Básica
                  </SelectItem>
                  <SelectItem value="telemedicina_intermediaria">
                    Telemedicina Intermediária
                  </SelectItem>
                  <SelectItem value="telemedicina_premium">
                    Telemedicina Premium
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="displayOrder">Ordem de Exibição</Label>
              <Input
                id="displayOrder"
                type="number"
                value={displayOrder}
                onChange={(e) => setDisplayOrder(parseInt(e.target.value) || 0)}
                placeholder="0"
              />
            </div>

            <div>
              <Label htmlFor="video">Arquivo de Vídeo * (MP4, WebM, OGG - Máx: 2GB)</Label>
              <Input
                id="video"
                type="file"
                accept="video/mp4,video/webm,video/ogg"
                onChange={(e) => {
                  const selectedFile = e.target.files?.[0] || null;
                  if (selectedFile) {
                    const sizeInGB = selectedFile.size / 1024 / 1024 / 1024;
                    if (sizeInGB > 2) {
                      toast.error(`Arquivo muito grande (${sizeInGB.toFixed(2)}GB). Máximo: 2GB`);
                      e.target.value = '';
                      return;
                    }
                  }
                  setFile(selectedFile);
                }}
                required
              />
              {file && (
                <p className="text-sm text-muted-foreground mt-1">
                  Tamanho: {(file.size / 1024 / 1024).toFixed(2)}MB
                </p>
              )}
            </div>

            {uploading && uploadProgress > 0 && (
              <div className="space-y-2">
                <div className="w-full bg-muted rounded-full h-2">
                  <div
                    className="bg-primary h-2 rounded-full transition-all duration-300"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
                <p className="text-sm text-center text-muted-foreground">
                  Enviando: {uploadProgress}%
                </p>
              </div>
            )}
            
            <Button type="submit" disabled={uploading} className="w-full">
              {uploading ? (
                `Enviando${uploadProgress > 0 ? ` (${uploadProgress}%)` : '...'}`
              ) : (
                <>
                  <Upload className="mr-2 h-4 w-4" />
                  Enviar Vídeo
                </>
              )}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Vídeos Cadastrados</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p className="text-muted-foreground">Carregando...</p>
          ) : videos.length === 0 ? (
            <p className="text-muted-foreground">Nenhum vídeo cadastrado ainda.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Título</TableHead>
                  <TableHead>Tipo de Serviço</TableHead>
                  <TableHead>Ordem</TableHead>
                  <TableHead>Ativo</TableHead>
                  <TableHead>Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {videos.map((video) => (
                  <TableRow key={video.id}>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Video className="h-4 w-4 text-muted-foreground" />
                        <div>
                          <div className="font-medium">{video.title}</div>
                          {video.description && (
                            <div className="text-sm text-muted-foreground">
                              {video.description}
                            </div>
                          )}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      {getServiceTypeLabel(video.service_type)}
                    </TableCell>
                    <TableCell>{video.display_order}</TableCell>
                    <TableCell>
                      <Switch
                        checked={video.is_active}
                        onCheckedChange={() => toggleActive(video)}
                      />
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => handleDelete(video)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
