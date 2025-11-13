-- Criar bucket para vídeos de tutorial
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'tutorial-videos',
  'tutorial-videos',
  true,
  524288000, -- 500MB limit
  ARRAY['video/mp4', 'video/webm', 'video/ogg']
);

-- Criar tabela para gerenciar vídeos
CREATE TABLE public.tutorial_videos (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  video_path TEXT NOT NULL,
  service_type TEXT, -- null = vídeo geral (boas-vindas), ou 'telemedicina_basica', 'telemedicina_intermediaria', 'telemedicina_premium'
  display_order INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Trigger para updated_at
CREATE TRIGGER update_tutorial_videos_updated_at
BEFORE UPDATE ON public.tutorial_videos
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();

-- RLS policies para tutorial_videos
ALTER TABLE public.tutorial_videos ENABLE ROW LEVEL SECURITY;

-- Todos podem ver vídeos ativos
CREATE POLICY "Todos podem ver vídeos ativos"
ON public.tutorial_videos
FOR SELECT
USING (is_active = true);

-- Admins podem gerenciar vídeos
CREATE POLICY "Admins podem inserir vídeos"
ON public.tutorial_videos
FOR INSERT
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins podem atualizar vídeos"
ON public.tutorial_videos
FOR UPDATE
USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins podem deletar vídeos"
ON public.tutorial_videos
FOR DELETE
USING (has_role(auth.uid(), 'admin'::app_role));

-- Storage policies para tutorial-videos bucket
CREATE POLICY "Vídeos são publicamente acessíveis"
ON storage.objects
FOR SELECT
USING (bucket_id = 'tutorial-videos');

CREATE POLICY "Admins podem fazer upload de vídeos"
ON storage.objects
FOR INSERT
WITH CHECK (
  bucket_id = 'tutorial-videos' AND
  has_role(auth.uid(), 'admin'::app_role)
);

CREATE POLICY "Admins podem deletar vídeos"
ON storage.objects
FOR DELETE
USING (
  bucket_id = 'tutorial-videos' AND
  has_role(auth.uid(), 'admin'::app_role)
);