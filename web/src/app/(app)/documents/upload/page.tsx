'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { getApiUrl, fetchWithAuth } from '@/lib/api';
import { getAccessToken, isAuthenticated } from '@/lib/auth';
import { CameraCapture } from '@/components/documents/camera-capture';
import { Camera, Upload, Loader2 } from 'lucide-react';

export default function UploadPage() {
  const router = useRouter();
  const [showCamera, setShowCamera] = useState(false);
  const [categoryId, setCategoryId] = useState('');
  const [categories, setCategories] = useState<{ id: string; name: string }[]>([]);
  const [title, setTitle] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [token, setToken] = useState<string | null>(null);

  useEffect(() => {
    setToken(getAccessToken());
  }, []);

  useEffect(() => {
    if (!token) return;
    fetchWithAuth('/v1/categories')
      .then((res) => res.json())
      .then((list: { id: string; name: string }[]) => {
        setCategories(list);
        setCategoryId((prev) => prev || (list[0]?.id ?? ''));
      })
      .catch(() => setCategories([]));
  }, [token]);

  const uploadFile = async (file: File) => {
    if (!token || !categoryId) {
      setError('Selecione uma categoria.');
      return;
    }
    setLoading(true);
    setError(null);
    const form = new FormData();
    form.append('file', file);
    form.append('categoryId', categoryId);
    form.append('title', title || file.name);
    try {
      const res = await fetchWithAuth('/v1/documents', {
        method: 'POST',
        body: form,
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error((data as { message?: string }).message || 'Falha no envio');
      }
      router.push('/documents');
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao enviar');
    } finally {
      setLoading(false);
    }
  };

  const onFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && token) uploadFile(file);
    e.target.value = '';
  };

  if (!token) {
    return (
      <div className="px-4 py-6">
        <h1 className="text-xl font-bold text-gray-900">Enviar documento</h1>
        <p className="mt-2 text-gray-600">Faça login para enviar documentos.</p>
        <a href="/auth/login" className="mt-4 inline-block text-blue-600 hover:underline">
          Entrar
        </a>
      </div>
    );
  }

  if (showCamera) {
    return (
      <CameraCapture
        onCapture={(file) => {
          setShowCamera(false);
          uploadFile(file);
        }}
        onClose={() => setShowCamera(false)}
      />
    );
  }

  return (
    <div className="px-4 py-6">
      <h1 className="text-xl font-bold text-gray-900">Enviar documento</h1>
      <p className="mt-2 text-gray-600">
        Use a câmera ou selecione um arquivo (foto ou PDF).
      </p>
      {error && (
        <p className="mt-2 rounded bg-red-50 p-2 text-sm text-red-700">{error}</p>
      )}
      <div className="mt-4 space-y-4">
        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700">
            Categoria
          </label>
          <select
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className="w-full rounded-lg border border-gray-300 px-3 py-2"
          >
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700">
            Título (opcional)
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Ex: Exame de sangue 01/2026"
            className="w-full rounded-lg border border-gray-300 px-3 py-2"
          />
        </div>
        <div className="flex flex-col gap-3">
          <button
            type="button"
            onClick={() => setShowCamera(true)}
            className="flex items-center justify-center gap-2 rounded-lg border-2 border-dashed border-gray-300 py-6 hover:border-blue-400 hover:bg-blue-50"
          >
            <Camera className="h-6 w-6 text-gray-500" />
            <span className="font-medium text-gray-700">Abrir câmera</span>
          </button>
          <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border-2 border-dashed border-gray-300 py-6 hover:border-blue-400 hover:bg-blue-50">
            <Upload className="h-6 w-6 text-gray-500" />
            <span className="font-medium text-gray-700">Escolher arquivo</span>
            <input
              type="file"
              accept="image/*,application/pdf"
              capture="environment"
              className="hidden"
              onChange={onFileInput}
              disabled={loading}
            />
          </label>
        </div>
        {loading && (
          <div className="flex items-center justify-center gap-2 text-blue-600">
            <Loader2 className="h-5 w-5 animate-spin" />
            Enviando...
          </div>
        )}
      </div>
    </div>
  );
}
