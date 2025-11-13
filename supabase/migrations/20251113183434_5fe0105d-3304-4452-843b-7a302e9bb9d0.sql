-- Adicionar coluna para URL externa de vídeo
ALTER TABLE public.tutorial_videos 
ADD COLUMN video_url TEXT,
ADD COLUMN video_source TEXT DEFAULT 'upload' CHECK (video_source IN ('upload', 'youtube', 'vimeo'));

-- Permitir video_path ser nullable quando usar URL externa
ALTER TABLE public.tutorial_videos 
ALTER COLUMN video_path DROP NOT NULL;