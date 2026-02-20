'use client';

import { useEffect, useState } from 'react';
import { Download, X } from 'lucide-react';

const VISITS_KEY = 'phr-visits';
const PROMPT_DELAY_MS = 120000; // 2 min para iOS

export function PWAInstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState<{
    prompt: () => Promise<{ outcome: string }>;
  } | null>(null);
  const [showPrompt, setShowPrompt] = useState(false);
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt({
        prompt: () =>
          (e as unknown as { prompt: () => Promise<{ outcome: string }> }).prompt(),
      });
      const visits = parseInt(localStorage.getItem(VISITS_KEY) || '0', 10) + 1;
      localStorage.setItem(VISITS_KEY, String(visits));
      if (visits >= 3) setShowPrompt(true);
    };
    window.addEventListener('beforeinstallprompt', handler);

    const ua = navigator.userAgent;
    const isIOSDevice = /iPad|iPhone|iPod/.test(ua) && !('MSStream' in window);
    const isStandalone = window.matchMedia('(display-mode: standalone)').matches;
    if (isIOSDevice && !isStandalone) {
      setIsIOS(true);
      const t = setTimeout(() => setShowPrompt(true), PROMPT_DELAY_MS);
      return () => {
        window.removeEventListener('beforeinstallprompt', handler);
        clearTimeout(t);
      };
    }

    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstall = async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      setDeferredPrompt(null);
    }
    setShowPrompt(false);
  };

  if (!showPrompt) return null;

  return (
    <div
      className="fixed inset-x-0 bottom-0 z-50 rounded-t-2xl border-t border-gray-200 bg-white p-4 shadow-lg pb-safe md:hidden"
      role="dialog"
      aria-label="Instalar PHR"
    >
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-lg font-semibold text-gray-900">
          Adicione o PHR à sua tela inicial
        </h3>
        <button
          type="button"
          onClick={() => setShowPrompt(false)}
          className="rounded p-1 text-gray-500 hover:bg-gray-100"
          aria-label="Fechar"
        >
          <X className="h-5 w-5" />
        </button>
      </div>
      <p className="text-sm text-gray-600 mb-4">
        Acesse seus documentos de saúde com um toque, como um app — sem precisar
        baixar nada.
      </p>
      {isIOS ? (
        <div className="space-y-2 text-sm text-gray-700">
          <p>1. Toque no ícone <strong>Compartilhar</strong> ↗ do Safari</p>
          <p>2. Role e toque em <strong>&quot;Adicionar à Tela de Início&quot;</strong></p>
          <p>3. Toque em <strong>&quot;Adicionar&quot;</strong></p>
        </div>
      ) : (
        <button
          type="button"
          onClick={handleInstall}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 py-3 font-medium text-white hover:bg-blue-700"
        >
          <Download className="h-5 w-5" />
          Instalar PHR
        </button>
      )}
      <button
        type="button"
        onClick={() => setShowPrompt(false)}
        className="mt-2 w-full py-2 text-sm text-gray-500 hover:text-gray-700"
      >
        Agora não
      </button>
    </div>
  );
}
