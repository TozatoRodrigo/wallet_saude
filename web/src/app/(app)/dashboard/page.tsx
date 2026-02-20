'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { getApiUrl, fetchWithAuth } from '@/lib/api';
import { isAuthenticated } from '@/lib/auth';
import { FileText, FolderOpen, Plus, Loader2 } from 'lucide-react';

interface DocSummary {
  id: string;
  title: string;
  createdAt: string;
  category: { id: string; name: string };
}

interface CategorySummary {
  id: string;
  name: string;
}

export default function DashboardPage() {
  const [docCount, setDocCount] = useState<number | null>(null);
  const [categories, setCategories] = useState<CategorySummary[]>([]);
  const [recent, setRecent] = useState<DocSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isAuthenticated()) {
      setLoading(false);
      return;
    }
    Promise.all([
      fetchWithAuth('/v1/documents').then((r) => (r.ok ? r.json() : [])),
      fetchWithAuth('/v1/categories').then((r) => (r.ok ? r.json() : [])),
    ])
      .then(([docs, cats]: [DocSummary[], CategorySummary[]]) => {
        setDocCount(docs.length);
        setCategories(cats);
        setRecent(docs.slice(0, 5));
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Falha ao carregar resumo'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="px-4 py-6">
      <h1 className="text-xl font-bold text-gray-900">Início</h1>
      <p className="mt-2 text-gray-600">
        Bem-vindo ao PHR. Organize seus documentos de saúde.
      </p>

      {loading && (
        <div className="mt-6 flex justify-center py-8">
          <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
        </div>
      )}

      {!loading && !error && (
        <>
          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
              <div className="flex items-center gap-2 text-gray-600">
                <FileText className="h-5 w-5" />
                <span className="text-sm font-medium">Documentos</span>
              </div>
              <p className="mt-1 text-2xl font-bold text-gray-900">{docCount ?? 0}</p>
            </div>
            <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
              <div className="flex items-center gap-2 text-gray-600">
                <FolderOpen className="h-5 w-5" />
                <span className="text-sm font-medium">Categorias</span>
              </div>
              <p className="mt-1 text-2xl font-bold text-gray-900">{categories.length}</p>
            </div>
          </div>

          {recent.length > 0 && (
            <div className="mt-6">
              <h2 className="text-sm font-semibold text-gray-700">Recentes</h2>
              <ul className="mt-2 space-y-1">
                {recent.map((doc) => (
                  <li key={doc.id}>
                    <Link
                      href={`/documents/${doc.id}`}
                      className="block rounded-lg border border-gray-100 py-2 px-3 text-sm text-gray-800 hover:bg-gray-50"
                    >
                      <span className="font-medium">{doc.title}</span>
                      <span className="ml-2 text-gray-500">— {doc.category.name}</span>
                    </Link>
                  </li>
                ))}
              </ul>
              <Link
                href="/documents"
                className="mt-2 inline-block text-sm text-blue-600 hover:underline"
              >
                Ver todos os documentos
              </Link>
            </div>
          )}

          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            <Link
              href="/documents/upload"
              className="flex items-center gap-3 rounded-xl border border-gray-200 bg-white p-4 shadow-sm hover:border-blue-300"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-100">
                <Plus className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <span className="font-medium text-gray-900">Novo documento</span>
                <p className="text-sm text-gray-500">Envie uma foto ou PDF</p>
              </div>
            </Link>
            <Link
              href="/documents"
              className="flex items-center gap-3 rounded-xl border border-gray-200 bg-white p-4 shadow-sm hover:border-blue-300"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gray-100">
                <FileText className="h-5 w-5 text-gray-600" />
              </div>
              <div>
                <span className="font-medium text-gray-900">Meus documentos</span>
                <p className="text-sm text-gray-500">Ver todos</p>
              </div>
            </Link>
            <Link
              href="/emergency-card"
              className="flex items-center gap-3 rounded-xl border border-gray-200 bg-white p-4 shadow-sm hover:border-blue-300 sm:col-span-2"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-amber-100">
                <span className="text-lg">🩺</span>
              </div>
              <div>
                <span className="font-medium text-gray-900">Cartão de emergência</span>
                <p className="text-sm text-gray-500">Tipo sanguíneo, alergias e contato de emergência (offline)</p>
              </div>
            </Link>
          </div>
        </>
      )}

      {error && (
        <p className="mt-4 text-sm text-red-600">{error}</p>
      )}
    </div>
  );
}
