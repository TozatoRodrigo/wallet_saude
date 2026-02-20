'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { getApiUrl } from '@/lib/api';
import { getAccessToken } from '@/lib/auth';

type Me = { mfaEnabled: boolean };

export default function ProfileSecurityPage() {
  const [me, setMe] = useState<Me | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [step, setStep] = useState<'idle' | 'setup' | 'verifying'>('idle');
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [disabling, setDisabling] = useState(false);

  useEffect(() => {
    const token = getAccessToken();
    if (!token) return;
    fetch(getApiUrl('/v1/users/me'), {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('Falha ao carregar'))))
      .then((data: Me) => {
        setMe(data);
        setLoading(false);
      })
      .catch(() => {
        setError('Falha ao carregar perfil');
        setLoading(false);
      });
  }, []);

  async function startSetup() {
    setError('');
    const token = getAccessToken();
    if (!token) return;
    try {
      const res = await fetch(getApiUrl('/v1/auth/mfa/setup'), {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Erro ao configurar MFA');
      setQrDataUrl(data.qrDataUrl);
      setStep('setup');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erro ao configurar MFA');
    }
  }

  async function verifyAndEnable() {
    setError('');
    if (!/^\d{6}$/.test(code)) {
      setError('Digite o código de 6 dígitos');
      return;
    }
    setStep('verifying');
    const token = getAccessToken();
    if (!token) return;
    try {
      const res = await fetch(getApiUrl('/v1/auth/mfa/verify'), {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ code }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Código inválido');
      setMe({ mfaEnabled: true });
      setStep('idle');
      setQrDataUrl(null);
      setCode('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Código inválido');
      setStep('setup');
    }
  }

  async function disableMfa() {
    setError('');
    if (!/^\d{6}$/.test(code)) {
      setError('Digite o código de 6 dígitos');
      return;
    }
    setDisabling(true);
    const token = getAccessToken();
    if (!token) return;
    try {
      const res = await fetch(getApiUrl('/v1/auth/mfa/disable'), {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ code }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Código inválido');
      setMe({ mfaEnabled: false });
      setCode('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Código inválido');
    } finally {
      setDisabling(false);
    }
  }

  if (loading) {
    return (
      <div className="px-4 py-6">
        <p className="text-gray-600">Carregando...</p>
      </div>
    );
  }

  return (
    <div className="px-4 py-6">
      <Link href="/profile" className="text-sm text-blue-600 hover:underline">
        ← Voltar ao perfil
      </Link>
      <h1 className="mt-4 text-xl font-bold text-gray-900">Segurança e MFA</h1>
      <p className="mt-1 text-gray-600">
        Autenticação em duas etapas (2FA) aumenta a segurança da sua conta.
      </p>

      {error && (
        <p className="mt-4 rounded bg-red-50 p-2 text-sm text-red-700">{error}</p>
      )}

      {me && !me.mfaEnabled && step === 'idle' && (
        <div className="mt-6">
          <p className="text-gray-700">MFA está desativado.</p>
          <button
            type="button"
            onClick={startSetup}
            className="mt-3 rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
          >
            Ativar autenticação em duas etapas
          </button>
        </div>
      )}

      {me && !me.mfaEnabled && step !== 'idle' && qrDataUrl && (
        <div className="mt-6 space-y-4">
          <p className="text-gray-700">
            Escaneie o QR code no seu app de autenticação (Google Authenticator, Authy, etc.):
          </p>
          <div className="inline-block rounded border border-gray-200 bg-white p-2">
            <img
              src={qrDataUrl}
              alt="QR Code MFA"
              className="h-48 w-48 object-contain"
            />
          </div>
          <p className="text-sm text-gray-600">
            Depois digite o código de 6 dígitos gerado pelo app:
          </p>
          <input
            type="text"
            inputMode="numeric"
            maxLength={6}
            placeholder="000000"
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
            className="w-full max-w-[8rem] rounded border border-gray-300 px-3 py-2 text-center font-mono text-lg tracking-widest"
          />
          <div className="flex gap-2">
            <button
              type="button"
              onClick={verifyAndEnable}
              disabled={step === 'verifying' || code.length !== 6}
              className="rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {step === 'verifying' ? 'Verificando...' : 'Confirmar e ativar'}
            </button>
            <button
              type="button"
              onClick={() => { setStep('idle'); setQrDataUrl(null); setCode(''); setError(''); }}
              className="rounded-lg border border-gray-300 px-4 py-2 text-gray-700 hover:bg-gray-50"
            >
              Cancelar
            </button>
          </div>
        </div>
      )}

      {me && me.mfaEnabled && (
        <div className="mt-6 space-y-4">
          <p className="text-green-700 font-medium">MFA ativado.</p>
          <p className="text-sm text-gray-600">
            Para desativar, digite o código atual do seu app:
          </p>
          <input
            type="text"
            inputMode="numeric"
            maxLength={6}
            placeholder="000000"
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
            className="w-full max-w-[8rem] rounded border border-gray-300 px-3 py-2 text-center font-mono text-lg tracking-widest"
          />
          <button
            type="button"
            onClick={disableMfa}
            disabled={disabling || code.length !== 6}
            className="rounded-lg border border-red-300 bg-white px-4 py-2 text-red-700 hover:bg-red-50 disabled:opacity-50"
          >
            {disabling ? 'Desativando...' : 'Desativar MFA'}
          </button>
        </div>
      )}
    </div>
  );
}
