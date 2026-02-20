'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { fetchWithAuth } from '@/lib/api';
import { getAccessToken, clearTokens } from '@/lib/auth';

type Me = { mfaEnabled: boolean };

export default function ProfilePage() {
  const router = useRouter();
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [meForDelete, setMeForDelete] = useState<Me | null>(null);
  const [deleteCode, setDeleteCode] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  async function handleLogout() {
    const token = getAccessToken();
    try {
      if (token) {
        await fetchWithAuth('/v1/auth/logout', { method: 'POST' });
      }
    } finally {
      clearTokens();
      router.replace('/auth/login');
    }
  }

  async function onShowDeleteConfirm() {
    setShowDeleteConfirm(true);
    setDeleteError('');
    setDeleteCode('');
    if (!meForDelete) {
      try {
        const res = await fetchWithAuth('/v1/users/me');
        if (res.ok) {
          const data = await res.json() as Me;
          setMeForDelete(data);
        }
      } catch {
        setMeForDelete({ mfaEnabled: false });
      }
    }
  }

  async function handleDeleteAccount() {
    setDeleteError('');
    if (meForDelete?.mfaEnabled && !/^\d{6}$/.test(deleteCode)) {
      setDeleteError('Digite o código de 6 dígitos do seu app de autenticação');
      return;
    }
    setDeleting(true);
    try {
      const res = await fetchWithAuth('/v1/users/me', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(meForDelete?.mfaEnabled ? { code: deleteCode } : {}),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error((data as { message?: string }).message || 'Falha ao solicitar exclusão');
      }
      clearTokens();
      router.replace('/auth/login?deleted=1');
    } catch (e) {
      setDeleteError(e instanceof Error ? e.message : 'Erro ao excluir conta');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="px-4 py-6">
      <h1 className="text-xl font-bold text-gray-900">Perfil</h1>
      <p className="mt-2 text-gray-600">Dados do usuário e configurações.</p>
      <ul className="mt-6 space-y-2">
        <li>
          <Link href="/profile/security" className="text-blue-600 hover:underline">
            Segurança e MFA
          </Link>
        </li>
        <li>
          <Link href="/profile/privacy" className="text-blue-600 hover:underline">
            Privacidade e exportação de dados
          </Link>
        </li>
      </ul>

      <div className="mt-8 border-t border-gray-200 pt-6">
        <button
          type="button"
          onClick={handleLogout}
          className="text-red-600 hover:underline font-medium"
        >
          Sair da conta
        </button>
      </div>

      <div className="mt-8 border-t border-gray-200 pt-6">
        <h2 className="text-sm font-semibold text-gray-900">Zona de risco</h2>
        <p className="mt-1 text-sm text-gray-600">
          A exclusão marca sua conta para remoção em até 30 dias. Seus dados deixarão de ser
          acessíveis. Recomendamos exportar seus dados antes.
        </p>
        {!showDeleteConfirm ? (
          <button
            type="button"
            onClick={onShowDeleteConfirm}
            className="mt-3 text-sm text-red-600 hover:underline font-medium"
          >
            Excluir minha conta
          </button>
        ) : (
          <div className="mt-3 p-3 rounded-lg border border-red-200 bg-red-50">
            <p className="text-sm text-gray-800">
              Tem certeza? Esta ação não pode ser desfeita. Sua conta será marcada para exclusão.
            </p>
            {meForDelete?.mfaEnabled && (
              <div className="mt-3">
                <label className="block text-sm text-gray-700">Código MFA (6 dígitos)</label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={deleteCode}
                  onChange={(e) => setDeleteCode(e.target.value.replace(/\D/g, ''))}
                  placeholder="000000"
                  className="mt-1 w-full max-w-[8rem] rounded border border-gray-300 px-2 py-1.5 font-mono text-sm"
                />
              </div>
            )}
            {deleteError && (
              <p className="mt-2 text-sm text-red-700">{deleteError}</p>
            )}
            <div className="mt-3 flex gap-2">
              <button
                type="button"
                onClick={handleDeleteAccount}
                disabled={deleting || (meForDelete?.mfaEnabled && deleteCode.length !== 6)}
                className="rounded-lg bg-red-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
              >
                {deleting ? 'Enviando...' : 'Sim, excluir conta'}
              </button>
              <button
                type="button"
                onClick={() => { setShowDeleteConfirm(false); setDeleteError(''); setDeleteCode(''); }}
                disabled={deleting}
                className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-50"
              >
                Cancelar
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
