import { useState, useEffect } from "react";
import { supabase } from "../../integrations/supabase/client";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { Textarea } from "../ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../ui/select";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../ui/table";
import { toast } from "sonner";
import { Upload, Trash2, Video } from "lucide-react";
import { Switch } from "../ui/switch";
import { EditVideoDialog } from "./EditVideoDialog";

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

  // Form state
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [serviceType, setServiceType] = useState<string>("welcome");
  const [file, setFile] = useState<File | null>(null);
  const [displayOrder, setDisplayOrder] = useState(0);
  const [uploadMethod, setUploadMethod] = useState<'file' | 'url'>('file');
  const [videoUrl, setVideoUrl] = useState("");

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
      toast.error("Erro ao carregar vÃƒÂ­deos: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!title) {
      toast.error("Preencha o tÃƒÂ­tulo");
      return;
    }

    if (uploadMethod === 'file' && !file) {
      toast.error("Selecione um vÃƒÂ­deo");
      return;
    }

    if (uploadMethod === 'url' && !videoUrl) {
      toast.error("Cole a URL do vÃƒÂ­deo");
      return;
    }

    // Validar tamanho do arquivo se for upload
    if (uploadMethod === 'file' && file) {
      const maxSize = 2147483648;
      if (file.size > maxSize) {
        toast.error(`O vÃƒÂ­deo ÃƒÂ© muito grande. Tamanho mÃƒÂ¡ximo: 2GB. Seu arquivo: ${(file.size / 1024 / 1024 / 1024).toFixed(2)}GB`);
        return;
      }
    }

    setUploading(true);
    setUploadProgress(0);
    
    try {
      let fileName: string | null = null;
      let finalVideoUrl: string | null = null;
      let videoSource: 'upload' | 'youtube' | 'vimeo' = 'upload';

      if (uploadMethod === 'url') {
        // Validar e determinar fonte do vÃƒÂ­deo
        const url = videoUrl.trim();
        if (url.includes('youtube.com') || url.includes('youtu.be')) {
          videoSource = 'youtube';
          finalVideoUrl = url;
        } else if (url.includes('vimeo.com')) {
          videoSource = 'vimeo';
          finalVideoUrl = url;
        } else {
          toast.error("URL nÃƒÂ£o reconhecida. Use YouTube ou Vimeo.");
          return;
        }
        setUploadProgress(100);
      } else if (file) {
        // FORÃƒâ€¡AR detecÃƒÂ§ÃƒÂ£o do content-type correto SEMPRE
        const fileExtension = file.name.split('.').pop()?.toLowerCase();
        let contentType: string;
        
        // Mapear extensÃƒÂ£o para mime type - NUNCA confiar no browser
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
            // Se nÃƒÂ£o reconhecer, tentar usar o tipo do arquivo ou forÃƒÂ§ar mp4
            contentType = (file.type && file.type !== 'application/octet-stream') 
              ? file.type 
              : 'video/mp4';
        }

        console.log(`Upload: ${file.name} (${fileExtension}) -> contentType: ${contentType}`);
        
        // Upload direto do arquivo completo SEM criar novo File
        fileName = `${Date.now()}-${file.name}`;
        
        toast.info("Enviando vÃƒÂ­deo...");
        
        // Upload do arquivo ORIGINAL apenas especificando contentType correto
        const { error: uploadError } = await supabase.storage
          .from("tutorial-videos")
          .upload(fileName, file, {
            contentType, // ForÃƒÂ§a o tipo correto
            cacheControl: '3600',
            upsert: false,
          });
        
        if (uploadError) {
          console.error('Erro no upload:', uploadError);
          throw uploadError;
        }
        
        console.log(`Upload completo: ${fileName}`);
        setUploadProgress(100);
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

      toast.success("VÃƒÂ­deo enviado com sucesso!");
      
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
      toast.error("Erro ao enviar vÃƒÂ­deo: " + error.message);
    } finally {
      setUploading(false);
      setUploadProgress(0);
    }
  };

  const handleDelete = async (video: TutorialVideo) => {
    if (!confirm(`Deseja realmente deletar o vÃƒÂ­deo "${video.title}"?`)) return;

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

      toast.success("VÃƒÂ­deo deletado com sucesso!");
      loadVideos();
    } catch (error: any) {
      toast.error("Erro ao deletar vÃƒÂ­deo: " + error.message);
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
        video.is_active ? "VÃƒÂ­deo desativado" : "VÃƒÂ­deo ativado"
      );
      loadVideos();
    } catch (error: any) {
      toast.error("Erro ao atualizar vÃƒÂ­deo: " + error.message);
    }
  };

  const getServiceTypeLabel = (serviceType: string | null) => {
    if (!serviceType) return "Boas-vindas (Todos)";
    const labels: Record<string, string> = {
      telemedicina_basica: "Telemedicina BÃƒÂ¡sica",
      telemedicina_intermediaria: "Telemedicina IntermediÃƒÂ¡ria",
      telemedicina_premium: "Telemedicina Premium",
    };
    return labels[serviceType] || serviceType;
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Upload de VÃƒÂ­deos Tutoriais</CardTitle>
          <CardDescription>
            Envie vÃƒÂ­deos de boas-vindas e tutoriais especÃƒÂ­ficos para cada serviÃƒÂ§o
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleUpload} className="space-y-4">
            <div>
              <Label htmlFor="title">TÃƒÂ­tulo *</Label>
              <Input
                id="title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ex: Bem-vindo ÃƒÂ  plataforma"
                required
              />
            </div>

            <div>
              <Label htmlFor="description">DescriÃƒÂ§ÃƒÂ£o</Label>
              <Textarea
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="DescriÃƒÂ§ÃƒÂ£o do vÃƒÂ­deo..."
              />
            </div>

            <div>
              <Label>MÃƒÂ©todo de Upload *</Label>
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
                <Label htmlFor="video">Arquivo de VÃƒÂ­deo * (MP4, WebM, OGG, MOV - MÃƒÂ¡x: 2GB)</Label>
                <Input
                  id="video"
                  type="file"
                  accept="video/mp4,video/webm,video/ogg,video/quicktime,.mp4,.webm,.ogg,.mov"
                  onChange={(e) => {
                    const selectedFile = e.target.files?.[0] || null;
                    if (selectedFile) {
                      const sizeInGB = selectedFile.size / 1024 / 1024 / 1024;
                      if (sizeInGB > 2) {
                        toast.error(`Arquivo muito grande (${sizeInGB.toFixed(2)}GB). MÃƒÂ¡ximo: 2GB. Use YouTube para vÃƒÂ­deos maiores.`);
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
                    {file.size > 100 * 1024 * 1024 && (
                      <p className="text-sm text-yellow-600">
                        Ã°Å¸â€™Â¡ Dica: Para vÃƒÂ­deos grandes, recomendamos usar YouTube para melhor desempenho
                      </p>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <div>
                <Label htmlFor="videoUrl">URL do VÃƒÂ­deo * (YouTube ou Vimeo)</Label>
                <Input
                  id="videoUrl"
                  type="url"
                  value={videoUrl}
                  onChange={(e) => setVideoUrl(e.target.value)}
                  placeholder="https://www.youtube.com/watch?v=..."
                  required={uploadMethod === 'url'}
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Cole o link completo do vÃƒÂ­deo do YouTube ou Vimeo
                </p>
              </div>
            )}

            <div>
              <Label htmlFor="serviceType">Tipo de ServiÃƒÂ§o</Label>
              <Select value={serviceType} onValueChange={setServiceType}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="welcome">Boas-vindas (Todos)</SelectItem>
                  <SelectItem value="telemedicina_basica">
                    Telemedicina BÃƒÂ¡sica
                  </SelectItem>
                  <SelectItem value="telemedicina_intermediaria">
                    Telemedicina IntermediÃƒÂ¡ria
                  </SelectItem>
                  <SelectItem value="telemedicina_premium">
                    Telemedicina Premium
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="displayOrder">Ordem de ExibiÃƒÂ§ÃƒÂ£o</Label>
              <Input
                id="displayOrder"
                type="number"
                value={displayOrder === 0 ? "" : displayOrder}
                onChange={(e) => setDisplayOrder(e.target.value === "" ? 0 : parseInt(e.target.value))}
                placeholder="0"
              />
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
                  Enviar VÃƒÂ­deo
                </>
              )}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>VÃƒÂ­deos Cadastrados</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p className="text-muted-foreground">Carregando...</p>
          ) : videos.length === 0 ? (
            <p className="text-muted-foreground">Nenhum vÃƒÂ­deo cadastrado ainda.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>TÃƒÂ­tulo</TableHead>
                  <TableHead>Tipo de ServiÃƒÂ§o</TableHead>
                  <TableHead>Origem</TableHead>
                  <TableHead>Ordem</TableHead>
                  <TableHead>Ativo</TableHead>
                  <TableHead>AÃƒÂ§ÃƒÂµes</TableHead>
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
                      {video.video_source === 'upload' ? 'Ã°Å¸â€œÂ Upload' : 
                       video.video_source === 'youtube' ? 'Ã¢â€“Â¶Ã¯Â¸Â YouTube' : 
                       'Ã°Å¸Å½Â¬ Vimeo'}
                    </TableCell>
                    <TableCell>{video.display_order}</TableCell>
                    <TableCell>
                      <Switch
                        checked={video.is_active}
                        onCheckedChange={() => toggleActive(video)}
                      />
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <EditVideoDialog 
                          video={video}
                          onVideoUpdated={loadVideos}
                        />
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={() => handleDelete(video)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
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
