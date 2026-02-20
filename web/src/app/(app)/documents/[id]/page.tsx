'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { getApiUrl, fetchWithAuth } from '@/lib/api';
import { getAccessToken, isAuthenticated } from '@/lib/auth';
import { Loader2, ArrowLeft, Share2, Copy, Check } from 'lucide-react';

export default function DocumentDetailPage() {
  const params = useParams();
  const id = params.id as string;
  const [doc, setDoc] = useState<{
    id: string;
    title: string;
    description: string | null;
    mimeType: string;
    size: number;
    createdAt: string;
    category: { name: string };
  } | null>(null);
  const [fileUrl, setFileUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const SHARE_PRESETS = [
    { label: '24 horas, 10 visualizações', hours: 24, views: 10 },
    { label: '7 dias, 50 visualizações', hours: 168, views: 50 },
    { label: '30 dias, 100 visualizações', hours: 720, views: 100 },
  ];
  const [sharePreset, setSharePreset] = useState(0);
  const [shareLink, setShareLink] = useState<string | null>(null);
  const [shareLoading, setShareLoading] = useState(false);
  const [shareError, setShareError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!isAuthenticated()) {
      setLoading(false);
      setError('Faça login para ver o documento.');
      return;
    }
    Promise.all([
      fetchWithAuth(`/v1/documents/${id}`).then((res) => {
        if (!res.ok) throw new Error('Documento não encontrado');
        return res.json();
      }),
      fetchWithAuth(`/v1/documents/${id}/file`).then((res) => {
        if (!res.ok) throw new Error('Arquivo não encontrado');
        return res.blob();
      }),
    ])
      .then(([meta, blob]) => {
        setDoc(meta);
        setFileUrl(URL.createObjectURL(blob));
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Erro'))
      .finally(() => setLoading(false));

    return () => {
      if (fileUrl) URL.revokeObjectURL(fileUrl);
    };
  }, [id]);

  async function handleShare() {
    if (!id) return;
    setShareError(null);
    setShareLoading(true);
    try {
      const res = await fetchWithAuth('/v1/share/link', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          documentId: id,
          expiresInHours: SHARE_PRESETS[sharePreset].hours,
          maxViews: SHARE_PRESETS[sharePreset].views,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error((data as { message?: string }).message || 'Falha ao criar link');
      const shareToken = (data as { token: string }).token;
      const base = typeof window !== 'undefined' ? window.location.origin : '';
      setShareLink(`${base}/share/${shareToken}`);
    } catch (e) {
      setShareError(e instanceof Error ? e.message : 'Erro ao compartilhar');
    } finally {
      setShareLoading(false);
    }
  }

  function handleCopyLink() {
    if (!shareLink || typeof navigator === 'undefined') return;
    navigator.clipboard.writeText(shareLink).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center px-4">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
      </div>
    );
  }

  if (error || !doc) {
    return (
      <div className="px-4 py-6">
        <p className="text-red-600">{error || 'Documento não encontrado'}</p>
        <Link href="/documents" className="mt-4 inline-flex items-center gap-1 text-blue-600 hover:underline">
          <ArrowLeft className="h-4 w-4" />
          Voltar
        </Link>
      </div>
    );
  }

  const isImage = doc.mimeType.startsWith('image/');
  const isPdf = doc.mimeType === 'application/pdf';

  return (
    <div className="px-4 py-6">
      <Link
        href="/documents"
        className="inline-flex items-center gap-1 text-sm text-blue-600 hover:underline"
      >
        <ArrowLeft className="h-4 w-4" />
        Documentos
      </Link>
      <h1 className="mt-2 text-xl font-bold text-gray-900">{doc.title}</h1>
      <p className="text-sm text-gray-500">
        {doc.category.name} · {new Date(doc.createdAt).toLocaleDateString('pt-BR')}
      </p>
      {doc.description && (
        <p className="mt-2 text-gray-600">{doc.description}</p>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <select
          value={sharePreset}
          onChange={(e) => setSharePreset(Number(e.target.value))}
          className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
        >
          {SHARE_PRESETS.map((p, i) => (
            <option key={i} value={i}>
              {p.label}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={handleShare}
          disabled={shareLoading}
          className="inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
        >
          <Share2 className="h-4 w-4" />
          {shareLoading ? 'Gerando...' : 'Compartilhar'}
        </button>
        {shareError && (
          <p className="text-sm text-red-600">{shareError}</p>
        )}
      </div>
      {shareLink && (
        <div className="mt-3 rounded-lg border border-gray-200 bg-gray-50 p-3">
          <p className="text-xs font-medium text-gray-500">
            Link de compartilhamento ({SHARE_PRESETS[sharePreset].label})
          </p>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <input
              type="text"
              readOnly
              value={shareLink}
              className="min-w-0 flex-1 rounded border border-gray-200 bg-white px-2 py-1.5 text-sm"
            />
            <button
              type="button"
              onClick={handleCopyLink}
              className="inline-flex items-center gap-1 rounded bg-blue-600 px-2.5 py-1.5 text-sm font-medium text-white hover:bg-blue-700"
            >
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              {copied ? 'Copiado!' : 'Copiar'}
            </button>
          </div>
        </div>
      )}

      <div className="mt-4 overflow-hidden rounded-lg border border-gray-200 bg-gray-100">
        {fileUrl && isImage && (
          <img
            src={fileUrl}
            alt={doc.title}
            className="max-h-[70vh] w-full object-contain"
          />
        )}
        {fileUrl && isPdf && (
          <iframe
            src={fileUrl}
            title={doc.title}
            className="h-[70vh] w-full"
          />
        )}
        {fileUrl && !isImage && !isPdf && (
          <div className="p-4 text-center text-gray-500">
            <a
              href={fileUrl}
              download={doc.title}
              className="text-blue-600 hover:underline"
            >
              Baixar arquivo
            </a>
          </div>
        )}
      </div>
    </div>
  );
}
