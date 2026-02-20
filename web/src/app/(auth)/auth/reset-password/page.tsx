'use client';

import { Suspense, useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { getApiUrl } from '@/lib/api';

function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get('token') ?? '';
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!token) setError('Link inválido. Use o link recebido por e-mail.');
  }, [token]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (password.length < 8) {
      setError('A senha deve ter no mínimo 8 caracteres');
      return;
    }
    if (password !== confirm) {
      setError('As senhas não coincidem');
      return;
    }
    if (!token) return;
    setLoading(true);
    try {
      const res = await fetch(getApiUrl('/v1/auth/reset-password'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, newPassword: password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error((data as { message?: string }).message || 'Falha ao redefinir');
      setSuccess(true);
      setTimeout(() => router.replace('/auth/login'), 2000);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erro ao redefinir senha');
    } finally {
      setLoading(false);
    }
  }

  if (success) {
    return (
      <div className="flex min-h-[100dvh] flex-col items-center justify-center px-6">
        <h1 className="mb-2 text-2xl font-bold text-green-700">Senha redefinida</h1>
        <p className="text-gray-600">Redirecionando para o login...</p>
      </div>
    );
  }

  return (
    <div className="flex min-h-[100dvh] flex-col items-center justify-center px-6">
      <h1 className="mb-2 text-2xl font-bold">Nova senha</h1>
      <p className="mb-6 text-center text-gray-600">
        Digite e confirme sua nova senha (mínimo 8 caracteres).
      </p>
      <form onSubmit={handleSubmit} className="w-full max-w-sm space-y-4">
        {error && (
          <p className="rounded bg-red-50 p-2 text-sm text-red-700">{error}</p>
        )}
        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700">Nova senha</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-lg border border-gray-300 px-3 py-2"
            required
            minLength={8}
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700">Confirmar senha</label>
          <input
            type="password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            className="w-full rounded-lg border border-gray-300 px-3 py-2"
            required
            minLength={8}
          />
        </div>
        <button
          type="submit"
          disabled={loading || !token}
          className="w-full rounded-lg bg-blue-600 py-2 font-medium text-white hover:bg-blue-700 disabled:opacity-50"
        >
          {loading ? 'Salvando...' : 'Redefinir senha'}
        </button>
        <p className="text-center">
          <Link href="/auth/login" className="text-sm text-blue-600 hover:underline">
            Voltar ao login
          </Link>
        </p>
      </form>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[100dvh] items-center justify-center">
          <p className="text-gray-500">Carregando...</p>
        </div>
      }
    >
      <ResetPasswordForm />
    </Suspense>
  );
}
