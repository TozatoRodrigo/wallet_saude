'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { getApiUrl } from '@/lib/api';

function ConfirmEmailForm() {
  const searchParams = useSearchParams();
  const token = searchParams.get('token') ?? '';
  const [status, setStatus] = useState<'loading' | 'ok' | 'error'>('loading');
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!token) {
      setStatus('error');
      setMessage('Link inválido. Use o link recebido por e-mail.');
      return;
    }
    fetch(getApiUrl('/v1/auth/confirm-email'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token }),
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.ok) {
          setStatus('ok');
        } else {
          setStatus('error');
          setMessage((data as { message?: string }).message || 'Falha ao confirmar e-mail');
        }
      })
      .catch(() => {
        setStatus('error');
        setMessage('Link inválido ou expirado. Solicite um novo e-mail de confirmação.');
      });
  }, [token]);

  if (status === 'loading') {
    return (
      <div className="flex min-h-[100dvh] flex-col items-center justify-center px-6">
        <p className="text-gray-600">Confirmando seu e-mail...</p>
      </div>
    );
  }

  if (status === 'ok') {
    return (
      <div className="flex min-h-[100dvh] flex-col items-center justify-center px-6">
        <h1 className="mb-2 text-2xl font-bold text-green-700">E-mail confirmado</h1>
        <p className="mb-6 text-center text-gray-600">
          Sua conta foi verificada. Você já pode usar o PHR normalmente.
        </p>
        <Link href="/dashboard" className="rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700">
          Ir para o início
        </Link>
      </div>
    );
  }

  return (
    <div className="flex min-h-[100dvh] flex-col items-center justify-center px-6">
      <h1 className="mb-2 text-2xl font-bold text-red-700">Falha na confirmação</h1>
      <p className="mb-6 text-center text-gray-600">{message}</p>
      <Link href="/auth/login" className="text-blue-600 hover:underline">
        Voltar ao login
      </Link>
    </div>
  );
}

export default function ConfirmEmailPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[100dvh] items-center justify-center">
          <p className="text-gray-500">Carregando...</p>
        </div>
      }
    >
      <ConfirmEmailForm />
    </Suspense>
  );
}
