'use client';

import { useRef, useState, useCallback, useEffect } from 'react';
import { RotateCcw, Check, X } from 'lucide-react';

interface CameraCaptureProps {
  onCapture: (file: File) => void;
  onClose: () => void;
}

export function CameraCapture({ onCapture, onClose }: CameraCaptureProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const startCamera = useCallback(async () => {
    setError(null);
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'environment',
          width: { ideal: 1920 },
          height: { ideal: 1080 },
        },
      });
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
      streamRef.current = mediaStream;
      setStream(mediaStream);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Não foi possível acessar a câmera.',
      );
    }
  }, []);

  useEffect(() => {
    startCamera();
    return () => {
      streamRef.current?.getTracks().forEach((track) => track.stop());
    };
  }, [startCamera]);

  const takePhoto = useCallback(() => {
    if (!videoRef.current || !canvasRef.current || !stream) return;
    const canvas = canvasRef.current;
    const video = videoRef.current;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    ctx?.drawImage(video, 0, 0);
    setCapturedImage(canvas.toDataURL('image/jpeg', 0.92));
    stream.getTracks().forEach((track) => track.stop());
  }, [stream]);

  const confirmPhoto = useCallback(() => {
    if (!canvasRef.current) return;
    canvasRef.current.toBlob(
      (blob) => {
        if (blob) {
          const file = new File(
            [blob],
            `documento-${Date.now()}.jpg`,
            { type: 'image/jpeg' },
          );
          onCapture(file);
        }
      },
      'image/jpeg',
      0.92,
    );
  }, [onCapture]);

  const refazer = useCallback(() => {
    setCapturedImage(null);
    startCamera();
  }, [startCamera]);

  if (error) {
    return (
      <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black p-4 text-white">
        <p className="text-center">{error}</p>
        <p className="mt-2 text-center text-sm text-gray-400">
          Use o botão &quot;Escolher arquivo&quot; para enviar uma foto ou PDF.
        </p>
        <button
          type="button"
          onClick={onClose}
          className="mt-4 rounded-lg border border-white/50 px-4 py-2"
        >
          Fechar
        </button>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 bg-black">
      {!capturedImage ? (
        <>
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className="h-full w-full object-cover"
            onLoadedMetadata={() => videoRef.current?.play()}
          />
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="h-[70%] w-[85%] rounded-lg border-2 border-white/50" />
          </div>
          <p className="absolute left-0 right-0 top-4 text-center text-sm text-white/80">
            Posicione o documento dentro da área marcada
          </p>
          <div className="absolute bottom-0 left-0 right-0 flex items-center justify-center gap-8 pb-8">
            <button
              type="button"
              onClick={onClose}
              className="rounded-full p-2 text-white hover:bg-white/20"
              aria-label="Fechar"
            >
              <X className="h-8 w-8" />
            </button>
            <button
              type="button"
              onClick={takePhoto}
              className="h-16 w-16 rounded-full border-4 border-white bg-white/20 transition-colors active:bg-white/40"
              aria-label="Capturar foto"
            />
          </div>
        </>
      ) : (
        <>
          <img
            src={capturedImage}
            alt="Preview"
            className="h-full w-full object-contain"
          />
          <div className="absolute bottom-0 left-0 right-0 flex items-center justify-center gap-4 pb-8">
            <button
              type="button"
              onClick={refazer}
              className="flex items-center gap-2 rounded-lg bg-white/20 px-4 py-2 text-white hover:bg-white/30"
            >
              <RotateCcw className="h-5 w-5" />
              Refazer
            </button>
            <button
              type="button"
              onClick={confirmPhoto}
              className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
            >
              <Check className="h-5 w-5" />
              Usar foto
            </button>
          </div>
        </>
      )}
      <canvas ref={canvasRef} className="hidden" />
    </div>
  );
}
