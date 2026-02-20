'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { getApiUrl } from '@/lib/api';
import { Loader2, FileText, ExternalLink } from 'lucide-react';

interface ShareData {
  id: string;
  token: string;
  viewCount: number;
  maxViews: number;
  expiresAt: string;
  document: {
    id: string;
    title: string;
    mimeType: string;
    category: { name: string };
  };
}

export default function ShareTokenPage() {
  const params = useParams();
  const token = params?.token as string;
  const [data, setData] = useState<ShareData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) {
      setLoading(false);
      setError('Link inválido');
      return;
    }
    fetch(getApiUrl(`/v1/share/${token}`))
      .then((res) => {
        if (!res.ok) {
          if (res.status === 404) throw new Error('Link não encontrado');
          if (res.status === 403) throw new Error('Link expirado ou limite de visualizações atingido');
          throw new Error('Falha ao carregar');
        }
        return res.json();
      })
      .then(setData)
      .catch((e) => setError(e instanceof Error ? e.message : 'Erro'))
      .finally(() => setLoading(false));
  }, [token]);

  if (loading) {
    return (
      <div className="flex min-h-[40vh] flex-col items-center justify-center px-4">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
        <p className="mt-3 text-gray-600">Carregando documento...</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="px-4 py-6">
        <h1 className="text-xl font-bold text-gray-900">Documento compartilhado</h1>
        <p className="mt-2 text-red-600">{error ?? 'Link inválido'}</p>
        <Link href="/" className="mt-4 inline-block text-blue-600 hover:underline">
          Voltar ao início
        </Link>
      </div>
    );
  }

  const fileUrl = getApiUrl(`/v1/share/${token}/file`);

  return (
    <div className="px-4 py-6">
      <h1 className="text-xl font-bold text-gray-900">Documento compartilhado</h1>
      <div className="mt-4 rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
        <div className="flex items-start gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-blue-100">
            <FileText className="h-6 w-6 text-blue-600" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="font-medium text-gray-900">{data.document.title}</p>
            <p className="text-sm text-gray-500">{data.document.category.name}</p>
            <p className="mt-1 text-xs text-gray-400">
              Visualizações: {data.viewCount} de {data.maxViews}
            </p>
          </div>
        </div>
        <a
          href={fileUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 py-2.5 font-medium text-white hover:bg-blue-700"
        >
          <ExternalLink className="h-4 w-4" />
          Ver documento
        </a>
      </div>
      <Link href="/" className="mt-6 inline-block text-sm text-blue-600 hover:underline">
        Voltar ao início
      </Link>
    </div>
  );
}
