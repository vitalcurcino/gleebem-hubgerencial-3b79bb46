import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useVideoCompression } from "@/hooks/useVideoCompression";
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
  video_path: string | null;
  video_url: string | null;
  video_source: 'upload' | 'youtube' | 'vimeo';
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
  const { compressVideo, isCompressing, compressionProgress } = useVideoCompression();

  // Form state
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [serviceType, setServiceType] = useState<string>("welcome");
  const [file, setFile] = useState<File | null>(null);
  const [displayOrder, setDisplayOrder] = useState(0);
  const [uploadMethod, setUploadMethod] = useState<'file' | 'url'>('file');
  const [videoUrl, setVideoUrl] = useState("");
  
  // Tamanho mínimo para compressão automática (50MB)
  const COMPRESSION_THRESHOLD = 50 * 1024 * 1024;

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
    
    if (!title) {
      toast.error("Preencha o título");
      return;
    }

    if (uploadMethod === 'file' && !file) {
      toast.error("Selecione um vídeo");
      return;
    }

    if (uploadMethod === 'url' && !videoUrl) {
      toast.error("Cole a URL do vídeo");
      return;
    }

    // Validar tamanho do arquivo se for upload
    if (uploadMethod === 'file' && file) {
      const maxSize = 2147483648;
      if (file.size > maxSize) {
        toast.error(`O vídeo é muito grande. Tamanho máximo: 2GB. Seu arquivo: ${(file.size / 1024 / 1024 / 1024).toFixed(2)}GB`);
        return;
      }
    }

    setUploading(true);
    setUploadProgress(0);
    
    try {
      let fileName: string | null = null;
      let finalVideoUrl: string | null = null;
      let videoSource: 'upload' | 'youtube' | 'vimeo' = 'upload';
      let fileToUpload = file;

      if (uploadMethod === 'url') {
        // Validar e determinar fonte do vídeo
        const url = videoUrl.trim();
        if (url.includes('youtube.com') || url.includes('youtu.be')) {
          videoSource = 'youtube';
          finalVideoUrl = url;
        } else if (url.includes('vimeo.com')) {
          videoSource = 'vimeo';
          finalVideoUrl = url;
        } else {
          toast.error("URL não reconhecida. Use YouTube ou Vimeo.");
          return;
        }
        setUploadProgress(100);
      } else if (fileToUpload) {
        // Comprimir automaticamente se arquivo for maior que 50MB
        if (fileToUpload.size > COMPRESSION_THRESHOLD) {
          toast.info("Vídeo grande detectado. Comprimindo automaticamente...");
          try {
            fileToUpload = await compressVideo(fileToUpload);
            toast.success(`Vídeo comprimido! Tamanho reduzido de ${(file!.size / 1024 / 1024).toFixed(1)}MB para ${(fileToUpload.size / 1024 / 1024).toFixed(1)}MB`);
          } catch (error: any) {
            toast.error("Erro ao comprimir vídeo: " + error.message);
            setUploading(false);
            return;
          }
        }

        // Determinar o content-type correto baseado na extensão
        const fileExtension = fileToUpload.name.split('.').pop()?.toLowerCase();
        let contentType = fileToUpload.type;
        
        // Se o browser não detectou o tipo ou retornou application/octet-stream
        if (!contentType || contentType === 'application/octet-stream') {
          switch (fileExtension) {
            case 'mp4':
              contentType = 'video/mp4';
              break;
            case 'webm':
              contentType = 'video/webm';
              break;
            case 'ogg':
              contentType = 'video/ogg';
              break;
            case 'mov':
              contentType = 'video/quicktime';
              break;
            case 'avi':
              contentType = 'video/x-msvideo';
              break;
            default:
              contentType = 'video/mp4'; // fallback seguro
          }
        }
        
        // Upload do arquivo com chunks para arquivos grandes
        fileName = `${Date.now()}-${fileToUpload.name}`;
        const chunkSize = 6 * 1024 * 1024; // 6MB chunks
        
        if (fileToUpload.size > chunkSize) {
          // Upload em chunks para arquivos maiores que 6MB
          toast.info("Iniciando upload em partes...");
          
          const totalChunks = Math.ceil(fileToUpload.size / chunkSize);
          
          for (let i = 0; i < totalChunks; i++) {
            const start = i * chunkSize;
            const end = Math.min(start + chunkSize, fileToUpload.size);
            const chunk = fileToUpload.slice(start, end);
            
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
            .upload(fileName, fileToUpload, {
              contentType,
            });
          
          if (uploadError) throw uploadError;
          setUploadProgress(100);
        }
        videoSource = 'upload';
      }

      // Inserir registro no banco
      const { error: insertError } = await supabase
        .from("tutorial_videos" as any)
        .insert({
          title,
          description: description || null,
          video_path: fileName,
          video_url: finalVideoUrl,
          video_source: videoSource,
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
      setVideoUrl("");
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
      // Deletar arquivo se for upload
      if (video.video_source === 'upload' && video.video_path) {
        const { error: storageError } = await supabase.storage
          .from("tutorial-videos")
          .remove([video.video_path]);

        if (storageError) console.error("Erro ao deletar arquivo:", storageError);
      }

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
              <Label>Método de Upload *</Label>
              <div className="flex gap-4 mt-2">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="uploadMethod"
                    checked={uploadMethod === 'file'}
                    onChange={() => setUploadMethod('file')}
                    className="cursor-pointer"
                  />
                  <span>Arquivo Local</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="uploadMethod"
                    checked={uploadMethod === 'url'}
                    onChange={() => setUploadMethod('url')}
                    className="cursor-pointer"
                  />
                  <span>YouTube/Vimeo</span>
                </label>
              </div>
            </div>

            {uploadMethod === 'file' ? (
              <div>
                <Label htmlFor="video">Arquivo de Vídeo * (MP4, WebM, OGG, MOV - Máx: 2GB)</Label>
                <Input
                  id="video"
                  type="file"
                  accept="video/mp4,video/webm,video/ogg,video/quicktime,.mp4,.webm,.ogg,.mov"
                  onChange={(e) => {
                    const selectedFile = e.target.files?.[0] || null;
                    if (selectedFile) {
                      const sizeInGB = selectedFile.size / 1024 / 1024 / 1024;
                      if (sizeInGB > 2) {
                        toast.error(`Arquivo muito grande (${sizeInGB.toFixed(2)}GB). Máximo: 2GB. Use YouTube para vídeos maiores.`);
                        e.target.value = '';
                        return;
                      }
                    }
                    setFile(selectedFile);
                  }}
                  required={uploadMethod === 'file'}
                />
                {file && (
                  <div className="mt-2 space-y-1">
                    <p className="text-sm text-muted-foreground">
                      Tamanho: {(file.size / 1024 / 1024).toFixed(2)}MB
                    </p>
                    {file.size > COMPRESSION_THRESHOLD && (
                      <p className="text-sm text-yellow-600">
                        ⚡ Este vídeo será comprimido automaticamente antes do upload para melhor desempenho
                      </p>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <div>
                <Label htmlFor="videoUrl">URL do Vídeo * (YouTube ou Vimeo)</Label>
                <Input
                  id="videoUrl"
                  type="url"
                  value={videoUrl}
                  onChange={(e) => setVideoUrl(e.target.value)}
                  placeholder="https://www.youtube.com/watch?v=..."
                  required={uploadMethod === 'url'}
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Cole o link completo do vídeo do YouTube ou Vimeo
                </p>
              </div>
            )}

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

            {(uploading || isCompressing) && (uploadProgress > 0 || compressionProgress > 0) && (
              <div className="space-y-2">
                {isCompressing && (
                  <>
                    <div className="w-full bg-muted rounded-full h-2">
                      <div
                        className="bg-yellow-500 h-2 rounded-full transition-all duration-300"
                        style={{ width: `${compressionProgress}%` }}
                      />
                    </div>
                    <p className="text-sm text-center text-muted-foreground">
                      Comprimindo vídeo: {compressionProgress}%
                    </p>
                  </>
                )}
                {uploading && !isCompressing && (
                  <>
                    <div className="w-full bg-muted rounded-full h-2">
                      <div
                        className="bg-primary h-2 rounded-full transition-all duration-300"
                        style={{ width: `${uploadProgress}%` }}
                      />
                    </div>
                    <p className="text-sm text-center text-muted-foreground">
                      Enviando: {uploadProgress}%
                    </p>
                  </>
                )}
              </div>
            )}
            
            <Button type="submit" disabled={uploading || isCompressing} className="w-full">
              {isCompressing ? (
                `Comprimindo (${compressionProgress}%)...`
              ) : uploading ? (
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
                  <TableHead>Origem</TableHead>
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
                    <TableCell>
                      {video.video_source === 'upload' ? '📁 Upload' : 
                       video.video_source === 'youtube' ? '▶️ YouTube' : 
                       '🎬 Vimeo'}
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
