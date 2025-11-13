import { useState, useCallback } from 'react';
import { FFmpeg } from '@ffmpeg/ffmpeg';
import { fetchFile, toBlobURL } from '@ffmpeg/util';

export const useVideoCompression = () => {
  const [isCompressing, setIsCompressing] = useState(false);
  const [compressionProgress, setCompressionProgress] = useState(0);
  const [ffmpeg] = useState(() => new FFmpeg());
  const [isLoaded, setIsLoaded] = useState(false);

  const loadFFmpeg = useCallback(async () => {
    if (isLoaded) return;
    
    try {
      const baseURL = 'https://unpkg.com/@ffmpeg/core@0.12.6/dist/umd';
      await ffmpeg.load({
        coreURL: await toBlobURL(`${baseURL}/ffmpeg-core.js`, 'text/javascript'),
        wasmURL: await toBlobURL(`${baseURL}/ffmpeg-core.wasm`, 'application/wasm'),
      });
      
      ffmpeg.on('progress', ({ progress }) => {
        setCompressionProgress(Math.round(progress * 100));
      });
      
      setIsLoaded(true);
    } catch (error) {
      console.error('Erro ao carregar FFmpeg:', error);
      throw new Error('Não foi possível carregar o compressor de vídeo');
    }
  }, [ffmpeg, isLoaded]);

  const compressVideo = useCallback(async (file: File): Promise<File> => {
    setIsCompressing(true);
    setCompressionProgress(0);

    try {
      await loadFFmpeg();

      // Escrever arquivo de entrada
      await ffmpeg.writeFile('input.mp4', await fetchFile(file));

      // Comprimir vídeo (reduzir bitrate, resolução se muito grande)
      // -vf scale limita a resolução máxima a 1280x720 mantendo aspect ratio
      // -b:v 1M define bitrate de vídeo para 1Mbps (boa qualidade com tamanho reduzido)
      // -preset fast balanceia velocidade e compressão
      await ffmpeg.exec([
        '-i', 'input.mp4',
        '-vf', 'scale=\'min(1280,iw)\':\'min(720,ih)\':force_original_aspect_ratio=decrease',
        '-c:v', 'libx264',
        '-preset', 'fast',
        '-b:v', '1M',
        '-c:a', 'aac',
        '-b:a', '128k',
        'output.mp4'
      ]);

      // Ler arquivo de saída
      const data = await ffmpeg.readFile('output.mp4');
      // Garantir que temos um Uint8Array válido
      const uint8Data = data instanceof Uint8Array ? data : new Uint8Array(data as unknown as ArrayBuffer);
      const compressedBlob = new Blob([uint8Data.slice(0).buffer], { type: 'video/mp4' });
      
      // Criar novo File com nome indicando que foi comprimido
      const compressedFile = new File(
        [compressedBlob],
        file.name.replace(/\.(mp4|mov|avi|webm)$/i, '_compressed.mp4'),
        { type: 'video/mp4' }
      );

      // Limpar arquivos temporários
      await ffmpeg.deleteFile('input.mp4');
      await ffmpeg.deleteFile('output.mp4');

      setIsCompressing(false);
      return compressedFile;
    } catch (error) {
      setIsCompressing(false);
      console.error('Erro ao comprimir vídeo:', error);
      throw new Error('Falha na compressão do vídeo');
    }
  }, [ffmpeg, loadFFmpeg]);

  return {
    compressVideo,
    isCompressing,
    compressionProgress,
  };
};
