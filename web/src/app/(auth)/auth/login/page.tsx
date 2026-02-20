'use client';

import { Suspense, useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { getApiUrl } from '@/lib/api';
import { setTokens } from '@/lib/auth';

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [deletedMessage, setDeletedMessage] = useState(false);
  const [mfaStep, setMfaStep] = useState(false);
  const [mfaPendingToken, setMfaPendingToken] = useState('');
  const [mfaCode, setMfaCode] = useState('');

  useEffect(() => {
    if (searchParams.get('deleted') === '1') {
      setDeletedMessage(true);
      router.replace('/auth/login', { scroll: false });
    }
  }, [searchParams, router]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    try {
      const res = await fetch(getApiUrl('/v1/auth/login'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Falha no login');
      if (data.requiresMfa && data.mfaPendingToken) {
        setMfaPendingToken(data.mfaPendingToken);
        setMfaStep(true);
        return;
      }
      if (data.accessToken) {
        setTokens(data.accessToken, data.refreshToken);
      }
      router.push('/dashboard');
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao entrar');
    }
  }

  async function handleMfaConfirm(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (!/^\d{6}$/.test(mfaCode)) {
      setError('Digite o código de 6 dígitos');
      return;
    }
    try {
      const res = await fetch(getApiUrl('/v1/auth/mfa/confirm-login'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mfaPendingToken, code: mfaCode }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Código inválido');
      if (data.accessToken) {
        setTokens(data.accessToken, data.refreshToken);
      }
      router.push('/dashboard');
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Código inválido');
    }
  }

  if (mfaStep) {
    return (
      <div className="flex min-h-[100dvh] flex-col items-center justify-center px-6">
        <h1 className="mb-2 text-2xl font-bold">Verificação em duas etapas</h1>
        <p className="mb-6 text-gray-600">Digite o código do seu app de autenticação.</p>
        <form onSubmit={handleMfaConfirm} className="w-full max-w-sm space-y-4">
          {error && (
            <p className="rounded bg-red-50 p-2 text-sm text-red-700">{error}</p>
          )}
          <input
            type="text"
            inputMode="numeric"
            maxLength={6}
            placeholder="000000"
            value={mfaCode}
            onChange={(e) => setMfaCode(e.target.value.replace(/\D/g, ''))}
            className="w-full rounded-lg border border-gray-300 px-3 py-3 text-center font-mono text-xl tracking-[0.5em]"
            autoFocus
          />
          <button
            type="submit"
            className="w-full rounded-lg bg-blue-600 py-2 font-medium text-white hover:bg-blue-700"
          >
            Verificar
          </button>
          <button
            type="button"
            onClick={() => { setMfaStep(false); setMfaPendingToken(''); setMfaCode(''); setError(''); }}
            className="w-full text-sm text-gray-600 hover:underline"
          >
            Voltar ao login
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="flex min-h-[100dvh] flex-col items-center justify-center px-6">
      <h1 className="mb-6 text-2xl font-bold">Entrar</h1>
      {deletedMessage && (
        <p className="mb-4 w-full max-w-sm rounded-lg bg-green-50 p-3 text-sm text-green-800">
          Sua solicitação de exclusão de conta foi registrada. A conta será removida em até 30 dias.
        </p>
      )}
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
        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700">Senha</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-lg border border-gray-300 px-3 py-2"
            required
          />
        </div>
        <button
          type="submit"
          className="w-full rounded-lg bg-blue-600 py-2 font-medium text-white hover:bg-blue-700"
        >
          Entrar
        </button>
        <p className="text-center text-sm text-gray-600">
          Não tem conta?{' '}
          <Link href="/auth/register" className="text-blue-600 hover:underline">
            Cadastrar
          </Link>
        </p>
        <p className="text-center text-sm text-gray-600">
          <Link href="/auth/forgot-password" className="text-blue-600 hover:underline">
            Esqueci a senha
          </Link>
        </p>
      </form>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[100dvh] items-center justify-center">
          <p className="text-gray-500">Carregando...</p>
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
