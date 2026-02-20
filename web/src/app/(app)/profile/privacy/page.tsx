'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { fetchWithAuth } from '@/lib/api';

type Me = { mfaEnabled: boolean };

export default function ProfilePrivacyPage() {
  const [me, setMe] = useState<Me | null>(null);
  const [exporting, setExporting] = useState(false);
  const [exportCode, setExportCode] = useState('');
  const [showExportCode, setShowExportCode] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchWithAuth('/v1/users/me')
      .then((r) => (r.ok ? r.json() : null))
      .then((data: Me | null) => data && setMe(data))
      .catch(() => {});
  }, []);

  async function handleExport(code?: string) {
    setError('');
    setExporting(true);
    try {
      const res = await fetchWithAuth('/v1/users/me/export', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: code || undefined }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error((data as { message?: string }).message || 'Falha na exportação');
      }
      const data = await res.json();
      const json = data.json as Record<string, unknown>;
      const blob = new Blob([JSON.stringify(json, null, 2)], {
        type: 'application/json',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `phr-export-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setShowExportCode(false);
      setExportCode('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erro ao exportar dados');
    } finally {
      setExporting(false);
    }
  }

  function onExportClick() {
    if (me?.mfaEnabled) {
      setShowExportCode(true);
      return;
    }
    handleExport();
  }

  function onExportWithCode() {
    if (!/^\d{6}$/.test(exportCode)) {
      setError('Digite o código de 6 dígitos do seu app de autenticação');
      return;
    }
    handleExport(exportCode);
  }

  return (
    <div className="px-4 py-6">
      <Link href="/profile" className="text-sm text-blue-600 hover:underline">
        ← Voltar ao perfil
      </Link>
      <h1 className="mt-4 text-xl font-bold text-gray-900">Privacidade e exportação</h1>
      <p className="mt-2 text-gray-600">
        Em conformidade com a LGPD, você pode exportar todos os seus dados armazenados no PHR
        (perfil, categorias e metadados dos documentos). O arquivo não inclui senha nem códigos MFA.
      </p>

      {error && (
        <p className="mt-4 rounded bg-red-50 p-2 text-sm text-red-700">{error}</p>
      )}

      <div className="mt-6">
        {me?.mfaEnabled && !showExportCode && (
          <p className="mb-2 text-sm text-amber-700">
            Como você tem MFA ativado, será necessário informar o código do app para exportar.
          </p>
        )}
        {showExportCode ? (
          <div className="space-y-2">
            <p className="text-sm text-gray-700">Digite o código de 6 dígitos:</p>
            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={exportCode}
              onChange={(e) => setExportCode(e.target.value.replace(/\D/g, ''))}
              className="w-full max-w-[8rem] rounded border border-gray-300 px-3 py-2 font-mono"
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={onExportWithCode}
                disabled={exporting || exportCode.length !== 6}
                className="rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {exporting ? 'Exportando...' : 'Exportar'}
              </button>
              <button
                type="button"
                onClick={() => { setShowExportCode(false); setExportCode(''); setError(''); }}
                className="rounded-lg border border-gray-300 px-4 py-2"
              >
                Cancelar
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={onExportClick}
            disabled={exporting}
            className="rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {exporting ? 'Exportando...' : 'Exportar meus dados (JSON)'}
          </button>
        )}
        <p className="mt-2 text-sm text-gray-500">
          Será baixado um arquivo JSON com seus dados. Os arquivos dos documentos (imagens/PDFs)
          não vêm no export; apenas os metadados (título, categoria, datas).
        </p>
      </div>

      <div className="mt-8 border-t border-gray-200 pt-6">
        <h2 className="text-sm font-semibold text-gray-900">Exclusão de conta</h2>
        <p className="mt-1 text-sm text-gray-600">
          Você pode solicitar a exclusão da sua conta na página de perfil, na seção &quot;Zona de
          risco&quot;. A conta é marcada para remoção em até 30 dias.
        </p>
        <Link href="/profile" className="mt-2 inline-block text-sm text-blue-600 hover:underline">
          Ir para Perfil
        </Link>
      </div>
    </div>
  );
}
