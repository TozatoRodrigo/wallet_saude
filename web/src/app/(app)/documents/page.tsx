'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { getApiUrl, fetchWithAuth } from '@/lib/api';
import { isAuthenticated } from '@/lib/auth';
import { FileText, Loader2 } from 'lucide-react';

interface DocumentItem {
  id: string;
  title: string;
  description: string | null;
  mimeType: string;
  size: number;
  createdAt: string;
  category: { id: string; name: string; icon: string | null; color: string | null };
}

export default function DocumentsPage() {
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isAuthenticated()) {
      setLoading(false);
      setError('Faça login para ver seus documentos.');
      return;
    }
    fetchWithAuth('/v1/documents')
      .then((res) => {
        if (!res.ok) throw new Error('Falha ao carregar documentos');
        return res.json();
      })
      .then(setDocuments)
      .catch((err) => setError(err instanceof Error ? err.message : 'Erro'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center px-4">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="px-4 py-6">
        <h1 className="text-xl font-bold text-gray-900">Documentos</h1>
        <p className="mt-2 text-red-600">{error}</p>
        <Link
          href="/auth/login"
          className="mt-4 inline-block text-blue-600 hover:underline"
        >
          Entrar
        </Link>
      </div>
    );
  }

  return (
    <div className="px-4 py-6">
      <h1 className="text-xl font-bold text-gray-900">Documentos</h1>
      <p className="mt-1 text-sm text-gray-600">
        {documents.length} documento(s)
      </p>
      <Link
        href="/documents/upload"
        className="mt-4 inline-block rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
      >
        Novo documento
      </Link>
      <ul className="mt-6 space-y-3">
        {documents.length === 0 ? (
          <li className="rounded-lg border border-gray-200 bg-gray-50 p-4 text-center text-gray-500">
            Nenhum documento ainda. Envie o primeiro.
          </li>
        ) : (
          documents.map((doc) => (
            <li key={doc.id}>
              <Link
                href={`/documents/${doc.id}`}
                className="flex items-center gap-3 rounded-lg border border-gray-200 bg-white p-4 shadow-sm hover:border-blue-200"
              >
                <FileText className="h-8 w-8 text-gray-400" />
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-gray-900 truncate">{doc.title}</p>
                  <p className="text-sm text-gray-500">
                    {doc.category.name} · {new Date(doc.createdAt).toLocaleDateString('pt-BR')}
                  </p>
                </div>
              </Link>
            </li>
          ))
        )}
      </ul>
    </div>
  );
}
