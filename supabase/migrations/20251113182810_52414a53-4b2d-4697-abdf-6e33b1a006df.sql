-- Aumentar limite de tamanho do bucket de vídeos tutoriais para 2GB
UPDATE storage.buckets 
SET file_size_limit = 2147483648  -- 2GB
WHERE id = 'tutorial-videos';