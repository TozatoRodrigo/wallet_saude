'use client';

import { useState } from 'react';
import Link from 'next/link';
import { getApiUrl } from '@/lib/api';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch(getApiUrl('/v1/auth/forgot-password'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error((data as { message?: string }).message || 'Falha ao enviar');
      setSent(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erro ao enviar');
    } finally {
      setLoading(false);
    }
  }

  if (sent) {
    return (
      <div className="flex min-h-[100dvh] flex-col items-center justify-center px-6">
        <h1 className="mb-2 text-2xl font-bold">E-mail enviado</h1>
        <p className="mb-6 text-center text-gray-600">
          Se existir uma conta com esse e-mail, você receberá um link para redefinir a senha. Verifique também a pasta de spam.
        </p>
        <Link href="/auth/login" className="text-blue-600 hover:underline">
          Voltar ao login
        </Link>
      </div>
    );
  }

  return (
    <div className="flex min-h-[100dvh] flex-col items-center justify-center px-6">
      <h1 className="mb-2 text-2xl font-bold">Esqueci a senha</h1>
      <p className="mb-6 text-center text-gray-600">
        Informe seu e-mail e enviaremos um link para redefinir a senha.
      </p>
      <form onSubmit={handleSubmit} className="w-full max-w-sm space-y-4">
        {error && (
          <p className="rounded bg-red-50 p-2 text-sm text-red-700">{error}</p>
        )}
        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700">E-mail</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-lg border border-gray-300 px-3 py-2"
            required
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-lg bg-blue-600 py-2 font-medium text-white hover:bg-blue-700 disabled:opacity-50"
        >
          {loading ? 'Enviando...' : 'Enviar link'}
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
